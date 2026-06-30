// =============================================================
//  勤務履歴サービス
// =============================================================
import { prisma } from "@/lib/prisma";
import { jstMonthRangeUtc } from "@/lib/time";

/** 指定（JST）年月の勤怠実績を日付昇順で取得 */
export async function getMonthlyRecords(userId: string, year: number, month: number) {
  const { start, end } = jstMonthRangeUtc(year, month);
  return prisma.attendanceRecord.findMany({
    where: { userId, date: { gte: start, lte: end } },
    orderBy: { date: "asc" },
    include: { breaks: { orderBy: { breakStart: "asc" } } },
  });
}

/** 月次サマリー（出勤日数・実労働合計・休憩合計） */
export function summarize(records: { actualWorkTime: number; totalBreakTime: number; clockIn: Date | null }[]) {
  const workedDays = records.filter((r) => r.clockIn).length;
  const totalWork = records.reduce((a, r) => a + r.actualWorkTime, 0);
  const totalBreak = records.reduce((a, r) => a + r.totalBreakTime, 0);
  return { workedDays, totalWork, totalBreak };
}
