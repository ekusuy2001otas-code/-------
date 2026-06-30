import { z } from "zod";

const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "時刻はHH:mm形式で入力してください");

/** 申請の承認/却下 */
export const decisionSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["APPROVE", "REJECT"]),
  comment: z.string().max(500).optional().or(z.literal("")),
});
export type DecisionInput = z.infer<typeof decisionSchema>;

/** 管理者によるユーザー追加 */
export const createUserSchema = z.object({
  employeeId: z
    .string()
    .min(1, "社員IDを入力してください")
    .regex(/^[A-Za-z0-9_-]+$/, "社員IDは英数字・ハイフン・アンダースコアで入力してください"),
  name: z.string().min(1, "氏名を入力してください").max(50),
  password: z
    .string()
    .min(8, "パスワードは8文字以上にしてください")
    .regex(/[A-Za-z]/, "英字を含めてください")
    .regex(/[0-9]/, "数字を含めてください"),
  department: z.string().max(50).optional().or(z.literal("")),
  role: z.enum(["EMPLOYEE", "ADMIN"]),
  email: z.string().email("メールアドレスの形式が正しくありません").optional().or(z.literal("")),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

/** 管理者による勤怠実績の直接修正 */
export const attendanceEditSchema = z
  .object({
    recordId: z.string().min(1),
    clockIn: timeStr.optional().or(z.literal("")),
    clockOut: timeStr.optional().or(z.literal("")),
    totalBreakTime: z.coerce.number().int().min(0).max(1440),
    reason: z.string().min(1, "修正理由を入力してください").max(500),
  })
  .refine((d) => !(d.clockIn && d.clockOut) || d.clockIn <= d.clockOut, {
    message: "退勤は出勤以降の時刻にしてください",
    path: ["clockOut"],
  });
export type AttendanceEditInput = z.infer<typeof attendanceEditSchema>;
