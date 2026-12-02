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

- 仓库：`Miaozeqiu/cheaptokens-sub`；仅 `main` 分支的 push 触发。
- 源站：`154.201.86.146`，Ubuntu + Nginx；外层经过 Cloudflare。
- Nginx 配置：`/etc/nginx/sites-available/jmm`，模板在 `ops/nginx-jmm.conf`。
- Webhook：`https://jmm.submarinedrivers.top/_hooks/cheaptokens-sub`。
- 接收服务：`cheaptokens-sub-webhook.service`，仅监听 `127.0.0.1:9099`。
- GitHub 通知必须通过 HMAC SHA-256 签名和仓库、分支校验；请求只负责持久化排队，单个 worker 串行部署。重复 delivery 不再构建。
- 部署用户 `ct-sub-deploy` 使用仅限本仓库的只读 deploy key，源码在 `/var/lib/cheaptokens-sub/repo`。
- Node 22 安装于 `/opt/cheaptokens-sub/node`，不依赖交互式 shell 或 root 的 npm。
- 每次部署拉取最新 `origin/main`，执行 `npm ci`、`npm run build`，成功后原子切换 `/var/www/cheaptokens-sub/current`。构建失败不切换线上版本。
- 发布目录 `/var/www/cheaptokens-sub/releases` 保留最近 5 个版本，`previous` 指向前一个版本。
- 线上版本可查看 `/deployment.json`，包含 revision、触发 SHA 和 UTC 部署时间。
- 密钥位于服务器 `/etc/cheaptokens-sub/webhook.env`，禁止写入仓库、AGENTS.md、日志或回复。
- `ops/` 是受控安装模板；仓库 push 不会自动替换 root 所有的 webhook 程序或 systemd/Nginx 配置。修改这些文件时，需经 SSH 安装到 `/usr/local/lib/cheaptokens-sub/` 及对应配置位置，并验证后重启服务。

## 排查、手动部署与回滚

```sh
ssh root@154.201.86.146
systemctl status cheaptokens-sub-webhook --no-pager
journalctl -u cheaptokens-sub-webhook -n 100 --no-pager
curl -fsS http://127.0.0.1:9099/health
sudo -u ct-sub-deploy /usr/local/lib/cheaptokens-sub/deploy.sh
cat /var/www/cheaptokens-sub/current/deployment.json
```

手动部署只应用远端 main，不会发布本机尚未提交的修改。GitHub webhook 的 Recent Deliveries 可查看通知状态；202 表示已排队，构建结果以服务器日志及线上 revision 为准。

回滚：确认 `previous` 指向要恢复的版本，然后以部署用户创建临时符号链接并用 `mv -Tf` 替换 `current`；无需重启 Nginx。修复 main 后重新推送，避免随后通知再次发布有问题的提交。
例如，确认版本后执行：

```sh
readlink -f /var/www/cheaptokens-sub/previous
sudo -u ct-sub-deploy sh -c 'cd /var/www/cheaptokens-sub && ln -s "$(readlink -f previous)" .rollback-next && mv -Tf .rollback-next current'
```

初次迁移前的原站点保留在 `/var/www/jmm`，原 Nginx 配置及备份存放在 `/var/backups/cheaptokens-sub-*`。

不要因部署子账户站点而修改同机 `cheaptokens.vip`、`wk.anqingyou.cn` 的配置或文件，也不要重启后端、修改模型与价格。
