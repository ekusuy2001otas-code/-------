import { auth } from "@/auth";
import { getTodayRecord } from "@/server/services/attendance";
import { ClockPanel, type ClockRecord } from "@/components/features/clock-panel";
import { formatJstDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function EmployeeDashboardPage() {
  const session = await auth();
  const user = session!.user;

  const record = await getTodayRecord(user.id);

  // Date を ISO 文字列へ変換しクライアントへ渡す
  const initial: ClockRecord = record
    ? {
        status: record.status,
        clockIn: record.clockIn?.toISOString() ?? null,
        clockOut: record.clockOut?.toISOString() ?? null,
        totalBreakTime: record.totalBreakTime,
        actualWorkTime: record.actualWorkTime,
        breaks: record.breaks.map((b) => ({
          breakStart: b.breakStart.toISOString(),
          breakEnd: b.breakEnd?.toISOString() ?? null,
        })),
      }
    : null;

  return (
    <main className="container max-w-xl py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">ダッシュボード</h1>
        <p className="text-sm text-muted-foreground">
          {formatJstDate(new Date())}（{user.name} さん）
        </p>
      </div>
      <ClockPanel initial={initial} />
    </main>
  );
}
