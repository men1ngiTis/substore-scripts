# substore-scripts

Sub-Store 用的脚本存档：

- `promax.js` — 文件「ProMax主配置」的脚本操作（链接模式拉取）。底板是 HenryChiao/MIHOMO_YAMLS 的 MihomoProMax.yaml，节点从组合订阅 clash 内嵌注入，另加链式落地、自建分组与个人分流规则。
- `cfdata-replace.js` — 五个自建订阅（`LA1` / `YINNET` / `ORACLE` / `AWSSG` / `AWSTK`）共用的 CFData 优选地址替换脚本存档（内联部署在 Sub-Store，与 `promax.js` 共用缓存键 `cfdata_best_host_v2`）。

敏感值（SS 组合密码、UR 令牌域名）不在脚本里，配置在 Sub-Store 操作符的 $arguments 中（ssOldPassword / ssYinnetPassword / urServer / urPort），只存在服务器上。
