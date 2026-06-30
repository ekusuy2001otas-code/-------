// =============================================================
//  管理者向けサービス（参照系）
// =============================================================
import { AttendanceStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jstDateKey, jstMonthRangeUtc } from "@/lib/time";

/** 本日のサマリー（出社人数・状態別内訳・全従業員数） */
export async function getTodaySummary() {
  const date = jstDateKey();
  const [totalEmployees, records] = await Promise.all([
    prisma.user.count({ where: { role: "EMPLOYEE" } }),
    prisma.attendanceRecord.findMany({
      where: { date },
      select: { status: true, clockIn: true },
    }),
  ]);

  const working = records.filter((r) => r.status === AttendanceStatus.WORKING).length;
  const onBreak = records.filter((r) => r.status === AttendanceStatus.ON_BREAK).length;
  const finished = records.filter((r) => r.status === AttendanceStatus.FINISHED).length;
  // 出社 = 一度でも出勤打刻した人数
  const present = records.filter((r) => r.clockIn).length;

  return { totalEmployees, present, working, onBreak, finished };
}

/** 申請アラート（申請中の件数と直近一覧） */
export async function getPendingRequests(limit?: number) {
  return prisma.request.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: limit,
    include: { user: { select: { name: true, employeeId: true, department: true } } },
  });
}

/** 全従業員一覧＋本日のステータス */
export async function listEmployeesWithToday() {
  const date = jstDateKey();
  const users = await prisma.user.findMany({
    where: { role: "EMPLOYEE" },
    orderBy: { employeeId: "asc" },
    include: {
      attendanceRecords: {
        where: { date },
        select: { status: true, clockIn: true, clockOut: true, actualWorkTime: true },
      },
    },
  });
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    employeeId: u.employeeId,
    department: u.department,
    today: u.attendanceRecords[0] ?? null,
  }));
}

/** 特定従業員の月次実績（修正画面用） */
export async function getEmployeeMonthly(userId: string, year: number, month: number) {
  const { start, end } = jstMonthRangeUtc(year, month);
  const [user, records] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, employeeId: true, department: true } }),
    prisma.attendanceRecord.findMany({
      where: { userId, date: { gte: start, lte: end } },
      orderBy: { date: "asc" },
      include: { auditLogs: { orderBy: { createdAt: "desc" }, include: { editedBy: { select: { name: true } } } } },
    }),
  ]);
  return { user, records };
}

/** CSV出力用：全従業員 × 指定月の実績（社員情報込み） */
export async function getMonthlyExportRows(year: number, month: number) {
  const { start, end } = jstMonthRangeUtc(year, month);
  return prisma.attendanceRecord.findMany({
    where: { date: { gte: start, lte: end } },
    orderBy: [{ user: { employeeId: "asc" } }, { date: "asc" }],
    include: { user: { select: { name: true, employeeId: true, department: true } } },
  });
}
