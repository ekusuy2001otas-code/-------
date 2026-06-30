import type { NextAuthConfig } from "next-auth";

/**
 * Edge セーフな設定（middleware から読み込む）。
 * Prisma / bcrypt を含む providers は auth.ts 側で追加する。
 * ルーティング保護のロジックは authorized コールバックに集約。
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  trustHost: true,
  providers: [], // auth.ts で Credentials を注入
  callbacks: {
    // JWT に独自フィールドを載せる
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.employeeId = user.employeeId;
      }
      return token;
    },
    // セッションへ反映
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.employeeId = token.employeeId;
      }
      return session;
    },
    /**
     * ルーティング保護。true=許可 / false=signInへ / Response=リダイレクト。
     */
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const role = auth?.user?.role;
      const { pathname } = nextUrl;

      const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");
      const isAdminArea = pathname.startsWith("/admin");
      const isEmployeeArea = pathname.startsWith("/dashboard") || pathname.startsWith("/history") || pathname.startsWith("/requests");

      // 認証ページ：ログイン済みなら役割別ホームへ
      if (isAuthPage) {
        if (isLoggedIn) {
          const home = role === "ADMIN" ? "/admin/dashboard" : "/dashboard";
          return Response.redirect(new URL(home, nextUrl));
        }
        return true;
      }

      // 管理者エリア：ADMIN のみ
      if (isAdminArea) {
        if (!isLoggedIn) return false; // → /login
        if (role !== "ADMIN") return Response.redirect(new URL("/dashboard", nextUrl));
        return true;
      }

      // 従業員エリア：要ログイン
      if (isEmployeeArea) {
        return isLoggedIn;
      }

      // それ以外（公開ページ）は許可
      return true;
    },
  },
} satisfies NextAuthConfig;
