# substore-scripts

Sub-Store 用的脚本存档。目前只有一个：

- `promax.js` — 文件「ProMax主配置」的脚本操作（链接模式拉取）。底板是 HenryChiao/MIHOMO_YAMLS 的 MihomoProMax.yaml，节点从组合订阅 clash 内嵌注入，另加三个链式落地、la-cf 专线组和个人分流规则。

敏感值（SS 组合密码、UR 令牌域名）不在脚本里，配置在 Sub-Store 操作符的 $arguments 中（ssOldPassword / ssYinnetPassword / urServer / urPort），只存在服务器上。
