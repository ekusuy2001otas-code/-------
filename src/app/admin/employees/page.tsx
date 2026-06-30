import Link from "next/link";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { getEmployeeMonthly, listEmployeesWithToday } from "@/server/services/admin";
import { statusLabel } from "@/server/services/attendance";
import {
  currentJstYearMonth,
  formatDateKeyMD,
  formatJstTime,
  formatMinutes,
  jstWeekday,
} from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AttendanceEditForm } from "@/components/features/attendance-edit-form";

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

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: { userId?: string; year?: string; month?: string };
}) {
  const employees = await listEmployeesWithToday();
  const userId = searchParams.userId;

  return (
    <main className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">従業員勤務実績</h1>

      {/* 従業員一覧 */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-base">従業員一覧（本日の状況）</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>社員番号</TableHead>
                <TableHead>氏名</TableHead>
                <TableHead>部署</TableHead>
                <TableHead>本日</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{e.employeeId}</TableCell>
                  <TableCell className="font-medium">{e.name}</TableCell>
                  <TableCell className="text-muted-foreground">{e.department ?? "—"}</TableCell>
                  <TableCell>
                    {e.today ? (
                      <Badge variant={STATUS_VARIANT[e.today.status]}>{statusLabel(e.today.status)}</Badge>
                    ) : (
                      <Badge variant="idle">未出勤</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/employees?userId=${e.id}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      実績を見る
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 選択従業員の月次実績（修正） */}
      {userId && <EmployeeDetail userId={userId} searchParams={searchParams} />}
    </main>
  );
}

async function EmployeeDetail({
  userId,
  searchParams,
}: {
  userId: string;
  searchParams: { year?: string; month?: string };
}) {
  const def = currentJstYearMonth();
  const year = Number(searchParams.year) || def.year;
  const month = Number(searchParams.month) || def.month;
  const { user, records } = await getEmployeeMonthly(userId, year, month);

  if (!user) {
    return <p className="text-sm text-destructive">対象の従業員が見つかりません。</p>;
  }

  const prev = clampMonth(year, month - 1);
  const next = clampMonth(year, month + 1);
  const base = `/admin/employees?userId=${userId}`;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">
          {user.name}（{user.employeeId}）の実績
        </CardTitle>
        <div className="flex items-center gap-2">
          <Link href={`${base}&year=${prev.year}&month=${prev.month}`} className={cn(buttonVariants({ variant: "outline", size: "icon" }))} aria-label="前月">
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <span className="min-w-[6rem] text-center text-sm font-semibold tabular-nums">{year}年{month}月</span>
          <Link href={`${base}&year=${next.year}&month=${next.month}`} className={cn(buttonVariants({ variant: "outline", size: "icon" }))} aria-label="翌月">
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {records.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">この月の記録はありません。</p>
        ) : (
          <div className="space-y-3">
            {records.map((r) => (
              <details key={r.id} className="rounded-lg border">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3 text-sm">
                  <span className="font-medium">
                    {formatDateKeyMD(r.date)}（{jstWeekday(r.date)}）
                  </span>
                  <span className="flex items-center gap-4 text-muted-foreground">
                    <span>{r.clockIn ? formatJstTime(r.clockIn) : "--:--"} 〜 {r.clockOut ? formatJstTime(r.clockOut) : "--:--"}</span>
                    <span>休憩{r.totalBreakTime}分</span>
                    <span className="font-medium text-foreground">{formatMinutes(r.actualWorkTime)}</span>
                    <Badge variant={STATUS_VARIANT[r.status]}>{statusLabel(r.status)}</Badge>
                  </span>
                </summary>
                <div className="space-y-3 border-t p-3">
                  <AttendanceEditForm
                    recordId={r.id}
                    clockIn={r.clockIn ? formatJstTime(r.clockIn) : ""}
                    clockOut={r.clockOut ? formatJstTime(r.clockOut) : ""}
                    totalBreakTime={r.totalBreakTime}
                  />
                  {r.auditLogs.length > 0 && (
                    <div className="text-xs text-muted-foreground">
                      <p className="mb-1 font-medium">修正履歴</p>
                      <ul className="space-y-1">
                        {r.auditLogs.map((log) => (
                          <li key={log.id}>
                            {formatJstTime(log.createdAt)} {log.editedBy.name} による修正：{log.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
