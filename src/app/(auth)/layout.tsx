export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/95 to-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center text-primary-foreground">
          <h1 className="text-2xl font-bold tracking-tight">勤怠管理システム</h1>
          <p className="text-sm text-primary-foreground/70">Attendance Management</p>
        </div>
        {children}
      </div>
    </main>
  );
}
