import { z } from "zod";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日付を選択してください");
const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "時刻はHH:mm形式で入力してください");
const reason = z.string().min(1, "理由を入力してください").max(500);

/** 打刻修正 */
export const correctionSchema = z.object({
  type: z.literal("CORRECTION"),
  date: dateStr,
  clockIn: timeStr,
  clockOut: timeStr,
  reason,
});

/** 有給休暇（前後チェックは requestSchema の superRefine で実施） */
export const paidLeaveSchema = z.object({
  type: z.literal("PAID_LEAVE"),
  from: dateStr,
  to: dateStr,
  reason,
});

/** 残業 */
export const overtimeSchema = z.object({
  type: z.literal("OVERTIME"),
  date: dateStr,
  minutes: z.coerce.number().int().min(1, "1分以上で入力してください").max(720, "残業は最大12時間です"),
  reason,
});

/** 申請（種別による判別ユニオン）。各メンバーは素のZodObjectであること */
export const requestSchema = z
  .discriminatedUnion("type", [correctionSchema, paidLeaveSchema, overtimeSchema])
  .superRefine((data, ctx) => {
    // 有給：終了日は開始日以降
    if (data.type === "PAID_LEAVE" && data.from > data.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "終了日は開始日以降にしてください",
        path: ["to"],
      });
    }
  });

export type RequestInput = z.infer<typeof requestSchema>;
