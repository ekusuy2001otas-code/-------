import { auth } from "@/auth";
import {
  getUserRequests,
  REQUEST_STATUS_LABEL,
  REQUEST_STATUS_VARIANT,
  REQUEST_TYPE_LABEL,
  summarizeDetails,
} from "@/server/services/request";
import { formatJstDate } from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RequestForm } from "@/components/features/request-form";
import { CancelRequestButton } from "@/components/features/cancel-request-button";

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  const session = await auth();
  const requests = await getUserRequests(session!.user.id);

  return (
    <main className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">各種申請</h1>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* 申請フォーム */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">新規申請</CardTitle>
          </CardHeader>
          <CardContent>
            <RequestForm />
          </CardContent>
        </Card>

        {/* 申請履歴 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">申請状況</CardTitle>
          </CardHeader>
          <CardContent>
            {requests.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">申請はまだありません。</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>申請日</TableHead>
                    <TableHead>種別</TableHead>
                    <TableHead>内容</TableHead>
                    <TableHead>状態</TableHead>
                    <TableHead>承認者/コメント</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{formatJstDate(r.createdAt)}</TableCell>
                      <TableCell>{REQUEST_TYPE_LABEL[r.type]}</TableCell>
                      <TableCell className="text-muted-foreground">{summarizeDetails(r.type, r.details)}</TableCell>
                      <TableCell>
                        <Badge variant={REQUEST_STATUS_VARIANT[r.status]}>{REQUEST_STATUS_LABEL[r.status]}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[220px] text-xs text-muted-foreground">
                        {r.approvedBy?.name && <div>{r.approvedBy.name}</div>}
                        {r.adminComment && <div className="truncate">{r.adminComment}</div>}
                      </TableCell>
                      <TableCell>
                        {r.status === "PENDING" && <CancelRequestButton requestId={r.id} />}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
