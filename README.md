# dsh-quota-dashboard

[![npm](https://img.shields.io/npm/v/dsh-quota-dashboard)](https://www.npmjs.com/package/dsh-quota-dashboard)
[![license](https://img.shields.io/npm/l/dsh-quota-dashboard)](LICENSE)

DeepSeek Harness（DSH）的额度悬浮面板：右侧边缘的悬浮胶囊跟随当前会话模型显示额度，点开后在面板里查看 **DeepSeek、OpenCode Go、GLM / 智谱、小米 MiMo** 的余额与用量。仅适用于 DSH，不适用于 OpenCode（OpenCode 请用 [opencode-quota-dashboard](https://github.com/bricika/opencode-quota-dashboard)）。

![DeepSeek 标签：余额与用量](https://raw.githubusercontent.com/bricika/dsh-quota-dashboard/main/docs/images/hero.png)

*右侧悬浮胶囊与点开的额度面板（DeepSeek 标签）：DeepSeek 余额、累计消费与按日用量柱状图*

![OpenCode Go 标签](https://raw.githubusercontent.com/bricika/dsh-quota-dashboard/main/docs/images/go.png)

*OpenCode Go 标签：本期用量池、5 小时 / 本周窗口与分模型额度（带“当前”“自动校准”标记）*

## 功能

- **DeepSeek**：API 余额、可用状态、历史累计消费、赠金；DSH 已登录 DeepSeek 账号时还能看官网用量（近 3 / 7 / 30 天或自定义日期，金额 / Tokens 柱状图，请求数、日均消耗、模型明细、API Key 拆分）
- **OpenCode Go**：官方月度用量池、5 小时 / 本周窗口、重置时间、剩余金额，以及 DeepSeek V4.1 Flash / GLM-5.3 Flash / MiMo V2.6 Flash 的分模型额度（标出当前会话模型）
- **GLM / 智谱**：账户余额、累计消费、Coding Plan 5 小时 / 周窗口；官方不提供按日用量，插件本地按天采样并画图
- **小米 MiMo**：余额（现金 / 赠金）、Token Plan credits、近 3 / 7 / 30 天用量与金额图表
- **悬浮胶囊**：默认只显示图标，悬停展开为当前模型的额度（Go 显示剩余美元 + 使用率，其余显示余额），红色表示需要关注，每 2 分钟刷新一次

## 安装

要求 **DSH >= 0.2.2-rc.1**。在侧栏 **插件 → 已安装 → 添加插件** 填入 npm 包名（推荐）：

```text
dsh-quota-dashboard
```

或命令行（profile 按实际客户端调整：`desktop` / `web`）：

```powershell
dsh plugin --profile desktop add dsh-quota-dashboard
```

<details>
<summary>本地目录 / tgz 安装</summary>

插件管理器里填本地目录或 tgz 路径，或命令行 `dsh plugin --profile desktop add C:\path\to\dsh-quota-dashboard`。如果只执行了 `pnpm add`，确认 profile 的 `package.json` 的 `dsh.profile.bundles` 里有 `dsh-quota-dashboard`；插件管理器会自动处理这一步。
</details>

## 使用

- 悬浮胶囊默认在右侧、权限审批盾牌上方；点击打开面板并自动切到当前模型对应的标签；`Esc`、右上角 × 或点击面板外关闭。
- **DeepSeek / GLM / MiMo** 标签：余额卡 + 用量卡，日期范围（3 / 7 / 30 天或自定义，最多 180 天）和金额 / Tokens 切换都在用量卡顶部。
- **OpenCode Go** 标签：官方用量池在顶部，下面是 5 小时 / 本周窗口和三个分模型卡片；当前模型带「当前」徽标，自动校准的模型带「自动校准」。
- **设置**：自动刷新、是否读取官网用量 / 分模型用量、自动校准、DeepSeek API 地址、三个模型的手动额度覆盖和立即刷新。
- 面板打开时按设置间隔（默认 5 分钟）刷新，Host 缓存 60 秒至 5 分钟不等，日期范围切换会立即重新读取。

## 数据与安全

设置保存在 `%USERPROFILE%\.dsh\quota-dashboard\state.json`；凭据读取走 DSH 的凭据 seam，插件不复制、不落盘、不写日志任何密钥，浏览器只拿到整理后的数字和状态，外部请求只有 DeepSeek 与 OpenCode 官方 API，没有遥测。DeepSeek 官网用量接口需要 **DSH 已登录的 DeepSeek 账号登录态**，只配 API Key 不够；没有登录时余额仍可读，用量区会提示「未登录 DeepSeek 账号」。

<details>
<summary>数据来源与凭据</summary>

| 数据 | 请求 | 凭据 |
|---|---|---|
| DeepSeek API 余额 | `GET https://api.deepseek.com/user/balance` | `DEEPSEEK_API_KEY` |
| DeepSeek 官网用量与钱包摘要 | `GET {platform}/api/v0/usage/by_api_key/amount`、`/cost`、`/users/get_user_summary` | DSH 已登录的 DeepSeek 账号 |
| OpenCode Go 总额度 / 分模型用量 / 本期标价用量 | `GET https://opencode.ai/console/api/go/status`、`/usage/models?range=30d`、`/activity/go?range=mtd` | `OPENCODE_GO_API_KEY` |
| GLM 账户余额 / Coding Plan 窗口 | `GET https://open.bigmodel.cn/api/biz/account/query-customer-account-report`、`/api/monitor/usage/quota/limit` | `ZAI_API_KEY` / `ZHIPU_API_KEY` / `GLM_API_KEY` |
| GLM 按日用量 | 官方不提供；插件把累计消费按天采样到 `glm-history.json` | 同上 |
| MiMo 账户余额 / 日用量 / Token Plan | `GET https://api.xiaomimimo.com/v1/platform/balance`、`/usage/daily`、`https://token-plan-cn.xiaomimimo.com/v1/platform/token_plan` | `XIAOMI_API_KEY` / `MIMO_API_KEY`；Token Plan 用 `XIAOMI_TOKEN_PLAN_API_KEY`（`tp-`） |
</details>

<details>
<summary>额度口径：$10 是订阅价，$60 是用量池</summary>

OpenCode Go 的 `go/status` 返回的本期用量池是 **$60**（`month.limitMicroCents`），$10 是月费。分模型表里的 $80 / $100 / $60 / $15 是**同一个 $60 池按模型标价折算出的单模型上限**，不是独立钱包，不能相加；官方池是最终限制，模型条只是同一池的不同刻度。

自动校准：OpenCode 只暴露总池，不暴露账户实际历史额度。插件用 `实际额度 ≈ 本期标价用量 × 用量池 / 官方池已用` 反推本期用量最多模型的额度，并吸附到 OpenCode 实际提供过的档位（$80 / $100 / $60 等）。只对本期用量最多的模型生效；多模型混用或账户中途改额度时可能短暂偏差，可在设置里给对应模型填一个数字固定下来（留空恢复自动）。
</details>

## 已知限制

- DeepSeek 官网用量依赖账号登录态；DSH 账号退出后用量不可读。
- Go 分模型额度是自动校准的标价折算值，官方只给总额度池、不给逐模型剩余额度；仅对本期用量最多的模型可靠，可手动覆盖。
- GLM 官方只返回累计消费，按日用量从插件运行起逐步积累，首次运行前几天可能不完整。
- 日期范围最多 180 天，且不能选未来日期。
- 所有请求在 Host 侧发出；运行机器需要能访问 `api.deepseek.com`、`platform.deepseek.com`、`opencode.ai`。

## 开发与许可

```powershell
node test/data.test.mjs
node test/host.test.mjs
node tools/live-probe.mjs 7d  # 真实请求一次并输出脱敏快照到 build/quota-snapshot.json，不打印密钥
```

卸载：在插件管理器卸载，或 `dsh plugin --profile desktop remove dsh-quota-dashboard` 并从 profile 的 `dsh.profile.bundles` 删除后重启；删除 `%USERPROFILE%\.dsh\quota-dashboard` 可清除设置与校准缓存。发布步骤见 [PUBLISHING.md](https://github.com/bricika/dsh-quota-dashboard/blob/main/PUBLISHING.md)。MIT License。
