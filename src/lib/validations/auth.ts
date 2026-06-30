import { z } from "zod";

/** ログイン（社員IDで認証） */
export const loginSchema = z.object({
  employeeId: z.string().min(1, "社員IDを入力してください"),
  password: z.string().min(1, "パスワードを入力してください"),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** 新規登録 */
export const registerSchema = z
  .object({
    name: z.string().min(1, "氏名を入力してください").max(50),
    employeeId: z
      .string()
      .min(1, "社員番号を入力してください")
      .regex(/^[A-Za-z0-9_-]+$/, "社員番号は英数字で入力してください"),
    department: z.string().max(50).optional().or(z.literal("")),
    email: z.string().email("メールアドレスの形式が正しくありません"),
    password: z
      .string()
      .min(8, "パスワードは8文字以上にしてください")
      .regex(/[A-Za-z]/, "英字を含めてください")
      .regex(/[0-9]/, "数字を含めてください"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "パスワードが一致しません",
    path: ["confirmPassword"],
  });
export type RegisterInput = z.infer<typeof registerSchema>;
