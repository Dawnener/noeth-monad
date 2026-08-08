# Mojo Event 14 submission copy

## 项目名称

无需 ETH 跨链｜NoETH Monad

## 一句话简介

不用先买 ETH，也能把 Base USDC 带到 Monad，并同时获得第一笔 MON Gas。

## 项目描述

NoETH Monad 是一个面向 Monad 新用户的“无需源链 ETH”onboarding 路由原型。

许多用户已经在 Base 持有 USDC，却会因为没有 ETH 无法开始跨链；即使资产到达 Monad，又可能因为没有 MON 无法完成第一笔链上操作。传统流程要求用户先购买两条链的原生 Gas Token，步骤多、成本不透明，也容易造成新用户流失。

NoETH Monad 使用 Relay 实时报价展示 solver-sponsored route：solver 代付 Base 执行 Gas，成本透明地计入 USDC 路线报价，并在目标端同时交付 USDC 与少量 MON。用户不需要先持有 Base ETH，到达 Monad 后也能直接开始下一笔链上操作。

当前 MVP 已实现：Base USDC → Monad 实时报价、0 ETH source-gas 展示、MON destination top-up、MetaMask 与 Bitget Wallet 地址选择、只读余额预检、移动端钱包入口，以及完整的 Judge Demo 与安全模拟回执。

为保证安全，当前公开版本停在 quote + simulation 边界：不会请求私钥、permit、approval 或交易签名，也不会广播交易。未来 live execution 将加入精确金额授权审阅、显式确认、状态轮询和小额真实交易验证。

NoETH Monad 的核心不是“让 Gas 消失”，而是移除“用户必须先持有源链 ETH”这个前置条件：用户用已经持有的稳定币支付透明路线成本，并一步完成 Monad 资产迁移和账户启动。

## 核心亮点

1. 用户无需提前购买 Base ETH。
2. 到达时同时获得 USDC 与第一笔 MON Gas。
3. Relay 实时报价、费用、有效期与来源明确展示。
4. 支持 MetaMask、Bitget Wallet 与移动端 Deeplink。
5. 严格区分实时报价、fallback 与模拟执行，不伪造链上结果。

## 演示地址

https://nogas-monad.dawnener.chatgpt.site

## 建议截图顺序

1. Hero + Base → Monad + 三个核心价值（封面）。
2. Route Builder：25 USDC、0 ETH、MON top-up。
3. Wallet menu 和 preflight。
4. Relay live quote 的费用、ETA、expiry。
5. Safe Demo receipt + before/after 或 architecture。
