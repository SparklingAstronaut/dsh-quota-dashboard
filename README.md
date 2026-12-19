# dsh-quota-dashboard

[![npm](https://img.shields.io/npm/v/dsh-quota-dashboard)](https://www.npmjs.com/package/dsh-quota-dashboard)
[![license](https://img.shields.io/npm/l/dsh-quota-dashboard)](LICENSE)

DeepSeek Harness 的额度悬浮面板。右侧边缘有一个小胶囊，点开后可以看：

- **DeepSeek 官方 API**：余额、可用状态、历史累计消费、赠金；
- **DeepSeek 官网用量**：近 3 / 7 / 30 天或自定义日期，本地自然日聚合的金额与 Tokens 柱状图，可切换金额 / Tokens；包含请求数、日均消耗、模型明细、API Key 拆分；
- **OpenCode Go 多账号**：在余额面板内管理多个 API Key，分别显示每个账号 5 小时 / 本周 / 本月的官方 usage 百分比、重置时间与告警，并提供账号池等权平均视图；
- **GLM / 智谱**：账户余额、累计消费、Coding Plan 5 小时 / 周窗口；官方不提供按日用量，插件本地按天采样并画图；
- **小米 MiMo**：余额（现金 / 赠金）、Token Plan credits、近 3 / 7 / 30 天用量与金额图表。

> 这是 **DeepSeek Harness（DSH）** 插件，不是 OpenCode 插件。OpenCode 有独立的插件 API；详见下方「与 OpenCode 的关系」。

## 安装

### 插件管理器（推荐）

侧栏 **插件 → 已安装 → 添加插件**，填入 npm 包名：

```text
dsh-quota-dashboard
```

或填本地目录 / tgz：

```text
C:\path\to\dsh-quota-dashboard
C:\path\to\dsh-quota-dashboard-0.2.5.tgz
```

### 命令行

```powershell
dsh plugin --profile desktop add dsh-quota-dashboard
```

profile 按实际客户端调整（`desktop` / `web`）。本地开发时可直接装目录：

```powershell
dsh plugin --profile desktop add C:\path\to\dsh-quota-dashboard
```

如果只执行了 `pnpm add`，确认 profile 的 `package.json` 的 `dsh.profile.bundles` 里有 `dsh-quota-dashboard`；插件管理器会自动处理这一步。

## 使用

- 悬浮按钮默认只显示一个图标；鼠标移到图标上展开为**当前会话模型**的额度（多个 Go 账号时显示账号池平均已用百分比，悬停标题列出各账号；DeepSeek / GLM / MiMo 显示余额），点击打开面板并自动切到对应标签。
- 悬浮胶囊默认在右侧、权限审批盾牌上方；红色表示需要关注。
- 点击打开面板；`Esc`、右上角 ×、或点击面板外关闭。
- **DeepSeek** 标签：余额卡（余额 / 累计消费左右并排）+ 用量卡。日期范围和金额 / Tokens 切换都在用量卡顶部。
- **OpenCode Go** 标签：每个账号一张卡，分别列出 5 小时 / 本周 / 本月已用百分比、重置时间与进度条；多个启用账号时顶部还会显示「账号池平均已用」。某个账号读取失败时仍保留它的错误卡，且不会用剩余账号的读数冒充完整平均值。
- **GLM** 标签：余额卡 + 用量卡（金额 / Tokens 图表，3 / 7 / 30 天或自定义）。GLM 官方 API 只返回累计消费，不返回按日用量；插件从本次运行起按天记录累计消费差，历史会逐步积累。开通 Coding Plan 后还会显示 5 小时 / 周窗口。
- **MiMo** 标签：余额卡 + 用量卡（金额 / Tokens 图表，3 / 7 / 30 天或自定义），数据来自 MiMo 官方日用量接口；有 Token Plan 时追加 credits 进度。
- **设置**：自动刷新、是否读取官网用量、DeepSeek API 地址等常规选项；在「OpenCode Go 账号」区域可以直接填写 API Key、添加多个账号，并改名、启用/停用、替换 Key 或删除。Key 输入框为密码框，保存后不回显；凭据状态会额外列出已配置的 GLM / MiMo Key。

## 数据来源

| 数据 | 请求 | 凭据 |
|---|---|---|
| DeepSeek API 余额 | `GET https://api.deepseek.com/user/balance` | `DEEPSEEK_API_KEY` |
| DeepSeek 官网用量 | `GET {platform}/api/v0/usage/by_api_key/amount` 与 `/cost` | DSH 已登录的 DeepSeek 账号（`deepseekAccount.getPlatformSession()`） |
| DeepSeek 官网钱包摘要 | `GET {platform}/api/v0/users/get_user_summary` | 同上 |
| OpenCode Go 三窗口额度 | `GET https://opencode.ai/inference/go/v1/usage` | 设置页添加的账号 Key（DSH 凭据存储）；未添加账号时回退 `OPENCODE_GO_API_KEY` / `OPENCODE_API_KEY` |
| GLM 账户余额 | `GET https://open.bigmodel.cn/api/biz/account/query-customer-account-report` | `ZAI_API_KEY` / `ZHIPU_API_KEY` / `GLM_API_KEY` |
| GLM Coding Plan 窗口 | `GET https://open.bigmodel.cn/api/monitor/usage/quota/limit` | 同上；未订阅时返回 `hasPlan:false` |
| GLM 按日用量 | 官方不提供；插件把累计消费按天采样到 `glm-history.json` | 同上 |
| MiMo 账户余额 | `GET https://api.xiaomimimo.com/v1/platform/balance` | `XIAOMI_API_KEY` / `MIMO_API_KEY` |
| MiMo Token Plan | `GET https://token-plan-cn.xiaomimimo.com/v1/platform/token_plan` | `XIAOMI_TOKEN_PLAN_API_KEY`（`tp-`） |
| MiMo 近 7 天用量 | `GET https://api.xiaomimimo.com/v1/platform/usage/daily?start_date=…&end_date=…` | 同余额 Key |

官网用量接口需要 **DeepSeek 账号登录态**，只配 API Key 不够；没有登录时余额仍然可读，用量区域会提示「未登录 DeepSeek 账号」。

## OpenCode Go 的数据口径与账号池

- 官方 usage 接口只返回 `rolling` / `weekly` / `monthly` 三个账户级窗口的 `percent`、`status`、`resetsAt`，不返回美元余额、本期金额或逐模型剩余额度。插件保持金额字段为 `null`，不用旧池或默认值估算。
- 账号按添加顺序排列；已停用账号不参与综合平均和告警；读取失败的启用账号仍显示自己的错误卡片。
- 只有全部启用且不同的 Key 都成功读取时才计算账号池平均。平均口径是每个窗口「已用百分比」的等权平均，按启用且不同的 Key 计数；同一把 Key 只计一次，不同账号的额度不能相加。若有启用账号读取失败，只显示可读数量并告警，不计算平均值。
- 没有在设置页添加任何账号时，回退到旧的 `OPENCODE_GO_API_KEY` / `OPENCODE_API_KEY` 单 Key 路径；添加账号后使用设置页中的账号列表。

## 配置与数据文件

- 设置、缓存和账号的非敏感元数据保存在 `%USERPROFILE%\.dsh\quota-dashboard\state.json`；账号元数据只有随机 id、显示名称和启用状态。
- 在面板里填写的 API Key 通过 DSH 的 credentials seam 保存为 `DSH_QUOTA_GO_ACCOUNT_<ID>` 凭据；插件不会把 Key 写进 `state.json`、日志或返回给浏览器的 JSON。
- 浏览器只拿到整理后的数字、状态和脱敏的凭据状态，**不会拿到 API Key、凭据引用或账号 token**。写操作仅接受同源 POST；凭据服务缺失或只读时会返回错误并保持原状态。
- 外部请求只有 DeepSeek 与 OpenCode 官方 API，没有遥测。

## 刷新与缓存

- 悬浮胶囊每 2 分钟刷新一次摘要。
- 面板打开时按设置间隔（默认 5 分钟）刷新；日期范围切换会立即重新读取。
- Host 缓存：余额 60 秒，官网用量 3 分钟；Go usage 按凭据引用分别缓存 60 秒。保存账号、替换 Key / 启停 / 删除或设置页的「立即刷新」都会清空缓存，新 Key 下一次读取立即生效。

## 回滚

- 插件管理器卸载，或 `dsh plugin --profile desktop remove dsh-quota-dashboard`；
- 从 profile 的 `dsh.profile.bundles` 删除 `dsh-quota-dashboard`，重启；
- 删除 `%USERPROFILE%\.dsh\quota-dashboard` 可清除设置与校准缓存。

## 已知限制

- DeepSeek 官网用量依赖账号登录态；DSH 账号退出后用量不可读。
- OpenCode Go 的官方 usage 接口只给百分比，不给美元金额；账号池平均也只是百分比的等权平均。在面板里保存 Key 需要当前 DSH 提供可写的 credentials 服务，只读存储仍可读取但无法从界面保存。
- 日期范围最多 180 天，且不能选未来日期。
- 所有请求在 Host 侧发出；运行机器需要能访问 `api.deepseek.com`、`platform.deepseek.com`、`opencode.ai`。

## 与 OpenCode 的关系

这个包只适用于 DSH。OpenCode 的插件 API 不同（`@opencode/plugin` 的 server / TUI / GUI 三部分），不能直接加载本包。

不过数据层是可复用的：DeepSeek 余额/用量、OpenCode Go 额度都是普通 HTTP API。如果要支持 OpenCode，需要另做一个包：

- OpenCode **TUI 插件**：加 `/quota` 命令；
- OpenCode **Desktop GUI 插件**：用 `./gui-experimental` 做面板；
- 或独立 CLI 仪表盘，DSH 和 OpenCode 都能用。

## 开发

```powershell
cd dsh-quota
node test/data.test.mjs
node test/host.test.mjs
node tools/live-probe.mjs 7d
```

`tools/live-probe.mjs` 会读取本机 DSH 凭据，真实请求一次并输出脱敏快照到 `build/quota-snapshot.json`，不会打印密钥。

发布到 npm / GitHub 的步骤见 [PUBLISHING.md](https://github.com/bricika/dsh-quota-dashboard/blob/main/PUBLISHING.md)。

## License

MIT
