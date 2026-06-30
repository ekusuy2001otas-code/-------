import { z } from "zod";

/** 打刻アクション種別 */
export const punchActionSchema = z.object({
  action: z.enum(["CLOCK_IN", "CLOCK_OUT", "BREAK_START", "BREAK_END"]),
  location: z.string().max(100).optional(),
});
export type PunchAction = z.infer<typeof punchActionSchema>["action"];
export type PunchInput = z.infer<typeof punchActionSchema>;
