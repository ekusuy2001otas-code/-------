import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Edge セーフな authConfig のみで認証ミドルウェアを構成（Prisma非依存）
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  // 静的アセット・API認証エンドポイントを除く全ルートを保護対象に
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
