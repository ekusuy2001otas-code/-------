import { getPendingRequests } from "@/server/services/admin";
import { REQUEST_TYPE_LABEL, summarizeDetails } from "@/server/services/request";
import { formatJstDate } from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DecisionForm } from "@/components/features/decision-form";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const pending = await getPendingRequests();

  return (
    <main className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">申請の承認</h1>

      {pending.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            承認待ちの申請はありません。
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pending.map((r) => {
            const details = (r.details ?? {}) as Record<string, unknown>;
            return (
              <Card key={r.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Badge variant="idle">{REQUEST_TYPE_LABEL[r.type]}</Badge>
                    {r.user.name}
                    <span className="text-xs font-normal text-muted-foreground">
                      {r.user.employeeId} / {r.user.department ?? "—"}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">内容</dt>
                      <dd className="font-medium">{summarizeDetails(r.type, r.details)}</dd>
                    </div>
                    {typeof details.reason === "string" && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">理由</dt>
                        <dd className="text-right">{details.reason}</dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">申請日</dt>
                      <dd>{formatJstDate(r.createdAt)}</dd>
                    </div>
                  </dl>
                  <DecisionForm requestId={r.id} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
