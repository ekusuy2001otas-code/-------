"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requestSchema } from "@/lib/validations/request";
import type { ActionState } from "@/server/actions/auth";

/** 申請を作成 */
export async function createRequest(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await auth();
  if (!session?.user) return { ok: false, message: "認証が必要です" };

  const raw = Object.fromEntries(formData);
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // type を取り出し、残りを details(JSON) として保存
  const { type, ...details } = parsed.data;
  await prisma.request.create({
    data: {
      userId: session.user.id,
      type,
      details,
      status: "PENDING",
    },
  });

  revalidatePath("/requests");
  return { ok: true, message: "申請を送信しました" };
}

/** 申請を取下げ（本人・申請中のみ） */
export async function cancelRequest(requestId: string): Promise<ActionState> {
  const session = await auth();
  if (!session?.user) return { ok: false, message: "認証が必要です" };

  const req = await prisma.request.findUnique({ where: { id: requestId } });
  if (!req || req.userId !== session.user.id) {
    return { ok: false, message: "対象の申請が見つかりません" };
  }
  if (req.status !== "PENDING") {
    return { ok: false, message: "申請中のもののみ取下げできます" };
  }

  await prisma.request.update({ where: { id: requestId }, data: { status: "CANCELED" } });
  revalidatePath("/requests");
  return { ok: true, message: "申請を取下げました" };
}
