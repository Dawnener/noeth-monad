# 无需 ETH 跨链｜NoETH Monad

> 不用先买 ETH，也能把 Base USDC 带到 Monad，并同时获得第一笔 MON Gas。

[Live Demo](https://nogas-monad.dawnener.chatgpt.site) · [Creation Record](https://nogas-monad.dawnener.chatgpt.site/provenance.json)

![NoETH Monad competition cover](./public/competition-cover.png)

## 项目概述

NoETH Monad 是一个面向 Monad 新用户的“无需源链 ETH”onboarding 路由原型。它解决一个很具体的冷启动问题：用户已经持有 Base USDC，却因为没有 Base ETH 无法开始跨链；到达 Monad 后，又可能因为没有 MON 无法完成第一次链上操作。

本项目通过 Relay 实时报价展示 solver-sponsored route：solver 代付源链 Gas，成本体现在 USDC 报价中，目标端同时交付 USDC 与少量 MON。Gas 没有消失，而是从“用户必须提前持有 ETH”变成“透明计入稳定币路线成本”。

## 核心价值

```text
普通流程
Base USDC → 买 ETH → 支付 Base Gas → 跨链 → 买 MON → 使用 Monad DApp

NoETH Monad
Base USDC → 审阅 sponsored quote → Monad USDC + MON → 直接使用 DApp
```

- **0 ETH source requirement**：用户无需提前准备 Base ETH。
- **Arrive ready**：目标端包含 MON top-up，不会“跨过去却动不了”。
- **费用透明**：Gas 仍然存在，由 solver 支付并反映在 USDC 路线成本中。
- **安全原型**：当前版本不索取私钥、不请求签名、不发送交易。

## 已实现功能

- Relay `/quote/v2` 的 Base USDC → Monad USDC 实时报价；
- 明确展示 `0 ETH` source-gas requirement；
- 目标端 MON top-up、报价成本、预计时间、有效期；
- MetaMask 与 Bitget Wallet 地址选择；
- Bitget Wallet 移动端 Deeplink；
- 只读 Base USDC 余额与网络预检；
- 30 秒 Judge Demo；
- 确定性安全模拟、时间线与可复制 receipt；
- Relay 不可用时明确标注的 fallback estimate；
- 响应式桌面与移动端界面；
- 公开机器可读创作记录 `/provenance.json`。

## 当前安全边界

当前版本是 **live quote + interactive simulation**，不是资产执行器。

- 钱包连接仅用于读取地址、网络和 Base USDC 余额；
- `Run safe demo` 只播放确定性产品流程；
- 不请求 permit、approval 或交易签名；
- 不广播交易；
- 不托管资产；
- 不读取或保存私钥、助记词。

未来的 live execution 必须先加入：精确金额授权预览、显式用户确认、状态轮询、失败恢复以及受限资金测试。

## 架构

```text
┌─────────────────┐    read-only     ┌──────────────────┐
│ MetaMask/Bitget │ ───────────────▶ │   NoETH Monad    │
│ Base USDC owner │  address/balance │   Web interface  │
└─────────────────┘                  └────────┬─────────┘
                                             │ POST /api/quote
                                             ▼
                                    ┌──────────────────┐
                                    │ Relay Quote API  │
                                    │     /quote/v2    │
                                    └────────┬─────────┘
                                             │ proposed route
                                             ▼
                                    ┌──────────────────┐
                                    │ Relay solver     │
                                    │ pays source gas  │
                                    └────────┬─────────┘
                                             │ future execution
                                             ▼
                                    ┌──────────────────┐
                                    │ Monad recipient  │
                                    │   USDC + MON     │
                                    └──────────────────┘
```

更完整的信任模型与数据边界见 [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)。

## 为什么是 Monad

本项目不是把目标链名称替换成 Monad 的普通 Bridge UI。它针对的是 Monad 新用户的第一次链上操作：稳定币到达并不等于 onboarding 完成，用户还需要 MON 支付下一笔交易。NoETH Monad 把“跨链资产”和“启动目标链账户”合并成一次路线。

## 技术栈

- Next-compatible React application powered by vinext
- TypeScript
- Cloudflare Workers / OpenAI Sites hosting
- Relay Quote API
- EIP-1193 wallet providers
- MetaMask and Bitget Wallet
- Node test runner

## 本地运行

要求：Node.js 22.13+、pnpm 11+。

```bash
pnpm install
pnpm dev
```

打开终端输出的本地地址。演示不需要钱包；点击 `Run 30-second Judge Demo` 即可完成一轮体验。

## 验证

```bash
pnpm build
pnpm test
pnpm lint
```

## 项目结构

```text
app/page.tsx              主交互界面与 Judge Demo
app/api/quote/route.ts    Relay quote adapter 与 fallback
app/globals.css           响应式视觉系统
tests/                    渲染与安全边界测试
docs/ARCHITECTURE.md      架构、信任模型、风险边界
docs/DEMO_SCRIPT.md       90 秒比赛演示脚本
docs/SUBMISSION.md        Mojo 提交页文案
public/provenance.json    机器可读创作记录
```

## 项目状态与路线图

### 已完成

- [x] 实时报价
- [x] 钱包与余额预检
- [x] MON destination top-up 表达
- [x] Judge Demo 和安全模拟
- [x] 移动端钱包入口
- [x] 创作与来源记录

### 下一阶段

- [ ] 精确金额 Permit 审阅
- [ ] Relay request / transaction 状态轮询
- [ ] 小额受限 live execution
- [ ] Monad Explorer 交易证据
- [ ] 失败路线恢复和用户退款状态

## 作者与许可

Original concept and prototype by **Dawnener**, created for Mojo Event 14.

© 2026 Dawnener. All rights reserved. See [`COPYRIGHT.md`](./COPYRIGHT.md). Public source is provided for judging and technical review; no permission is granted to reproduce or redistribute the original project materials unless explicitly stated.

Relay, Base, Monad, MetaMask and Bitget Wallet remain the property of their respective owners.
