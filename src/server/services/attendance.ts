// =============================================================
//  打刻ドメインサービス
//  - 状態遷移の検証（二重打刻防止）
//  - 休憩合計・実労働時間の算出
//  - 全てトランザクションで原子的に処理
//  時刻は常に UTC。日境界の判定は lib/time の JST ユーティリティを使用。
// =============================================================
import { AttendanceStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jstDateKey } from "@/lib/time";
import type { PunchAction } from "@/lib/validations/attendance";

/** 業務エラー（不正な状態遷移など） */
export class AttendanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AttendanceError";
  }
}

/** 状態ごとに許可される打刻アクション */
const ALLOWED: Record<AttendanceStatus, PunchAction[]> = {
  NOT_STARTED: ["CLOCK_IN"],
  WORKING: ["CLOCK_OUT", "BREAK_START"],
  ON_BREAK: ["BREAK_END"],
  FINISHED: [],
};

const ACTION_LABEL: Record<PunchAction, string> = {
  CLOCK_IN: "出勤",
  CLOCK_OUT: "退勤",
  BREAK_START: "休憩開始",
  BREAK_END: "休憩終了",
};

/** 経過分（end未指定なら now まで） */
function diffMinutes(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
}

/** その従業員の「JST当日」の勤怠を取得（休憩込み）。無ければ null */
export async function getTodayRecord(userId: string) {
  const date = jstDateKey();
  return prisma.attendanceRecord.findUnique({
    where: { userId_date: { userId, date } },
    include: { breaks: { orderBy: { breakStart: "asc" } } },
  });
}

/**
 * 打刻を実行し、更新後のレコードを返す。
 * 不正遷移は AttendanceError を投げる。
 */
export async function punch(userId: string, action: PunchAction, location?: string) {
  const date = jstDateKey();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    // 当日レコードを取得（FOR UPDATE相当の整合はトランザクション内read+writeで担保）
    let record = await tx.attendanceRecord.findUnique({
      where: { userId_date: { userId, date } },
      include: { breaks: true },
    });

    const currentStatus: AttendanceStatus = record?.status ?? AttendanceStatus.NOT_STARTED;

    // 遷移チェック（二重打刻防止）
    if (!ALLOWED[currentStatus].includes(action)) {
      throw new AttendanceError(
        `現在のステータス（${statusLabel(currentStatus)}）では「${ACTION_LABEL[action]}」できません`
      );
    }

    switch (action) {
      case "CLOCK_IN": {
        record = await tx.attendanceRecord.upsert({
          where: { userId_date: { userId, date } },
          update: {
            clockIn: now,
            status: AttendanceStatus.WORKING,
            locationIn: location ?? null,
          },
          create: {
            userId,
            date,
            clockIn: now,
            status: AttendanceStatus.WORKING,
            locationIn: location ?? null,
          },
          include: { breaks: true },
        });
        break;
      }

      case "BREAK_START": {
        await tx.breakRecord.create({
          data: { attendanceRecordId: record!.id, breakStart: now },
        });
        record = await tx.attendanceRecord.update({
          where: { id: record!.id },
          data: { status: AttendanceStatus.ON_BREAK },
          include: { breaks: true },
        });
        break;
      }

      case "BREAK_END": {
        // 開いている休憩を閉じる
        const open = await tx.breakRecord.findFirst({
          where: { attendanceRecordId: record!.id, breakEnd: null },
          orderBy: { breakStart: "desc" },
        });
        if (!open) throw new AttendanceError("開始中の休憩が見つかりません");

        await tx.breakRecord.update({ where: { id: open.id }, data: { breakEnd: now } });

        const totalBreak = await sumBreakMinutes(tx, record!.id);
        record = await tx.attendanceRecord.update({
          where: { id: record!.id },
          data: { status: AttendanceStatus.WORKING, totalBreakTime: totalBreak },
          include: { breaks: true },
        });
        break;
      }

      case "CLOCK_OUT": {
        const totalBreak = await sumBreakMinutes(tx, record!.id);
        const gross = record!.clockIn ? diffMinutes(record!.clockIn, now) : 0;
        const actual = Math.max(0, gross - totalBreak);
        record = await tx.attendanceRecord.update({
          where: { id: record!.id },
          data: {
            clockOut: now,
            status: AttendanceStatus.FINISHED,
            totalBreakTime: totalBreak,
            actualWorkTime: actual,
            locationOut: location ?? null,
          },
          include: { breaks: true },
        });
        break;
      }
    }

    return record!;
  });
}

/** 確定済みの休憩のみ合計（breakEndありのもの） */
async function sumBreakMinutes(tx: Prisma.TransactionClient, attendanceRecordId: string): Promise<number> {
  const breaks = await tx.breakRecord.findMany({
    where: { attendanceRecordId, breakEnd: { not: null } },
  });
  return breaks.reduce((acc, b) => acc + diffMinutes(b.breakStart, b.breakEnd!), 0);
}

export function statusLabel(s: AttendanceStatus): string {
  return {
    NOT_STARTED: "未出勤",
    WORKING: "勤務中",
    ON_BREAK: "休憩中",
    FINISHED: "退勤済",
  }[s];
}

/**
 * 現時点の累計実労働分を算出（勤務中/休憩中はnow基準のライブ値）。
 * 退勤済は確定値 actualWorkTime を返す。
 */
export function computeLiveWorkMinutes(
  record: { clockIn: Date | null; clockOut: Date | null; status: AttendanceStatus; totalBreakTime: number; actualWorkTime: number },
  breaks: { breakStart: Date; breakEnd: Date | null }[],
  now: Date = new Date()
): number {
  if (record.status === AttendanceStatus.FINISHED) return record.actualWorkTime;
  if (!record.clockIn) return 0;

  const gross = diffMinutes(record.clockIn, now);
  // 進行中の休憩も含めた休憩合計
  const breakTotal = breaks.reduce(
    (acc, b) => acc + diffMinutes(b.breakStart, b.breakEnd ?? now),
    0
  );
  return Math.max(0, gross - breakTotal);
}
