// =============================================================
//  申請サービス（参照系）
// =============================================================
import type { RequestStatus, RequestType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** 自分の申請一覧（新しい順） */
export function getUserRequests(userId: string) {
  return prisma.request.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { approvedBy: { select: { name: true } } },
  });
}

export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  CORRECTION: "打刻修正",
  PAID_LEAVE: "有給休暇",
  OVERTIME: "残業",
};

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  PENDING: "申請中",
  APPROVED: "承認済",
  REJECTED: "却下",
  CANCELED: "取下げ",
};

export const REQUEST_STATUS_VARIANT: Record<RequestStatus, "idle" | "working" | "finished" | "secondary"> = {
  PENDING: "idle",
  APPROVED: "working",
  REJECTED: "finished",
  CANCELED: "secondary",
};

/** details(JSON) を人が読める要約に */
export function summarizeDetails(type: RequestType, details: unknown): string {
  const d = (details ?? {}) as Record<string, unknown>;
  switch (type) {
    case "CORRECTION":
      return `${d.date} ${d.clockIn}〜${d.clockOut}`;
    case "PAID_LEAVE":
      return d.from === d.to ? `${d.from}` : `${d.from} 〜 ${d.to}`;
    case "OVERTIME":
      return `${d.date} ${d.minutes}分`;
    default:
      return "";
  }
}
