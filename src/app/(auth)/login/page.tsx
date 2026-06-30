import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>ログイン</CardTitle>
        <CardDescription>社員IDとパスワードを入力してください</CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm />
        <p className="mt-4 text-center text-xs text-muted-foreground">
          アカウントは管理者が発行します。お困りの場合は管理者にお問い合わせください。
        </p>
      </CardContent>
    </Card>
  );
}
