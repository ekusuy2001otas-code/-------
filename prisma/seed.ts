// =============================================================
//  Seed スクリプト
//  - 管理者 1 名 / 一般従業員 3 名 を投入
//  - 従業員1名分に「当日の勤怠＋休憩」と「申請」のサンプルを投入
//  実行: npx prisma db seed   （package.json の prisma.seed を設定）
// =============================================================

import { PrismaClient, Role, AttendanceStatus, RequestType, RequestStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

const prisma = new PrismaClient();
const TZ = "Asia/Tokyo";

/** JST暦日の @db.Date キー（UTC午前0時） */
function tokyoToday(): Date {
  const j = toZonedTime(new Date(), TZ);
  return new Date(Date.UTC(j.getFullYear(), j.getMonth(), j.getDate()));
}

/** @db.Dateキー + "HH:mm"(JST) を UTC instant に変換 */
function jstTime(dateKey: Date, hhmm: string): Date {
  const y = dateKey.getUTCFullYear();
  const m = String(dateKey.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dateKey.getUTCDate()).padStart(2, "0");
  return fromZonedTime(`${y}-${m}-${d}T${hhmm}:00`, TZ);
}

async function main() {
  console.log("🌱 Seeding start...");

  const passwordHash = await bcrypt.hash("Password123!", 10);

  // --- ユーザー（管理者1 + 従業員3）---
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash,
      name: "管理 太郎",
      employeeId: "A0001",
      role: Role.ADMIN,
      department: "人事部",
    },
  });

  const employeesData = [
    { email: "yamada@example.com", name: "山田 花子", employeeId: "E1001", department: "開発部" },
    { email: "suzuki@example.com", name: "鈴木 一郎", employeeId: "E1002", department: "営業部" },
    { email: "tanaka@example.com", name: "田中 美咲", employeeId: "E1003", department: "開発部" },
  ];

  const employees = [];
  for (const e of employeesData) {
    const u = await prisma.user.upsert({
      where: { email: e.email },
      update: {},
      create: { ...e, passwordHash, role: Role.EMPLOYEE },
    });
    employees.push(u);
  }

  console.log(`✅ Users: admin=${admin.email}, employees=${employees.length}`);

  // --- サンプル勤怠（山田さんの本日分：休憩を取り終え勤務中）---
  const today = tokyoToday();
  const yamada = employees[0];

  const clockIn = jstTime(today, "09:00");
  const breakStart = jstTime(today, "12:00");
  const breakEnd = jstTime(today, "13:00");
  const breakMinutes = Math.round((breakEnd.getTime() - breakStart.getTime()) / 60000);

  const record = await prisma.attendanceRecord.upsert({
    where: { userId_date: { userId: yamada.id, date: today } },
    update: {},
    create: {
      userId: yamada.id,
      date: today,
      clockIn,
      totalBreakTime: breakMinutes,
      actualWorkTime: 0, // 退勤時に確定
      status: AttendanceStatus.WORKING,
      locationIn: "本社オフィス",
      breaks: {
        create: [{ breakStart, breakEnd }],
      },
    },
  });
  console.log(`✅ AttendanceRecord(sample): ${record.id} (status=${record.status})`);

  // --- サンプル申請（有給：申請中 / 残業：承認済）---
  await prisma.request.create({
    data: {
      userId: employees[1].id, // 鈴木
      type: RequestType.PAID_LEAVE,
      status: RequestStatus.PENDING,
      details: { from: "2026-07-06", to: "2026-07-07", reason: "私用のため" },
    },
  });

  await prisma.request.create({
    data: {
      userId: employees[2].id, // 田中
      type: RequestType.OVERTIME,
      status: RequestStatus.APPROVED,
      details: { date: "2026-06-29", minutes: 90, reason: "リリース対応" },
      adminComment: "対応ありがとうございます。承認します。",
      approvedById: admin.id,
      decidedAt: new Date(),
    },
  });
  console.log("✅ Requests(sample): 2 件");

  console.log("🌱 Seeding done. ログイン用パスワードは全員 'Password123!'");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
