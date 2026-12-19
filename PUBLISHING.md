# 发布指南（npm + GitHub）

这个包已经按公开发布整理好：

- npm 包名：`dsh-quota-dashboard`（已查过，当前可用）
- 版本：`0.2.6`
- GitHub 仓库（预设）：`https://github.com/bricika/dsh-quota-dashboard`
- 许可证：MIT
- 已移除 `private`，补了 `author` / `repository` / `homepage` / `bugs` / `engines`

> 如果 GitHub 用户名不是 `bricika`，把 `package.json` 里的 `repository` / `homepage` / `bugs` 和下面的仓库地址统一替换掉。

## 一、npm 用户名在哪看

npm 的用户名不是 GitHub 用户名，需要单独注册：

1. 打开 <https://www.npmjs.com/signup> 注册；注册时填的 **Username** 就是 npm 用户名。
2. 注册后先完成邮箱验证；建议顺手开启 2FA（发布时可能要输入一次性验证码）。
3. 登录后点右上角头像 → **Profile**，地址栏里的 `https://www.npmjs.com/~<username>` 就是用户名。
4. 或者在终端登录后执行：

```powershell
npm login --registry https://registry.npmjs.org/
npm whoami --registry https://registry.npmjs.org/
```

`npm whoami` 输出的就是当前登录的 npm 用户名。

> 当前这台机器还没有登录 npm（`npm whoami` 报 `ENEEDAUTH`）。发布前需要先 `npm login`，按提示在浏览器完成登录；如果账号开了 2FA，会要求输入一次性验证码。

因为包名是**无 scope** 的 `dsh-quota-dashboard`，npm 用户名不会出现在包名里；用户名只决定“谁有权发布”。

## 二、发布到 npm

在项目目录执行：

```powershell
cd C:\Users\bricika\Documents\deepseek-harness\default-workspace\dsh-quota
npm login --registry https://registry.npmjs.org/
npm whoami --registry https://registry.npmjs.org/
npm publish --dry-run --registry https://registry.npmjs.org/
npm publish --registry https://registry.npmjs.org/
```

说明：

- `--dry-run` 只打包并列出将要发布的文件，不真正上传；确认里面只有 `lib/`、`cordis.patch.yml`、`README.md`、`LICENSE` 和 `package.json`。
- `npm publish` 默认发布公开包；如果以后改成 scoped 包（如 `@bricika/dsh-quota`），用 `npm publish --access public`。
- **本机当前 registry 是 `https://registry.npmmirror.com`（安装用的镜像），发布必须显式加 `--registry https://registry.npmjs.org/`**。镜像只读，不能发布。
- 发布成功后，包页面是 `https://www.npmjs.com/package/dsh-quota-dashboard`。
- 复查版本：

```powershell
npm view dsh-quota-dashboard version --registry https://registry.npmjs.org/
```

## 三、上传到 GitHub

这台机器有 Git，但没有 GitHub CLI（`gh`）。用网页建仓库 + Git 命令推送即可。

### 1. 网页创建仓库

> **不要走 GitHub 侧栏的 Projects → Create project。** 那个对话框里的 Team planning / Kanban / Feature release / Bug tracker 是**项目板模板**，不是代码仓库；直接点 × 关掉。发布插件请用右上角 **+ → New repository**。

1. 登录 <https://github.com>。
2. 右上角 **+** → **New repository**。
3. 仓库名填 `dsh-quota-dashboard`，选 **Public**。
4. **不要**勾选 “Add a README file”“Add .gitignore”“Choose a license”（本地已经有这些文件）。
5. 点 **Create repository**，复制页面上的 HTTPS 地址，例如：

```text
https://github.com/bricika/dsh-quota-dashboard.git
```

### 2. 推送本地仓库

这个项目**已经**在本地执行过 `git init`、`git add`、`git commit`，并设置了 `origin`。你在网页创建好空仓库后，只需要：

```powershell
cd C:\Users\bricika\Documents\deepseek-harness\default-workspace\dsh-quota
git remote -v
git push -u origin main
```

如果 GitHub 用户名不是 `bricika`，先改远程地址：

```powershell
git remote set-url origin https://github.com/<你的用户名>/dsh-quota-dashboard.git
git push -u origin main
```

第一次 `git push` 会弹出 GitHub 登录窗口（Git Credential Manager）；按提示在浏览器登录即可。GitHub 不接受账号密码直接推送；如果窗口没弹出，可以装 GitHub CLI 后 `gh auth login`，或使用 Personal Access Token。

推送完成后打 tag 并推送：

```powershell
git tag v0.2.6
git push origin v0.2.6
```

然后在仓库 **Releases → Draft a new release** 选择 `v0.2.6` 发布。

### 3. 给仓库加 topic

仓库页面 → 右侧 **About** 旁的齿轮 → **Topics** → 添加：

```text
dsh-plugin
```

这是社区市场扫描插件的关键标记。

### 4. 建 Release

仓库页面 → **Releases** → **Draft a new release**：

- Tag：`v0.2.6`
- Title：`v0.2.6`
- 说明里写：首个公开版本，DeepSeek 余额/用量 + OpenCode Go 自动校准。
- 发布。

## 四、提交到社区市场

发布 npm + GitHub 后，按顺序做：

1. **dsh-plugin.org / DSH Plugin Hub**  
   提交页：<https://dsh-plugin.org/zh/submit>  
   要求：公开仓库、`dsh-plugin` topic、根目录 `package.json`、README 有安装命令、导出 `apply(ctx)`。发布 npm 后才会出现在它的“插件中心”。

2. **awesome-dsh-plugin（dshmarket 的数据源）**  
   仓库：<https://github.com/awesome-dsh-plugin/awesome-dsh-plugin>  
   按仓库 `contributing.md` 提 PR，把插件加到 “Usage & Billing” 分类。dshmarket 会使用同一份索引。

3. **DSH 内置 Discover（可选）**  
   如果想让别人直接加你的索引源，把 `market/index.json` 托管到 GitHub Pages 或任意 HTTPS 地址。GitHub Pages 需要在仓库 **Settings → Pages** 里选择从 `main` 分支根目录发布，发布后地址是：

   ```text
   https://bricika.github.io/dsh-quota-dashboard/market/index.json
   ```

   对方在 **插件 → 发现 → 索引源** 添加这个 URL 即可。本地验证索引格式可以先用 `market/index.json` 的内容对照 DSH 的 format 1。

## 五、以后发新版本

1. 改代码，更新 `lib/data.js` 和 `lib/client.js` 里的 `BUILD`。
2. `npm version patch`（或 `minor` / `major`），它会自动改 `package.json` 版本并打 Git tag。
3. 跑测试：

```powershell
npm test
npm publish --dry-run
npm publish
```

4. `git push --follow-tags`。
5. 到 dsh-plugin.org / awesome-dsh-plugin 等待刷新；如果索引是自托管的，更新 `market/index.json` 的版本和 `publishTimestamp`。

## 六、发布前检查清单

- [ ] `npm whoami` 有输出，确认登录的是自己的 npm 账号
- [ ] `npm publish --dry-run` 只包含预期文件
- [ ] `package.json` 的 `name` / `version` / `repository` 正确
- [ ] `README.md` 的安装命令是 `dsh plugin --profile desktop add dsh-quota-dashboard`
- [ ] GitHub 仓库是 Public，已加 `dsh-plugin` topic
- [ ] 没有把 `.credentials.yaml`、API Key、`build/` 里的个人数据提交进仓库
- [ ] 已建 `v0.2.6` Release
