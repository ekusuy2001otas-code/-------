"use server";

import { revalidatePath } from "next/cache";
import { AttendanceStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jstDateTimeToUtc } from "@/lib/time";
import { attendanceEditSchema, createUserSchema, decisionSchema } from "@/lib/validations/admin";
import type { ActionState } from "@/server/actions/auth";

/** ADMIN ガード */
async function requireAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") return null;
  return session.user;
}

/** ユーザー追加（社員ID・パスワード等。ADMINのみ） */
export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: "権限がありません" };

  const parsed = createUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };

  const { employeeId, name, password, department, role, email } = parsed.data;

  // 重複チェック（社員ID・メール）
  const exists = await prisma.user.findFirst({
    where: { OR: [{ employeeId }, ...(email ? [{ email }] : [])] },
    select: { employeeId: true, email: true },
  });
  if (exists) {
    const fieldErrors: Record<string, string[]> = {};
    if (exists.employeeId === employeeId) fieldErrors.employeeId = ["この社員IDは既に使用されています"];
    if (email && exists.email === email) fieldErrors.email = ["このメールアドレスは既に登録されています"];
    return { ok: false, fieldErrors };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      employeeId,
      name,
      passwordHash,
      department: department || null,
      role,
      email: email || null,
    },
  });

  revalidatePath("/admin/users");
  return { ok: true, message: `ユーザー「${name}（${employeeId}）」を追加しました` };
}

/** 申請の承認/却下（コメント付き） */
export async function decideRequest(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: "権限がありません" };

  const parsed = decisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };

  const { requestId, decision, comment } = parsed.data;
  const req = await prisma.request.findUnique({ where: { id: requestId } });
  if (!req) return { ok: false, message: "申請が見つかりません" };
  if (req.status !== "PENDING") return { ok: false, message: "この申請は既に処理済みです" };

  await prisma.request.update({
    where: { id: requestId },
    data: {
      status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
      adminComment: comment || null,
      approvedById: admin.id,
      decidedAt: new Date(),
    },
  });

  revalidatePath("/admin/approvals");
  revalidatePath("/admin/dashboard");
  return { ok: true, message: decision === "APPROVE" ? "承認しました" : "却下しました" };
}

/** 勤怠実績の直接修正（変更履歴を AuditLog に残す） */
export async function editAttendance(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: "権限がありません" };

  const parsed = attendanceEditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };

  const { recordId, clockIn, clockOut, totalBreakTime, reason } = parsed.data;

  const record = await prisma.attendanceRecord.findUnique({ where: { id: recordId } });
  if (!record) return { ok: false, message: "対象の勤怠が見つかりません" };

  // HH:mm(JST) を当日キーと結合して UTC instant へ
  const newClockIn = clockIn ? jstDateTimeToUtc(record.date, clockIn) : null;
  const newClockOut = clockOut ? jstDateTimeToUtc(record.date, clockOut) : null;

  // 実労働時間を再計算
  const gross = newClockIn && newClockOut ? Math.max(0, Math.round((newClockOut.getTime() - newClockIn.getTime()) / 60000)) : 0;
  const actual = Math.max(0, gross - totalBreakTime);

  const status: AttendanceStatus = newClockOut
    ? AttendanceStatus.FINISHED
    : newClockIn
      ? AttendanceStatus.WORKING
      : AttendanceStatus.NOT_STARTED;

  // 変更前後のスナップショット
  const before = {
    clockIn: record.clockIn?.toISOString() ?? null,
    clockOut: record.clockOut?.toISOString() ?? null,
    totalBreakTime: record.totalBreakTime,
    actualWorkTime: record.actualWorkTime,
    status: record.status,
  };
  const after = {
    clockIn: newClockIn?.toISOString() ?? null,
    clockOut: newClockOut?.toISOString() ?? null,
    totalBreakTime,
    actualWorkTime: actual,
    status,
  };

  // 更新と履歴記録を原子的に
  await prisma.$transaction([
    prisma.attendanceRecord.update({
      where: { id: recordId },
      data: { clockIn: newClockIn, clockOut: newClockOut, totalBreakTime, actualWorkTime: actual, status },
    }),
    prisma.auditLog.create({
      data: { attendanceRecordId: recordId, editedById: admin.id, diff: { before, after }, reason },
    }),
  ]);

  revalidatePath("/admin/employees");
  return { ok: true, message: "実績を修正しました（履歴を記録）" };
}
