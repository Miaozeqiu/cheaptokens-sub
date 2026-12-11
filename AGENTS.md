# 子账户前端

这是 Vue 3 + Vite 的子账户前端。生产域名是 `https://jmm.submarinedrivers.top`。
默认后端是 `https://api.cheaptokens.shop`，本地开发端口为 5174。

## 修改与检查

- 安装依赖：`npm ci`；本地预览：`npm run dev`；生产构建：`npm run build`。
- 提交前运行 `git diff --check` 和 `npm run build`。
- 部署脚本或 webhook 变更还须运行 `python3 -m unittest discover -s ops -p 'test_*.py'` 和 `bash -n ops/deploy.sh`。
- 保留已有的工作区修改，仅提交本次任务涉及的内容。`/preview/tutorial` 是本地开发用路由，不作为生产入口。
- 教程第五步为「如何多拿 5 块钱」：直接购买【高校】入门型 AI 通用节省计划即可；没有剩余额度要求，也无需开启本站开关。

## 自动部署

- 仓库：`Miaozeqiu/cheaptokens-sub`；生产分支为 `main`。
- Cloudflare Pages 项目：`cheaptokens-sub`，默认域名 `https://cheaptokens-sub.pages.dev`，自定义域名 `https://jmm.submarinedrivers.top`。
- HTML、JS/CSS、图片和字体等构建产物整体托管在 Pages，资源使用同源相对路径。
- 使用 Pages 原生 GitHub 集成，`main` push 后自动构建发布；其他分支用于预览。
- 构建命令：`npm run build:pages`，输出目录：`dist`，仓库根目录构建，Node 22（`.node-version`）。
- `.github/workflows/build.yml` 仅运行构建检查并保存产物；不通过 SSH 向旧服务器上传。
- 默认 API 仍是 `https://api.cheaptokens.shop`。正式域名已在后端跨域配置中使用；预览域名若被拒绝，先核对精确 Origin，不要放宽到通配符。
- `/deployment.json` 包含完整 revision、分支、UTC 构建时间和构建来源，Pages 环境还记录部署 URL。`scripts/write-deployment.mjs` 负责生成。
- `public/_headers` 设置 HTML/普通资源重新验证、Vite 哈希资源长期缓存、版本信息不缓存。Cloudflare 域的浏览器 TTL 或规则也可能覆盖部分资源缓存头，排查时同时核对。
- 不添加根目录 `404.html`，以保留 Pages 的 Vue history 路由回退。`public/assets/404.html` 只用于缺失静态资源返回 404。
- 禁止在构建产物、仓库、日志或回复中写入服务器和 Webhook 密钥。

## 旧源站与回滚

- 旧源站 `154.201.86.146` 的文件保留用于回退，正式发布不再依赖该机器。
- 2026-12-11 已完成 Pages 切换。GitHub 旧 Webhook `719628939`（`https://jmm.submarinedrivers.top/_hooks/cheaptokens-sub`）已停用，`cheaptokens-sub-webhook.service` 已停止并禁用；同机 Nginx 和其他站点继续运行。
- 旧 Nginx 配置：`/etc/nginx/sites-available/jmm`；发布目录 `/var/www/cheaptokens-sub/releases`，当前软链 `/var/www/cheaptokens-sub/current`。
- `ops/` 保留为旧部署模板，不是 Pages 的生产部署入口；修改它们仍须执行上文的部署脚本和 Webhook 检查。
- 首选使用 Pages 的成功生产部署回滚；需要恢复旧源站时，先确认旧发布版本，再将 DNS 恢复为原先代理的 A 记录 `154.201.86.146`，必要时重新启用旧 Webhook。不要在未确认版本时切换 DNS。
- 旧只读 deploy key、源码 `/var/lib/cheaptokens-sub/repo`、受控程序 `/usr/local/lib/cheaptokens-sub/` 和密钥文件 `/etc/cheaptokens-sub/webhook.env` 暂不删除。
- 初次部署前文件位于 `/var/www/jmm`，备份位于 `/var/backups/cheaptokens-sub-*`。

不要因部署子账户站点而修改同机 `cheaptokens.vip`、`wk.anqingyou.cn` 的配置或文件，也不要重启后端、修改模型与价格。
