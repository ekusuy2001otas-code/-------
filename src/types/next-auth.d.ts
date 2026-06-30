import type { Role } from "@prisma/client";
import { DefaultSession } from "next-auth";

// セッション/JWT に role・社員情報を追加
declare module "next-auth" {
  interface User {
    role: Role;
    employeeId: string;
  }
  interface Session {
    user: {
      id: string;
      role: Role;
      employeeId: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    employeeId: string;
  }
}
