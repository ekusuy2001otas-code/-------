"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, Coffee, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Status = "NOT_STARTED" | "WORKING" | "ON_BREAK" | "FINISHED";
type Action = "CLOCK_IN" | "CLOCK_OUT" | "BREAK_START" | "BREAK_END";

export type ClockRecord = {
  status: Status;
  clockIn: string | null;
  clockOut: string | null;
  totalBreakTime: number;
  actualWorkTime: number;
  breaks: { breakStart: string; breakEnd: string | null }[];
} | null;

const STATUS_META: Record<Status, { label: string; variant: "idle" | "working" | "break" | "finished" }> = {
  NOT_STARTED: { label: "未出勤", variant: "idle" },
  WORKING: { label: "勤務中", variant: "working" },
  ON_BREAK: { label: "休憩中", variant: "break" },
  FINISHED: { label: "退勤済", variant: "finished" },
};

/** 状態ごとに有効なアクション（サーバーの ALLOWED と一致） */
const ALLOWED: Record<Status, Action[]> = {
  NOT_STARTED: ["CLOCK_IN"],
  WORKING: ["CLOCK_OUT", "BREAK_START"],
  ON_BREAK: ["BREAK_END"],
  FINISHED: [],
};

function diffMin(start: Date, end: Date) {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
}

/** 進行中休憩込みのライブ実労働分 */
function liveWorkMinutes(rec: NonNullable<ClockRecord>, now: Date): number {
  if (rec.status === "FINISHED") return rec.actualWorkTime;
  if (!rec.clockIn) return 0;
  const gross = diffMin(new Date(rec.clockIn), now);
  const breakTotal = rec.breaks.reduce(
    (acc, b) => acc + diffMin(new Date(b.breakStart), b.breakEnd ? new Date(b.breakEnd) : now),
    0
  );
  return Math.max(0, gross - breakTotal);
}

function fmtMinutes(min: number) {
  return `${Math.floor(min / 60)}時間${min % 60}分`;
}
function fmtTime(iso: string | null) {
  if (!iso) return "--:--";
  return new Intl.DateTimeFormat("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  }).format(new Date(iso));
}

export function ClockPanel({ initial }: { initial: ClockRecord }) {
  const router = useRouter();
  const [record, setRecord] = useState<ClockRecord>(initial);
  const [now, setNow] = useState<Date>(() => new Date());
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [loadingAction, setLoadingAction] = useState<Action | null>(null);

  const status: Status = record?.status ?? "NOT_STARTED";
  const meta = STATUS_META[status];

  // 1秒ごとにライブ更新（勤務中/休憩中のみ）
  useEffect(() => {
    if (status === "WORKING" || status === "ON_BREAK") {
      const t = setInterval(() => setNow(new Date()), 1000);
      return () => clearInterval(t);
    }
  }, [status]);

  const workMin = useMemo(() => (record ? liveWorkMinutes(record, now) : 0), [record, now]);

  async function handlePunch(action: Action) {
    setError(null);
    setLoadingAction(action);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "打刻に失敗しました");
        return;
      }
      setRecord(data.record);
      setNow(new Date());
      // サーバーコンポーネント（履歴等）も再取得
      startTransition(() => router.refresh());
    } catch {
      setError("通信エラーが発生しました");
    } finally {
      setLoadingAction(null);
    }
  }

  const can = (a: Action) => ALLOWED[status].includes(a) && !pending && loadingAction === null;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>打刻</CardTitle>
        <Badge variant={meta.variant}>{meta.label}</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 累計勤務時間 */}
        <div className="rounded-lg bg-muted/50 p-4 text-center">
          <p className="text-sm text-muted-foreground">本日の実労働時間</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{fmtMinutes(workMin)}</p>
          <div className="mt-2 flex justify-center gap-4 text-xs text-muted-foreground">
            <span>出勤 {fmtTime(record?.clockIn ?? null)}</span>
            <span>退勤 {fmtTime(record?.clockOut ?? null)}</span>
            <span>休憩 {record?.totalBreakTime ?? 0}分</span>
          </div>
        </div>

        {error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {/* 打刻ボタン（二重打刻防止：状態に応じて活性/非活性） */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            className="h-16 bg-clock-in text-white hover:bg-clock-in/90"
            disabled={!can("CLOCK_IN")}
            onClick={() => handlePunch("CLOCK_IN")}
          >
            <LogIn className="h-5 w-5" />
            {loadingAction === "CLOCK_IN" ? "処理中..." : "出勤"}
          </Button>
          <Button
            className="h-16 bg-clock-out text-white hover:bg-clock-out/90"
            disabled={!can("CLOCK_OUT")}
            onClick={() => handlePunch("CLOCK_OUT")}
          >
            <LogOut className="h-5 w-5" />
            {loadingAction === "CLOCK_OUT" ? "処理中..." : "退勤"}
          </Button>
          <Button
            className="h-16 bg-clock-break text-yellow-950 hover:bg-clock-break/90"
            disabled={!can("BREAK_START")}
            onClick={() => handlePunch("BREAK_START")}
          >
            <Coffee className="h-5 w-5" />
            {loadingAction === "BREAK_START" ? "処理中..." : "休憩開始"}
          </Button>
          <Button
            className="h-16"
            variant="secondary"
            disabled={!can("BREAK_END")}
            onClick={() => handlePunch("BREAK_END")}
          >
            <Play className="h-5 w-5" />
            {loadingAction === "BREAK_END" ? "処理中..." : "休憩終了"}
          </Button>
        </div>
        {status === "FINISHED" && (
          <p className="text-center text-sm text-muted-foreground">本日の勤務は終了しました。お疲れさまでした。</p>
        )}
      </CardContent>
    </Card>
  );
}
