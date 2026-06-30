import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UserCreateForm } from "@/components/features/user-create-form";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { employeeId: "asc" }],
    select: { id: true, employeeId: true, name: true, role: true, department: true, email: true },
  });

  return (
    <main className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">ユーザー管理</h1>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* 追加フォーム */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">ユーザーを追加</CardTitle>
          </CardHeader>
          <CardContent>
            <UserCreateForm />
          </CardContent>
        </Card>

        {/* 一覧 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">登録ユーザー（{users.length}名）</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>社員ID</TableHead>
                  <TableHead>氏名</TableHead>
                  <TableHead>権限</TableHead>
                  <TableHead>部署</TableHead>
                  <TableHead>メール</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.employeeId}</TableCell>
                    <TableCell>{u.name}</TableCell>
                    <TableCell>
                      <Badge variant={u.role === "ADMIN" ? "finished" : "idle"}>
                        {u.role === "ADMIN" ? "管理者" : "従業員"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{u.department ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{u.email ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
