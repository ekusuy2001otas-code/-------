# ディレクトリ構成（提案）

```
kintai-app/
├─ prisma/
│  ├─ schema.prisma          # DB スキーマ（本フェーズで作成）
│  ├─ seed.ts                # 初期データ投入（本フェーズで作成）
│  └─ migrations/            # `prisma migrate` で自動生成
│
├─ src/
│  ├─ app/
│  │  ├─ (auth)/             # 認証ルートグループ（未ログインで可）
│  │  │  ├─ login/page.tsx
│  │  │  └─ register/page.tsx
│  │  │
│  │  ├─ (employee)/         # 従業員ルートグループ（要 EMPLOYEE/ADMIN）
│  │  │  ├─ dashboard/page.tsx     # 打刻＆ステータス
│  │  │  ├─ history/page.tsx       # 勤務履歴（月別）
│  │  │  └─ requests/page.tsx      # 各種申請
│  │  │
│  │  ├─ (admin)/            # 管理ルートグループ（要 ADMIN）
│  │  │  ├─ dashboard/page.tsx     # サマリー・アラート
│  │  │  ├─ employees/page.tsx     # 実績管理・修正
│  │  │  ├─ approvals/page.tsx     # 承認ワークフロー
│  │  │  └─ export/page.tsx        # CSV エクスポート
│  │  │
│  │  ├─ api/
│  │  │  ├─ auth/[...nextauth]/route.ts  # Auth.js
│  │  │  ├─ attendance/route.ts          # 打刻API
│  │  │  └─ export/route.ts              # CSV ストリーム
│  │  │
│  │  ├─ layout.tsx
│  │  └─ globals.css
│  │
│  ├─ components/
│  │  ├─ ui/                 # shadcn/ui 生成コンポーネント
│  │  └─ features/           # 打刻ボタン・履歴テーブル等
│  │
│  ├─ lib/
│  │  ├─ prisma.ts           # PrismaClient シングルトン
│  │  ├─ auth.ts             # Auth.js 設定（authConfig / handlers）
│  │  ├─ time.ts             # Asia/Tokyo 変換ユーティリティ
│  │  ├─ validations/        # Zod スキーマ
│  │  └─ utils.ts            # cn() 等
│  │
│  ├─ server/
│  │  ├─ actions/            # Server Actions（申請・承認・集計）
│  │  └─ services/           # ドメインロジック（打刻状態遷移など）
│  │
│  └─ middleware.ts          # ロール別ルーティング保護
│
├─ .env.example
├─ package.json
├─ tailwind.config.ts
├─ tsconfig.json
└─ next.config.mjs
```

## 採用方針
- **App Router + ルートグループ**で「未認証 / 従業員 / 管理者」を物理的に分離し、`middleware.ts` で一括保護。
- **Server Actions 中心**（申請・承認・集計）、打刻とCSVのみ Route Handler（外部呼び出し・ストリーム配信のため）。
- **時刻は `lib/time.ts` に集約**：DBはUTC、表示/集計は `Asia/Tokyo`。直書きの `new Date()` 変換を禁止しズレを防ぐ。
- **バリデーションは `lib/validations/` の Zod**を Server Action / API 双方で共有。
```
