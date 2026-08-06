# 架构方案

## 1. 结论

MVP 采用“模块化单体 + 多前端 + 共享契约”，不在首期拆微服务。

```text
微信小程序 ─┐
            ├─ HTTPS API ─ 模块化单体 ─ PostgreSQL
运营管理端 ─┘                  ├─ Redis / 延时任务
                              ├─ 微信支付与退款适配器
                              ├─ 商家转账适配器
                              └─ 对象存储 / 海报生成
```

模块化单体内部按 `identity`、`catalog`、`cart`、`order`、`payment`、`aftersale`、`distribution`、`withdrawal`、`notification` 划分边界。模块通过应用服务和领域事件协作，禁止跨模块直接写表。等交易量或团队规模证明有拆分价值后，再把高负载模块独立部署。

## 2. 为什么这样选

- Taro 保留微信小程序能力，同时让 React/TypeScript 组件化与前后端类型共享成为常规路径。
- Fastify 足够轻，适合先跑通闭环；领域规则不依赖框架，未来迁移到队列消费者或独立服务时无需重写。
- PostgreSQL 适合订单、资金流水、分销关系等强一致数据；Redis 仅负责缓存、幂等键和延时任务，不作为账本真相来源。
- Zod 契约同时承担运行时校验和 TypeScript 类型来源，防止“类型通过但线上响应漂移”。

## 3. 不变量

- 金额以整数“分”存储，禁止浮点金额。
- 比例以基点存储，`10000 bps = 100%`。
- 支付回调、退款回调、结算任务和提现打款必须幂等。
- 分销关系首次绑定后不可覆盖，并用唯一约束阻止重复绑定。
- 佣金使用追加式账本：待结算、可提现、冻结、扣回均生成流水，不直接改历史记录。
- 每张订单保存生效时的分润规则快照，后台修改只影响新订单。
- 所有资金状态变化写审计日志；敏感操作要求管理员身份与权限校验。

## 4. 计划中的数据边界

首个持久化迭代至少包含以下聚合：

- `users`、`wechat_identities`、`addresses`
- `categories`、`products`、`skus`、`inventory_ledger`
- `carts`、`orders`、`order_items`、`payments`
- `after_sales`、`refunds`
- `distribution_bindings`、`distributors`、`commission_rules`
- `commission_entries`、`withdrawals`
- `outbox_events`、`admin_audit_logs`

订单、支付和佣金写入放在同一数据库事务内，并通过 outbox 异步触发通知、海报和延时任务。

## 5. 外部能力适配

微信能力全部放在端口/适配器之后：

- `WechatIdentityGateway`：登录凭证换取用户标识。
- `WechatPayGateway`：预支付、支付回调验签、退款。
- `WechatTransferGateway`：审核通过后的商家转账。
- `WechatMessageGateway`：订单、佣金、提现服务通知。
- `PosterGenerator`：商品主图、二维码和文案合成。

开发和测试默认使用内存或沙箱适配器；只有在 AppID、商户号、证书、回调域名和企业资质齐备后才启用生产适配器。
