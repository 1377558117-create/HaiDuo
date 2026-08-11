# 商品与库存实现说明

## 当前实现

商品与库存已按四层模型拆分：

1. `products`：商品名称、分类、主视觉类型和商品生命周期。
2. `skus`：规格编码、规格说明、价格和 SKU 生命周期。
3. `inventory_levels`：库位下的账面库存、订单预留、版本号。
4. `inventory_ledger`：只追加的库存调整流水，记录调整前后数量、预留快照、原因、操作标识和幂等键。

`sold_out` 不是上架状态，而是由 `账面库存 - 预留库存 <= 0` 实时计算。下架 SKU 不允许销售，但仍允许授权人员盘点和修正库存。

## 调整规则

- 调整请求使用整数 `delta` 表示增减量。
- 客户端提交 `expectedVersion`，服务端通过版本号检测并发修改。
- 每次请求携带 `Idempotency-Key`；相同请求重复提交只重放首次结果，不重复改库存。
- 库存余额更新与流水写入位于同一数据库事务中，任一环节失败时整体回滚。
- 调整后账面库存不得小于订单预留库存。

当前接口：

- `GET /v1/admin/skus`
- `GET /v1/admin/skus/:skuId/inventory`
- `GET /v1/admin/skus/:skuId/inventory-ledger`
- `POST /v1/admin/skus/:skuId/inventory-adjustments`
- `GET /v1/admin/products/:productId`
- `POST /v1/admin/products`
- `PUT /v1/admin/products/:productId`
- `POST /v1/admin/product-imports/preview`
- `POST /v1/admin/product-imports/:batchId/commit`

## 本地与生产边界

本地开发默认使用 PGlite，数据保存在 `apps/api/data/inventory`，便于断电重启后继续调试。PGlite 适用于单机开发和自动化测试，不作为线上多人并发数据库。

生产部署时保留相同表结构和业务契约，切换到 PostgreSQL，并通过连接池执行事务。数据库连接地址、密码和微信商户密钥均只通过部署环境注入，不提交到仓库。

## 后续真实商品导入

客户资料到齐后，按以下顺序接入：

1. 下载管理端提供的 CSV 模板并整理商品基本信息。
2. 上传 CSV，按返回的行号和字段修正资料。
3. 预检通过后确认导入，商品、SKU、库存余额和期初库存流水在同一事务中创建。
4. 在商品编辑抽屉中复核标题、分类、价格和上下架状态。
5. 将客户图片上传到对象存储并保存资源地址。
6. 资料复核后上架，再让小程序读取真实商品 API。

导入接口已经采用“先校验、后提交”的两阶段方式：校验失败时返回具体行号和字段，不写入半成品数据；整批确认使用事务保证商品、SKU 和期初库存一致。同一预检批次重复确认只重放首次结果，不重复创建商品。

CSV 模板列包括：商品编码、商品名称、商品副标题、一级分类、二级分类、视觉类型、封面图片地址、商品状态、SKU 编码、规格名称、销售价格（元）、SKU 状态和期初库存。每个 SKU 占一行；同一商品的多个 SKU 使用相同商品编码和相同商品资料。

## 参考基线

- Medusa `develop@2bb84178156d`：参考商品、变体与库存服务的领域边界。
- PGlite `main@6b6f28d2592a`：参考本地 PostgreSQL 兼容持久化与事务验证方式。
- `@fastify/postgres` `main@b72cfda0f79b`：参考生产 PostgreSQL 连接池与事务接入方向。

本工程依据上述设计思想独立实现，没有直接复制上游业务代码。
