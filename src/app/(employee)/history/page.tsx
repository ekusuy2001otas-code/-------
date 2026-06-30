import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { auth } from "@/auth";
import { getMonthlyRecords, summarize } from "@/server/services/history";
import { currentJstYearMonth, formatJstTime, jstWeekday, formatMinutes, formatDateKeyMD } from "@/lib/time";
import { statusLabel } from "@/server/services/attendance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_VARIANT = {
  NOT_STARTED: "idle",
  WORKING: "working",
  ON_BREAK: "break",
  FINISHED: "finished",
} as const;

function clampMonth(year: number, month: number) {
  if (month < 1) return { year: year - 1, month: 12 };
  if (month > 12) return { year: year + 1, month: 1 };
  return { year, month };
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: { year?: string; month?: string };
}) {
  const session = await auth();
  const user = session!.user;

  const def = currentJstYearMonth();
  const year = Number(searchParams.year) || def.year;
  const month = Number(searchParams.month) || def.month;

  const records = await getMonthlyRecords(user.id, year, month);
  const { workedDays, totalWork, totalBreak } = summarize(records);

  const prev = clampMonth(year, month - 1);
  const next = clampMonth(year, month + 1);

  return (
    <main className="container py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">勤務履歴</h1>
        <div className="flex items-center gap-2">
          <Link
            href={`/history?year=${prev.year}&month=${prev.month}`}
            className={cn(buttonVariants({ variant: "outline", size: "icon" }))}
            aria-label="前月"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <span className="min-w-[7rem] text-center font-semibold tabular-nums">
            {year}年{month}月
          </span>
          <Link
            href={`/history?year=${next.year}&month=${next.month}`}
            className={cn(buttonVariants({ variant: "outline", size: "icon" }))}
            aria-label="翌月"
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 月次サマリー */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <SummaryCard label="出勤日数" value={`${workedDays}日`} />
        <SummaryCard label="実労働合計" value={formatMinutes(totalWork)} />
        <SummaryCard label="休憩合計" value={formatMinutes(totalBreak)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">日別実績</CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">この月の勤務記録はありません。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>日付</TableHead>
                  <TableHead>出勤</TableHead>
                  <TableHead>退勤</TableHead>
                  <TableHead>休憩</TableHead>
                  <TableHead>実労働</TableHead>
                  <TableHead>状態</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => {
                  const isWeekend = [0, 6].includes(r.date.getUTCDay());
                  return (
                    <TableRow key={r.id}>
                      <TableCell className={cn(isWeekend && "text-destructive")}>
                        {formatDateKeyMD(r.date)}（{jstWeekday(r.date)}）
                      </TableCell>
                      <TableCell>{r.clockIn ? formatJstTime(r.clockIn) : "--:--"}</TableCell>
                      <TableCell>{r.clockOut ? formatJstTime(r.clockOut) : "--:--"}</TableCell>
                      <TableCell>{r.totalBreakTime}分</TableCell>
                      <TableCell className="font-medium">{formatMinutes(r.actualWorkTime)}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[r.status]}>{statusLabel(r.status)}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4 text-center">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}
