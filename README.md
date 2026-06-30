# 勤怠管理アプリケーション

Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + PostgreSQL + Auth.js(v5) で構築した勤怠管理システム。

## 機能
- 認証（メール+パスワード / ロール: ADMIN・EMPLOYEE）
- 従業員：打刻（出勤/退勤/休憩）、勤務履歴、各種申請（修正/有給/残業）
- 管理者：本日サマリー、申請承認、実績修正（履歴保持）、月次CSVエクスポート

## セットアップ
```bash
cd kintai-app
npm install
cp .env.example .env        # DATABASE_URL / AUTH_SECRET を設定
npx prisma migrate dev --name init
npm run db:seed             # 管理者1+従業員3を投入
npm run dev                 # http://localhost:3000
```

## デモアカウント（パスワード共通: `Password123!`）
| 役割 | メール |
|---|---|
| 管理者 | admin@example.com |
| 従業員 | yamada@example.com / suzuki@example.com / tanaka@example.com |

## 技術メモ
- 時刻は **DBはUTC**、勤務日(@db.Date)は **JST暦日のUTC午前0時** で保存（`src/lib/time.ts` に集約）。
- ルート保護は `src/middleware.ts` + `src/auth.config.ts` の `authorized` で一元化。
- 入力検証は全て Zod（`src/lib/validations/`）、Server Action と API で共有。
- 実績修正は `AuditLog` に差分を記録し上書きしない。

## 主要ディレクトリ
`STRUCTURE.md` を参照。
