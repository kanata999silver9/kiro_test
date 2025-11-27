# ナレッジ共有アプリケーション

開発チーム内で技術的な知識を共有・管理するためのWebアプリケーションです。

## プロジェクト構成

- `frontend/` - Next.js (App Router) フロントエンドアプリケーション
- `infrastructure/` - AWS CDK インフラストラクチャコード

## 技術スタック

### フロントエンド
- Next.js 16 (App Router)
- React 19
- TypeScript
- Tiptap (リッチテキストエディタ)
- Tailwind CSS
- AWS Amplify Auth (Cognito認証)

### バックエンド
- AWS Lambda
- Amazon DynamoDB
- Amazon Cognito
- Amazon Bedrock (Claude 3.5 Haiku)
- Amazon S3
- API Gateway

### テスト
- Jest (単体テスト)
- fast-check (プロパティベーステスト)
- Playwright (E2Eテスト)
- React Testing Library

## セットアップ

### 前提条件
- Node.js 20以上
- AWS CLI設定済み
- AWS CDK CLI (`npm install -g aws-cdk`)

### フロントエンドのセットアップ

```bash
cd frontend
npm install
cp .env.local.example .env.local
# .env.localを編集してAWS設定を追加
npm run dev
```

### インフラストラクチャのセットアップ

```bash
cd infrastructure
npm install
npm run build
cdk bootstrap  # 初回のみ
cdk deploy
```

## 開発コマンド

### フロントエンド

```bash
npm run dev          # 開発サーバー起動
npm run build        # プロダクションビルド
npm run test         # 単体テスト実行
npm run test:watch   # テストウォッチモード
npm run test:e2e     # E2Eテスト実行
npm run lint         # リント実行
```

### インフラストラクチャ

```bash
npm run build        # TypeScriptコンパイル
npm run watch        # ウォッチモード
npm run test         # テスト実行
npm run cdk          # CDK CLI
```

## ディレクトリ構造

```
frontend/
├── app/              # Next.js App Router ページ
├── components/       # Reactコンポーネント
├── contexts/         # React Context
├── lib/              # ユーティリティ関数、API クライアント
├── __tests__/        # 単体テスト、プロパティベーステスト
└── e2e/              # E2Eテスト

infrastructure/
├── bin/              # CDK アプリエントリーポイント
├── lib/              # CDK スタック定義
├── lambda/           # Lambda 関数
└── test/             # インフラテスト
```

## テスト戦略

- **単体テスト**: コンポーネント、関数の個別テスト
- **プロパティベーステスト**: fast-checkを使用した正確性プロパティの検証
- **E2Eテスト**: Playwrightを使用したユーザーフローのテスト

## ライセンス

ISC
