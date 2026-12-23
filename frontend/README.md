# 标书核验 · 投标文件 AI 全量质检

UCAN AI 入企黑客松赛题 29 的 Web 实现。上传招标文件与投标响应文件，系统逐条比对招标要求与响应表述，输出可追溯到页码的评分、风险清单与人工处理留痕。

## 启动

```bash
cd frontend
npm install
npm run api
npm run dev -- --port 5173
```

打开 `http://localhost:5173/` 进入展厅，点击「进入标书评审工作台」。

也可以一次启动前端与本地业务运行时。

```bash
npm run dev:full
```

## 界面结构

| 区域 | 作用 |
| --- | --- |
| 评审范围 | 核验条款数、已响应数、待闭环数 |
| 评分导轨 | 综合评分与六个加权维度，维度可直接筛选风险队列 |
| 风险台账 | 按等级排序的条款清单，支持等级筛选与关键字搜索 |
| 证据对照 | 招标要求原文与投标响应原文并列，附关键表述核验结果 |
| 处理台 | 责任席位、复核节点、处理记录写入与报告导出 |

## 技术栈

Tailwind CSS v4、Radix UI Colors、shadcn 风格组件基座、Lucide 图标、Motion 动效、react-resizable-panels 布局、Zustand 状态。

设计令牌集中在 `src/theme.css`，基础组件在 `src/components/ui.tsx`，业务组件在 `src/features/document/`，状态在 `src/store/document-store.ts`。

## 评审引擎

`server/lib/review.mjs` 包含 10 条可解释核验规则，按六个维度加权得出综合评分。每条规则同时输出命中与缺失的关键表述，工作台据此展示可核对的证据，而不是只给一个分数。

文档正文提取支持 PDF（pdfjs-dist）、DOCX（mammoth）、DOC（macOS textutil）与纯文本。单文件上限 30 MB。

## 报告

`server/lib/report-pdf.mjs` 用 PDFKit 生成评分卡、维度表、风险清单、重点条款核验与处理记录。中文字体使用系统 Unicode 字体，含中文字符串不会落到等宽字体上。

## 检查

```bash
npm run build
npm run test:smoke
```

`test:smoke` 在临时端口和临时状态文件中验证示例评分、处理记录回写、文件上传重评、报告 PDF 下载与状态重启恢复，不会污染当前演示状态。

运行时状态保存在 `server/data/runtime-state.json`，旁路备份为 `runtime-state.json.bak`，临时写入文件为 `runtime-state.json.tmp`，这些文件已加入忽略规则。当前实现用于黑客松演示，尚未接入生产系统、真实账号体系、权限控制和生产数据库。生产接入时应将状态层替换为带事务、权限和审计策略的数据库服务。
