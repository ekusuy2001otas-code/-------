import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SignOutButton } from "@/components/sign-out-button";

const NAV = [
  { href: "/admin/dashboard", label: "ダッシュボード" },
  { href: "/admin/employees", label: "従業員実績" },
  { href: "/admin/approvals", label: "承認" },
  { href: "/admin/users", label: "ユーザー管理" },
  { href: "/admin/export", label: "エクスポート" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  // 二重防御（middlewareに加えサーバー側でも検証）
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-slate-900 text-white">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/admin/dashboard" className="font-bold">
              勤怠管理 <span className="text-xs font-normal text-white/60">管理</span>
            </Link>
            <nav className="hidden gap-4 text-sm md:flex">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="text-white/80 hover:text-white">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-white/80 sm:inline">{session.user.name} さん</span>
            <SignOutButton />
          </div>
        </div>
        <nav className="container flex gap-4 overflow-x-auto pb-2 text-sm md:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap text-white/80">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
