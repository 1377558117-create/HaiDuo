# 海朵好物商城

海朵好物商城小程序的客户演示版与后续生产开发骨架。当前代码已覆盖用户端小程序、运营管理端、API、共享接口契约和核心领域规则，可以完整演示商品浏览、确认订单、订单中心、分销中心及后台运营流程。

## 技术栈

- 微信小程序：Taro 4.2 + React 18 + Sass + Webpack 5
- 运营管理端：React 19 + Vite 8
- API：Fastify 5 + Zod + PGlite（本地持久化）
- 领域与契约：独立 TypeScript workspace 包
- 工程：Node.js 24 LTS + pnpm 11 + Vitest

## 目录

```text
apps/
  miniapp/      微信小程序：13 个页面与商品下单、地址及售后主流程
  admin/        运营管理端：12 个栏目、商品资料维护、CSV 导入与库存工作台
  api/          Fastify API、商品/库存持久化、导入事务与合约烟测
packages/
  contracts/    前后端共享 Zod 契约
  domain/       金额、订单状态机、二级分销佣金纯函数
docs/           架构决策与 MVP 迭代顺序
```

## 本地运行

要求 Node.js 24+、pnpm 11+。

```powershell
pnpm.cmd install
pnpm.cmd dev:api
pnpm.cmd dev:admin
pnpm.cmd dev:miniapp
```

- API 默认运行在 `http://127.0.0.1:3000`。
- 管理端默认运行在 `http://127.0.0.1:5173`。
- 小程序编译到 `apps/miniapp/dist`，使用微信开发者工具打开 `apps/miniapp`。
- 本地库存数据默认保存在 `apps/api/data/inventory`，重启 API 后仍会保留。
- Windows PowerShell 如果提示禁止运行 `pnpm.ps1`，统一使用 `pnpm.cmd`。
- 对外展示前请阅读 [客户讲解手册](docs/customer-demo-guide.md)，现场负责人可直接使用 [展示启动清单](docs/boss-presentation-checklist.md)。

## 验证命令

```powershell
pnpm.cmd format:check
pnpm.cmd typecheck
pnpm.cmd test
pnpm.cmd build

# 或一次执行全部门禁
pnpm.cmd check
```

## 当前业务基线

- 二级分销封顶。
- 首次点击推广链接绑定上级，绑定后永久有效。
- 首单确认收货后获得分销资格。
- 买家确认收货或发货 15 天自动确认后，佣金才可结算。
- 最低提现 100 元，微信零钱到账，人工审核 1-3 个工作日。
- 佣金比例当前使用 PRD 推荐区间中值作为草案：一级直推 12%、二级直推 10%、上级团队奖励 4%；生产启用前必须由客户方确认并由超级管理员发布。

## 演示版边界

- 管理后台的栏目跳转、搜索、筛选、审核、开关和规则保存均可演示。
- 小程序可体验首页、商品列表、商品详情、购物车、确认订单、地址管理、订单中心、退款售后、个人中心和分销中心。
- 小程序商品目录以及订单、佣金和提现目前仍使用预置数据。
- 商品新增、编辑和 CSV 批量导入已接入本地持久化；图片文件上传与生产 PostgreSQL 尚未接入。
- 真实微信登录、支付、退款、物流、服务通知和商家转账尚未接入。相关密钥与商户资质不得提交到仓库。
