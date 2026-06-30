import Link from "next/link";
import { AlertCircle, Users, Activity, Coffee, CheckCircle2 } from "lucide-react";
import { getPendingRequests, getTodaySummary } from "@/server/services/admin";
import { REQUEST_TYPE_LABEL, summarizeDetails } from "@/server/services/request";
import { formatJstDate } from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [summary, allPending] = await Promise.all([getTodaySummary(), getPendingRequests()]);
  const pendingCount = allPending.length;
  const pending = allPending.slice(0, 5);

  return (
    <main className="container py-8">
      <h1 className="mb-1 text-2xl font-bold">管理ダッシュボード</h1>
      <p className="mb-6 text-sm text-muted-foreground">{formatJstDate(new Date())} の状況</p>

      {/* サマリー */}
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat icon={<Users className="h-5 w-5" />} label="本日出社" value={`${summary.present} / ${summary.totalEmployees}`} />
        <Stat icon={<Activity className="h-5 w-5 text-clock-in" />} label="勤務中" value={summary.working} />
        <Stat icon={<Coffee className="h-5 w-5 text-yellow-600" />} label="休憩中" value={summary.onBreak} />
        <Stat icon={<CheckCircle2 className="h-5 w-5 text-clock-out" />} label="退勤済" value={summary.finished} />
        <Stat icon={<AlertCircle className="h-5 w-5 text-amber-500" />} label="未処理申請" value={pendingCount} />
      </div>

      {/* 申請アラート */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">承認待ちの申請</CardTitle>
          <Link href="/admin/approvals" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            すべて表示
          </Link>
        </CardHeader>
        <CardContent>
          {pending.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">承認待ちの申請はありません。</p>
          ) : (
            <ul className="divide-y">
              {pending.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="idle">{REQUEST_TYPE_LABEL[r.type]}</Badge>
                      <span className="text-sm font-medium">{r.user.name}</span>
                      <span className="text-xs text-muted-foreground">{r.user.employeeId}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{summarizeDetails(r.type, r.details)}</p>
                  </div>
                  <span className="whitespace-nowrap text-xs text-muted-foreground">{formatJstDate(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-md bg-muted p-2">{icon}</div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-bold tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
