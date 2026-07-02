# VibeLayout — AI 电商营销设计助手

上传一份产品资料文档 + 产品图，AI 自动完成「商品理解 → 营销策略 → 视觉设计 → 多平台成品海报」全流程，一键产出**小红书**和**微信公众号**两个平台的带文字成品营销海报。

## 功能

- **单页工作台**：上传、生成过程、结果都在同一页面，四阶段结果逐块浮现。
- **平台无关内容中枢**：营销分析、策略、视觉简报只生成一次，双平台共享，保证信息一致。
- **带文字成品海报**：AI 直接生成图文一体海报，文字烧进图片，融合度高。每张海报逐张生成、逐张浮现。
- **输出**：小红书 3:4 卡片序列 + 微信公众号纵向长图（可一键下载）。

## 技术栈

| 项 | 说明 |
|----|------|
| 框架 | Next.js 16（App Router + Turbopack） |
| 前端 | React 19 + TypeScript 5 + Tailwind CSS 4 |
| 文本 AI | DeepSeek（`deepseek-v4-pro`，OpenAI 兼容接口） |
| 生图 AI | right.codes（`gpt-image-2`，OpenAI 兼容接口） |
| 文档解析 | mammoth（doc/docx）、pdf-parse（pdf）、原生（txt） |

## 快速开始

```bash
npm install
npm run dev      # 开发，默认 http://localhost:3000
npm run build    # 生产构建
npm run start    # 运行生产构建
```

### API Key 配置

无需 `.env`。打开页面后展开「API 配置」面板填入：

- **DeepSeek API Key**（必填）：文本分析三阶段使用。
- **生图 API Key**（可选，right.codes）：不填则海报显示占位图。

Key 存在浏览器 `localStorage`，每次请求由前端通过请求体传给后端，**不写入任何项目文件**。

> ⚠️ 这是「访客自带 Key」模式，适合 Demo / 个人使用。若要用统一的服务端 Key，需改为 `process.env` 读取并自行加访问控制，否则公网暴露的 Key 会被滥用。

## 部署到 Vercel

1. 把项目推到 GitHub：
   ```bash
   git init
   git add .
   git commit -m "init"
   git branch -M main
   git remote add origin <你的 GitHub 仓库地址>
   git push -u origin main
   ```
2. 登录 https://vercel.com → New Project → 选择该仓库 → Deploy。
3. 1-2 分钟后拿到 `xxx.vercel.app` 链接。无需配置环境变量（访客自带 Key）。

### 关于生图与函数超时

单张海报生图约 50-70 秒。为适配 Serverless 函数超时，生图**按张拆分**：前端对每张海报单独调用 `/api/poster-one`，用并发池（默认 3 路）编排，逐张浮现。

- **Vercel Hobby（免费）**：单函数上限 60s，单张生图刚好能过；偶发超时会降级为该张占位图，不影响其他页。
- **Vercel Pro**：可把各 route 的 `maxDuration` 调到 300s，容错更高。
- **自托管 Node / Docker**：无函数超时限制，最稳。`npm run build && npm run start` 即可。

## 目录结构

```
vibelayout/
├── app/
│   ├── page.tsx                    # 根路由，re-export 工作台
│   ├── layout.tsx / globals.css    # 全局布局与样式
│   ├── workspace/page.tsx          # ★ 单页工作台（输入 + 分阶段生成 + 逐张编排）
│   └── api/
│       ├── parse-doc/route.ts      # 文档解析 txt/doc/docx/pdf → 纯文本
│       ├── analyze/route.ts        # 阶段1：营销分析
│       ├── content-plan/route.ts   # 阶段2：营销策略
│       ├── visual-brief/route.ts   # 阶段3：视觉简报
│       └── poster-one/route.ts     # 阶段4：单张海报生成（前端逐张调用）
├── components/
│   ├── upload/FileDropZone.tsx     # 拖拽上传组件
│   └── workshop/
│       ├── StageReveal.tsx         # 阶段结果逐块浮现
│       └── PosterResultPanel.tsx   # 双平台海报展示 + 下载
├── lib/
│   ├── llm.ts                      # ★ DeepSeek + right.codes 调用封装
│   ├── prompts.ts                  # 所有 AI system/user prompt
│   ├── pipeline/                   # 四阶段实现（analyze/contentPlan/visualBrief/generatePosters）
│   └── types/                      # TypeScript 类型定义
└── public/uploads/                 # 占位目录（当前版本不落盘，保留 .gitkeep）
```

## 数据流

```
用户输入（工作台）
  ├── 产品资料文档 → POST /api/parse-doc → 纯文本
  └── 产品图/证明图 → 浏览器端转 base64（不落盘）

前端串行调用文本三阶段（结果逐块浮现）：
  ① POST /api/analyze       → MarketingAnalysis
  ② POST /api/content-plan  → ContentPlan（平台无关，生成一次）
  ③ POST /api/visual-brief  → VisualBrief（通用，生成一次）

阶段④ 按（平台 × 页）展开，前端并发池逐张调用：
  ④ POST /api/poster-one    → 单张 Poster（带文字成品海报）
```

前 3 个阶段平台无关、各调一次 DeepSeek；阶段 ④ 按平台分叉，每平台各生成一套海报（文字烧进图片，排版不同，无法跨平台复用）。

## 已知限制

- **中文文字出错**：AI 直接渲染中文标题/正文，存在错字概率，这是「带文字海报」路线的核心权衡。
- **生图耗时**：单张 50-70s，双平台约 8 页 × 2 张，总耗时数分钟。
- **上游不稳定**：right.codes 偶发超时/5xx，已用重试 + 占位兜底，极端情况仍可能个别页缺图。
- **Key 存 localStorage**：仅适合 Demo / 个人使用，生产环境应改服务端密钥管理。

## 常见任务

- 改 AI 输出内容/风格 → `lib/prompts.ts`
- 改海报构图/版式 → `lib/pipeline/generatePosters.ts`（`COMPOSITION_TEMPLATES` / `buildPosterPrompt`）
- 调生图并发/成功率 → `app/workspace/page.tsx` 前端并发池 `POOL`；单张重试 `MAX_ATTEMPTS`
- 换 AI 供应商/模型 → `lib/llm.ts`
- 改输入表单 → `app/workspace/page.tsx`
