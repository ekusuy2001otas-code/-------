"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema, registerSchema } from "@/lib/validations/auth";

export type ActionState = {
  ok: boolean;
  message?: string;
  // フィールド別エラー
  fieldErrors?: Record<string, string[]>;
};

/** ログイン（Credentials） */
export async function authenticate(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = Object.fromEntries(formData);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    // "/" のルートページがロール別に振り分ける（ADMIN→/admin/dashboard）
    await signIn("credentials", {
      employeeId: parsed.data.employeeId,
      password: parsed.data.password,
      redirectTo: "/",
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return { ok: false, message: "メールアドレスまたはパスワードが正しくありません" };
      }
      return { ok: false, message: "ログインに失敗しました" };
    }
    // signIn のリダイレクト例外は再スロー（Next.jsが処理）
    throw error;
  }
}

/** 新規登録 */
export async function registerUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = Object.fromEntries(formData);
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { name, employeeId, department, email, password } = parsed.data;

  // 重複チェック
  const exists = await prisma.user.findFirst({
    where: { OR: [{ email }, { employeeId }] },
    select: { email: true, employeeId: true },
  });
  if (exists) {
    const fieldErrors: Record<string, string[]> = {};
    if (exists.email === email) fieldErrors.email = ["このメールアドレスは既に登録されています"];
    if (exists.employeeId === employeeId) fieldErrors.employeeId = ["この社員番号は既に使用されています"];
    return { ok: false, fieldErrors };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      name,
      employeeId,
      department: department || null,
      email,
      passwordHash,
      role: "EMPLOYEE", // 自己登録は常に従業員
    },
  });

  return { ok: true, message: "登録が完了しました。ログインしてください。" };
}
