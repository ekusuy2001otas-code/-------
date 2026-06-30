import { Download } from "lucide-react";
import { currentJstYearMonth } from "@/lib/time";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export default function ExportPage() {
  const { year, month } = currentJstYearMonth();
  const years = Array.from({ length: 5 }, (_, i) => year - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <main className="container max-w-lg py-8">
      <h1 className="mb-6 text-2xl font-bold">データエクスポート</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">月次勤怠CSV</CardTitle>
          <CardDescription>対象月を選択してCSVをダウンロードします（UTF-8 BOM / Excel対応）。</CardDescription>
        </CardHeader>
        <CardContent>
          {/* GETフォーム：送信でAPIがCSVを添付ダウンロード */}
          <form action="/api/export" method="GET" className="flex items-end gap-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="year">年</Label>
              <Select id="year" name="year" defaultValue={year}>
                {years.map((y) => (
                  <option key={y} value={y}>{y}年</option>
                ))}
              </Select>
            </div>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="month">月</Label>
              <Select id="month" name="month" defaultValue={month}>
                {months.map((m) => (
                  <option key={m} value={m}>{m}月</option>
                ))}
              </Select>
            </div>
            <Button type="submit">
              <Download className="h-4 w-4" />
              ダウンロード
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
