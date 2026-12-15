# AsoBeast 简体中文版

基于 2.2.0 的独立分支。顶部按钮切换简体中文和英语，浏览器 Cookie 保存偏好。两个 Web 容器共用 API、账号和数据库。中文包涵盖概览、关键词和竞品分析、元数据、审核、评论、套餐、管理后台、日期、地区以及后端提示。未匹配的文案回退到原文。应用名称、商店内容、用户输入和程序接口标识符保留原文。第三方工具、文档和更新日志有各自的语言设置。

## 构建和部署

在仓库根目录操作。先按上游自托管说明准备 .env，设置 POSTGRES_PASSWORD、AUTH_SECRET 和 WEB_PUBLIC_URL（外部 HTTPS 地址），保留已有实例的密钥和数据卷。示例使用与 Web 容器同主机的 Nginx。以下命令只启动双语前端及依赖，不启动默认的英文 web 服务。

```sh
docker build -f apps/api/Dockerfile -t asobeast-api-local:zh-cn .
docker build -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_BILINGUAL=true --build-arg NEXT_PUBLIC_WEB_EDITION=en -t asobeast-web-local:en .
docker build -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_BILINGUAL=true --build-arg NEXT_PUBLIC_WEB_EDITION=zh-CN -t asobeast-web-local:zh-cn .
docker compose -f docker-compose.pull.yml -f compose.bilingual.yaml up -d web-zh web-en
```

在 Nginx 的 http 块中配置语言选择。

```nginx
map $cookie_asobeast_locale $aso_web_port {
    en 13004;
    default 13003;
}
```

在站点的 HTTPS server 块中配置静态资源与页面路由。仅缓存静态资源。中文静态文件带独立前缀，避免浏览器混用两套脚本。

```nginx
location ^~ /zh-assets/_next/static/ {
    proxy_pass http://127.0.0.1:13003/_next/static/;
}
location ^~ /_next/static/ {
    proxy_pass http://127.0.0.1:13004;
}
location / {
    add_header Vary Cookie always;
    proxy_pass http://127.0.0.1:$aso_web_port;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_buffering off;
    proxy_read_timeout 300s;
}
```

## 维护语言包

API 提示位于 apps/api/src/i18n/zh-CN.json。中文 Web 会发送 X-Asobeast-Locale 请求头，登录表单校验和接口错误按请求选择语言。带 Authorization 的请求保持原有行为。浏览器偏好不更改定时邮件的收件人设置。地区译名来自构建时生成的固定表，日期按当前用户时区展示。

已接入 next-intl 的内容位于 apps/web/messages/zh-CN。旧组件内嵌的文字由 apps/web/translations/zh-CN.json 匹配。保留 {0} 等变量，对应原始模板中的表达式。脚本只改写中文构建阶段的源码副本，未命中的文本保留原文。新增条目前应检查所有引用，避开业务枚举、程序判断值和导出字段。

安装项目依赖后，可用以下命令列出候选文案或用本机 Chrome 验证部署。不要在工作目录直接运行无参数的 localize.mjs，它会修改源码。

```sh
node apps/web/scripts/localize.mjs --extract
node apps/web/scripts/check-editions.mjs https://your-domain.example
```
