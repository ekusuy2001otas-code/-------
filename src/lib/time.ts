// =============================================================
//  時刻ユーティリティ（Asia/Tokyo 集約）
//  方針:
//   - 打刻時刻(clockIn等)は真のUTC instant で保存。
//   - 勤務「日」(@db.Date) は「JST暦日のUTC午前0時」で保存し前日ズレを防ぐ。
//   - 表示/集計の境界判定は必ずここを通す。
// =============================================================
import { format } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

export const TZ = "Asia/Tokyo";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** UTC Date を JST の壁時計 Date に変換 */
export function toJst(date: Date): Date {
  return toZonedTime(date, TZ);
}

/**
 * 指定時刻が属する「JST暦日」を @db.Date 用キー（UTC午前0時）として返す。
 * 例: JST 2026-06-30 任意時刻 → 2026-06-30T00:00:00Z
 */
export function jstDateKey(date: Date = new Date()): Date {
  const j = toJst(date);
  return new Date(Date.UTC(j.getFullYear(), j.getMonth(), j.getDate()));
}

/** JSTでの "yyyy-MM-dd" 文字列 */
export function formatJstDate(date: Date): string {
  return format(toJst(date), "yyyy-MM-dd");
}

/** JSTでの "HH:mm" 文字列 */
export function formatJstTime(date: Date): string {
  return format(toJst(date), "HH:mm");
}

/**
 * @db.Date キー（UTC午前0時）と "HH:mm"(JST) を結合して UTC instant を得る。
 * 管理者の実績修正で使用。
 */
export function jstDateTimeToUtc(dateKey: Date, hhmm: string): Date {
  const y = dateKey.getUTCFullYear();
  const m = dateKey.getUTCMonth() + 1;
  const d = dateKey.getUTCDate();
  // "yyyy-MM-ddTHH:mm:00" を JST として解釈し UTC 化
  return fromZonedTime(`${y}-${pad(m)}-${pad(d)}T${hhmm}:00`, TZ);
}

/**
 * JST基準 指定年月(1-12)の @db.Date 範囲 [月初, 月末]（いずれもUTC午前0時）を返す。
 */
export function jstMonthRangeUtc(year: number, month: number): { start: Date; end: Date } {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate(); // 当月末日
  const end = new Date(Date.UTC(year, month - 1, lastDay));
  return { start, end };
}

/** JST基準の現在の年・月（1-12） */
export function currentJstYearMonth(): { year: number; month: number } {
  const j = toJst(new Date());
  return { year: j.getFullYear(), month: j.getMonth() + 1 };
}

/** @db.Date 値の曜日（日本語1文字）。UTC成分で判定（キーはUTC午前0時のため） */
export function jstWeekday(dateKey: Date): string {
  return ["日", "月", "火", "水", "木", "金", "土"][dateKey.getUTCDay()];
}

/** @db.Date 値を "M/D" 表記（UTC成分で判定） */
export function formatDateKeyMD(dateKey: Date): string {
  return `${dateKey.getUTCMonth() + 1}/${dateKey.getUTCDate()}`;
}

/** @db.Date 値を "yyyy-MM-dd" 表記（UTC成分で判定） */
export function formatDateKey(dateKey: Date): string {
  return `${dateKey.getUTCFullYear()}-${pad(dateKey.getUTCMonth() + 1)}-${pad(dateKey.getUTCDate())}`;
}

/** 分 → "H時間M分" 表記 */
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}時間${m}分`;
}
