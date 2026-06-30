import { auth } from "@/auth";
import { getMonthlyExportRows } from "@/server/services/admin";
import { currentJstYearMonth, formatDateKey, formatJstTime, jstWeekday } from "@/lib/time";
import { statusLabel } from "@/server/services/attendance";

/** CSVセルのエスケープ */
function cell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** 月次勤怠CSVのダウンロード（ADMINのみ） */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const url = new URL(req.url);
  const def = currentJstYearMonth();
  const year = Number(url.searchParams.get("year")) || def.year;
  const month = Number(url.searchParams.get("month")) || def.month;

  const rows = await getMonthlyExportRows(year, month);

  const header = ["社員番号", "氏名", "部署", "日付", "曜日", "出勤", "退勤", "休憩(分)", "実労働(分)", "状態"];
  const lines = [header.map(cell).join(",")];

  for (const r of rows) {
    lines.push(
      [
        cell(r.user.employeeId),
        cell(r.user.name),
        cell(r.user.department ?? ""),
        cell(formatDateKey(r.date)),
        cell(jstWeekday(r.date)),
        cell(r.clockIn ? formatJstTime(r.clockIn) : ""),
        cell(r.clockOut ? formatJstTime(r.clockOut) : ""),
        cell(r.totalBreakTime),
        cell(r.actualWorkTime),
        cell(statusLabel(r.status)),
      ].join(",")
    );
  }

  // Excel互換のため UTF-8 BOM を付与
  const body = "﻿" + lines.join("\r\n");
  const filename = `attendance_${year}-${String(month).padStart(2, "0")}.csv`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
