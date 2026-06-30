import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { punchActionSchema } from "@/lib/validations/attendance";
import { AttendanceError, getTodayRecord, punch } from "@/server/services/attendance";

/** 当日の勤怠状態を取得 */
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }
  const record = await getTodayRecord(session.user.id);
  return NextResponse.json({ record });
}

/** 打刻（出勤/退勤/休憩開始/休憩終了） */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "不正なリクエストです" }, { status: 400 });
  }

  const parsed = punchActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "入力値が不正です", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  try {
    const record = await punch(session.user.id, parsed.data.action, parsed.data.location);
    return NextResponse.json({ record });
  } catch (e) {
    if (e instanceof AttendanceError) {
      // 不正な状態遷移（二重打刻など）
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    console.error("[attendance POST]", e);
    return NextResponse.json({ error: "サーバーエラーが発生しました" }, { status: 500 });
  }
}
