import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SignOutButton } from "@/components/sign-out-button";

const NAV = [
  { href: "/dashboard", label: "ダッシュボード" },
  { href: "/history", label: "勤務履歴" },
  { href: "/requests", label: "申請" },
];

export default async function EmployeeLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  // 管理者は管理画面へ
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");
  const user = session.user;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-primary text-primary-foreground">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="font-bold">
              勤怠管理
            </Link>
            <nav className="hidden gap-4 text-sm sm:flex">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="text-primary-foreground/80 hover:text-primary-foreground">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-primary-foreground/80 sm:inline">{user.name} さん</span>
            <SignOutButton />
          </div>
        </div>
        {/* モバイル用ナビ */}
        <nav className="container flex gap-4 pb-2 text-sm sm:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-primary-foreground/80">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
