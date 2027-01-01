# 更新日志

## 2027-01-01 · 脚本版本 2027-01-01.1
- 新增 Lain.sh 日本 Connect+（187.5.4.20，lain/lcdn.woshishabi.cv）自建机接入：订阅 `LAIN` 已在 Sub-Store 并加入 `clash`/`zijian` 组合；`promax.js` 的 `ownBySub` 循环加 `LAIN`，其节点（Reality/HY2/CDN/WS）并入「自建亚洲」；`日本东京-Lain-SS` 按其余 SS 同规则过滤出普通节点池；`cdnDomains` 加 `lcdn.woshishabi.cv` 走 CF 优选；订阅信息组补 `LAIN: 'Lain日本'` 与套餐流量 500 GiB。

## 2026-12-30 · 脚本版本 2026-12-30.2
- Antigravity 组加入小妈/CST 的 -Joysol 中转节点（机主要求，像 CST 的 -YINNET 那样）：`agExtraNames` 过滤后缀由仅 `-YINNET` 扩为 `-YINNET` 或 `-Joysol`，小妈/CST 上 9444/9443 两个经 Joysol 落地的中转入站随订阅进组。

## 2026-12-30 · 脚本版本 2026-12-30.1
- 新增 Joysol 圣何塞纯落地机（`204.202.11.173:53214`，SS-2022 `2022-blake3-aes-128-gcm`）接入：`landings` 新增静态落地「链式落地-Joysol」（`dialer-proxy: 全球手动`，密码经 `$arguments.ssJoysolPassword` 传入），自动加入「我的链式」组且不进普通节点池；置顶规则补上 `IP-CIDR,204.202.11.173/32,默认代理,no-resolve`。

## 2026-12-26 · 脚本版本 2026-12-26.3
- 新增小报告广告域名拦截（机主要求）：`rule-providers.xiaobaogao`（http/domain/text，https://bufanche.com/xiaobaogao/rules/clash.txt，interval 86400）+ `RULE-SET,xiaobaogao,REJECT` 置于 rules 最前。
- 2026-12-26.2：Antigravity 组加入 Panstar/CST 代 YINNET 节点（-YINNET 后缀）。

## 2026-12-26 · 脚本版本 2026-12-26.1
- 新增 CSTServer LACN2（38.189.51.53，cst.woshishabi.cv）自建机接入：订阅 `CST` 已在 Sub-Store 并加入 `clash`/`zijian` 组合（Antigravity 部署节点）；`promax.js` 的 `ownBySub` 循环加 `CST`，其节点并入「自建美国」与「自建美国-油管」；`美国LA-CST-SS` 按其余 SS 同规则过滤出普通节点池；`cdnDomains` 加 `ccdn.woshishabi.cv` 走 CF 优选；订阅信息组补 `CST: 'CST美国'` 与套餐流量 1024 GiB。

## 2026-12-24 · 脚本版本 2026-12-24.1
- Panstar（小妈）节点加回「自建美国-油管」克隆组（机主要求）：新增 `ytUsNames = YINNET + PANSTAR` 作为油管克隆版自建美国成员，含其自动/均衡-散列/均衡-轮询三个隐藏子组；Dedirock 仍排除在油管通道外，「Antigravity」组仍只含 YINNET 不变。基于远程 2026-12-23.1 最新版修改（先拉对齐再改）。

## 2026-12-23 · 脚本版本 2026-12-23.1
- 新增 Panstar（小妈云 LAX Premium DC2，38.189.55.91）自建机接入：订阅 `PANSTAR` 已在 Sub-Store 并加入 `clash`/`zijian` 组合；`promax.js` 的 `ownBySub` 循环加 `PANSTAR`，其节点（Reality/HY2/Reality-8444/HY2-8443/CDN）并入「自建美国」；`美国LA-Panstar-SS` 按其余五台 SS 同规则过滤出普通节点池；`cdnDomains` 加 `pcdn.291855406.xyz` 走 CF 优选；订阅信息组补 `PANSTAR: 'Panstar美国'` 与套餐流量 512 GiB。「自建美国-油管」克隆组保持只含 YINNET 不变。

## 2026-12-22 · 脚本版本 2026-12-22.2
- 甲骨文大阪节点域名与 SNI 由 `*.kirochan0804.cyou` 迁移至 `*.kirochan.bond`（2026-12-22 飞牛 OECT 实测江苏电信对 `*.kirochan0804.cyou` 实施 DNS 污染 `221.228.32.13` + TLS SNI TCP RST `errno=104` 双重阻断，直连与 CF 入口均复位，而 `.bond` 正常）：
  - `cfdata-replace.js`：`CFDATA_CDN_DOMAINS` 将 `jcdn.kirochan0804.cyou` 替换为 `jcdn.kirochan.bond`（并同步 Dedirock Sub-Store 内联副本）。
  - `promax.js`：`cdnDomains`、`链式落地-Oracle`、`myRules`、`yaml.hosts` 静态钉死全面切至 `jp.kirochan.bond` / `jcdn.kirochan.bond`（`voxl.kirochan0804.cyou` 保留不动）。

## 2026-12-22 · 脚本版本 2026-12-22.1
- 统一 CFData 优选地址替换链路，消除双层脚本缓存脑裂与 `zijian` / `singbox-arm` 漏替：
  - 新增 `cfdata-replace.js`（内联部署至 `LA1` / `YINNET` / `ORACLE` / `AWSSG` / `AWSTK` 五个自建订阅，避免额外远端脚本拉取单点故障）。
  - 统一使用 `scriptResourceCache` 键 `cfdata_best_host_v2`（JSON `{ host, fetchedAt }`，30 分钟刷新、30 天保留上次成功值用于失败兜底），修复原 `LA1` 脚本把 `gettime()` 过期时间当写入时间的 60 分钟实际周期问题。
  - `promax.js` `2b)` 段对齐同一缓存键与 `parseCfHost()`（同时兼容 IPv4 与优选域名），去掉写死旧回退 IP `172.64.148.238`，在 `produceArtifact(clash)` 后直接命中共享缓存并保留幂等兜底替换。

## 2026-12-19 · 脚本版本 2026-12-19.1
- 新增 Tailscale 与自定义 DERP 全链路直连放行（解决 Tailscale 走香港代理导致公网 IP 异常、DERP 延迟飙升至 2.5s+、Funnel 公网回源超时）：
  - `myRules`（置于 `DOMAIN-KEYWORD,stun,REJECT` 之后，保留浏览器 WebRTC 防泄露）新增：`PROCESS-NAME,tailscale.exe,DIRECT`、`PROCESS-NAME,tailscaled.exe,DIRECT`（`routerMode` 自动剔除）、`DOMAIN,derp.291855406.xyz,DIRECT`、`DOMAIN-SUFFIX,ts.net,DIRECT`、`DOMAIN-SUFFIX,tailscale.com,DIRECT`、`DOMAIN-SUFFIX,tailscale.io,DIRECT`、`AND,((DST-PORT,3478),(NETWORK,UDP)),DIRECT`、`AND,((DST-PORT,41641),(NETWORK,UDP)),DIRECT`。
  - `dns.fake-ip-filter` 追加 `+.lan`、`+.local`、`derp.291855406.xyz`、`+.ts.net`、`+.tailscale.com`、`+.tailscale.io`（已同步 RAX3000M 主路由）。

## 2026-12-18 · 脚本版本 2026-12-18.1
- 修复江苏电信阿里 DoH 污染 `jp.kirochan0804.cyou`（返回 `221.228.32.13` 导致甲骨文节点 503 及域名直连失败）：
  - 静态 `hosts` 写入 `jp.kirochan0804.cyou: 129.225.164.33` 并确保开启 `dns.use-hosts: true`。
  - 置顶规则 `myRules` 新增 `DOMAIN,jp.kirochan0804.cyou,甲骨文专线`，与 IP 规则对齐。
  - `dns.proxy-server-nameserver` 与 `dns.direct-nameserver` 将 `https://doh.pub/dns-query` 调至首位，`dns.alidns.com` 退居备选（已同步 RAX3000M 主路由）。

## 2026-12-16 · 脚本版本 2026-12-16.4
- NectarLink / iroh 中继直连放行（机主要求）：置顶规则新增 `DOMAIN,iroh.kirochan.bond,DIRECT`、`DOMAIN-SUFFIX,iroh.link,DIRECT`，并在 `dns.fake-ip-filter` 追加 `iroh.kirochan.bond` 与 `+.iroh.link`，避免亚太中继与自定义中继走 Fake-IP 代理绕路。基于远程 2026-12-16.3 最新版修改（先拉对齐再改）。

## 2026-12-16 · 脚本版本 2026-12-16.3
- Google Fonts 与静态图标资源改钉「香港策略」（纯机场非自建组，机主要求）：`DOMAIN-SUFFIX,fonts.gstatic.com,香港策略`、`DOMAIN-SUFFIX,fonts.googleapis.com,香港策略`、`DOMAIN,www.gstatic.com,香港策略`。谷歌服务总体继续留在自建美国（YINNET），解决 YINNET 访问 Google Fonts / gstatic 失败导致 Gemini 图标丢失的问题。基于远程 2026-12-16.2 最新版修改（先拉对齐再改）。

## 2026-12-16 · 脚本版本 2026-12-16.2
- voxl 域名改钉甲骨文 HY2 节点（机主要求）：`DOMAIN,voxl.kirochan0804.cyou,🇯🇵 日本大阪-Oracle-HY2`。域名解析到 tailnet 地址 100.64.16.53，只有甲骨文本身能连通，自建亚洲组选到其他节点会打不开。

## 2026-12-16 · 脚本版本 2026-12-16.1
- 置顶规则新增 voxl 域名分流（机主要求）：`DOMAIN,voxl.kirochan0804.cyou,自建亚洲`（原落兜底流量）。基于远程 2026-12-14.1 最新版修改（先拉对齐再改）。

## 2026-12-14 · 脚本版本 2026-12-14.1
- 日本家宽切 SS 直连（机主要求）：OCI 安全列表开放 18443/18444 后，自动池/钉死两节点由 VLESS+WS 80 明文中转改为 SS 直连（chacha20-ietf-poly1305，server IP 直连），广州端到端验证出口日本干净住宅段；SS 密码只存服务器端 fragment（jpHomePoolPassword/jpHomePinnedPassword），旧 jpHome*Uuid/Path 四键废弃，relay 服务保留不动。基于远程 2026-12-13.3 最新版修改（先拉对齐再改）。

## 2026-12-13 · 脚本版本 2026-12-13.3
- 策略组清理（机主要求）：带「策略」的地区组（香港/台湾/狮城/日本/韩国/欧盟等）删除「自建亚洲」「自建美国」成员；「美国策略」删除「自建亚洲」、保留首位「自建美国」。应用组/故障转移的自建组挂载不变，默认代理、日本家宽不动。基于远程 2026-12-13.2 最新版修改（先拉对齐再改）。

## 2026-12-13 · 脚本版本 2026-12-13.2
- 「日本家宽」组挂进「默认代理」成员末尾（机主要求）：默认代理里可直接选家宽组，不用翻到组列表最后。基于远程 2026-12-13.1 最新版修改（先拉对齐再改）。

## 2026-12-13 · 脚本版本 2026-12-13.1
- 新增「日本家宽」组（组列表最后，机主要求）：Oracle 大阪网关收割 VPN Gate 日本志愿者家宽池（只留 hosting/proxy 均为 false 的住宅段、30 分钟保鲜），VLESS+WS 80 中转接入自动池+钉死两节点，server IP 直连防 DNS 死循环；UUID/WS 路径只存服务器端 fragment（jpHome* 四键），缺失时整组不生成。家宽节点排除出全部 include-all 组，纯手动 select、不挂规则。基于远程 2026-12-12.2 最新版修改（先拉对齐再改）。

## 2026-12-12 · 脚本版本 2026-12-12.2
- 置顶规则新增 Google Fonts 分流（机主要求）：`DOMAIN-SUFFIX,fonts.gstatic.com,谷歌服务` 与 `DOMAIN-SUFFIX,fonts.googleapis.com,谷歌服务`。基于远程 2026-12-12.1 最新版修改（先拉对齐再改）。

## 2026-12-12 · 脚本版本 2026-12-12.1
- 置顶规则新增 Antigravity 专属锁死分流，确保只走「Antigravity」组（全组仅含 YINNET 节点，不再漏走人工智能/谷歌服务/兜底流量里的 Dedirock、AWS 或机场节点）：
  - 域名规则（FlClash 与 `routerMode` 主路由共用）：`DOMAIN-KEYWORD,antigravity,Antigravity`、`DOMAIN-KEYWORD,cloudcode,Antigravity`、`DOMAIN,aicode.googleapis.com,Antigravity`、`DOMAIN-SUFFIX,generativelanguage.googleapis.com,Antigravity`、`DOMAIN,gemini-api-docs-mcp.dev,Antigravity`。
  - 进程规则（FlClash 专用，`routerMode` 自动剔除）：`PROCESS-NAME,Antigravity.exe,Antigravity`、`PROCESS-NAME,language_server_windows_x64.exe,Antigravity`。
  - 附带保护：若极端情况 `Antigravity` 组不存在则自动回退 `美国策略`，防止配置校验失败。

## 2026-12-11 · 脚本版本 2026-12-11.4
- 甲骨文老机已退役：删除置顶规则里老 IP `129.225.171.78/32` 的甲骨文专线钉，只保留新机 129.225.164.33。基于远程 2026-12-11.3 最新版修改（先拉远程对齐再改）。

## 2026-12-11 · 脚本版本 2026-12-11.3
- 甲骨文迁移 Ubuntu 4C/24G 新机：置顶规则新增 `IP-CIDR,129.225.164.33/32,甲骨文专线,no-resolve`（新机 IP 同样钉日本专线，SSH/VNC 走日本出口）；老机 129.225.171.78 的钉暂保留至退役后删除。基于远程 2026-12-11.2 最新版修改（先拉远程对齐再改）。

## 2026-12-11 · 脚本版本 2026-12-11.2
- 新增 Cloudflare Tunnel（`cloudflared`）直连放行：
  - `dns.fake-ip-filter` 追加 `+.argotunnel.com`，避免 `region1/2.v2.argotunnel.com` 解析为 `198.18.x.x` Fake-IP 导致 7844 端口 TLS 握手 EOF。
  - 置顶规则 `myRules` 最前面新增 `DOMAIN-SUFFIX,argotunnel.com,DIRECT`、`IP-CIDR,198.41.192.0/24,DIRECT,no-resolve`、`IP-CIDR,198.41.200.0/24,DIRECT,no-resolve`，让 `cloudflared` 直连真实 Cloudflare Edge IP（已同步 RAX3000M 主路由；`promax` 与 `promax-router` 均生效，Armbian 旁路由未动）。

## 2026-12-11 · 脚本版本 2026-12-11.1
- 置顶规则新增防 WebRTC 泄露：`DOMAIN-KEYWORD,stun,REJECT`（机主要求）。只拦 STUN 域名、不封 UDP 3478 端口，避免误伤语音通话；对进内核的流量有效（手机 VPN、路由器 TUN，routerMode 同样保留、已同步对侧），桌面系统代理模式下浏览器 UDP 不进内核，仍需浏览器扩展补齐。基于反重力 2026-12-10.5 最新版修改（先拉远程对齐再改）。

## 2026-12-10 · 脚本版本 2026-12-10.5
- 新增可选场景参数 `routerMode` 与 `smartMode`（通过 `$arguments` 传入，默认关闭，原 `promax` 文件产出与 FlClash 行为完全不变）：
  - `routerMode: true`：面向 OpenWrt `nikki` 主路由场景，自动过滤 `PROCESS-NAME` 桌面进程规则、设置 `find-process-mode: off`、关闭 `tun.auto-route` / `auto-redirect` / `auto-detect-interface`，并继续与原 `promax` 共用同一份 `myRules` 与分流规则，实现规则修改自动同步。
  - `smartMode: true`：将全部 `url-test` 自动测速组转换为 Smart 策略组（`type: smart`、`uselightgbm: true`、`collectdata: false`），保留高倍率/链式落地/ℹ️ 过滤条件，适配 RAX3000M 的 Mihomo Smart 内核；`select` / `load-balance` / `fallback` 组保持不变。

## 2026-12-10 · 脚本版本 2026-12-10.4
- 新增「甲骨文专线」组（组列表最后）：甲骨文大阪机装了 Chromium + VNC，家里直连日本 TCP 丢包抖动大（实测东京 105–1151ms）、Tailscale 走洛杉矶 DERP 中继 280ms；该组 include-all 只收日本节点（机场日本节点 + 自建 AWS 东京），排除甲骨文自有节点、链式落地、ℹ️ 信息条目、Premium 与 ≥2x 倍率，纯手动 select 防 VNC 长连接被自动切换打断。置顶规则里甲骨文 IP 129.225.171.78/32 由钉「默认代理」改为钉「甲骨文专线」，SSH 与 VNC 都走日本出口，不用切默认代理组、不影响其他流量。

## 2026-12-10 · 脚本版本 2026-12-10.3
- 「订阅信息」组里自建五台的限额修正：面板订阅头 total 恒为 0，.2 显示「不限量」不准；改为按机器套餐月限额显示剩余（Dedirock 2048 / YINNET 1000 / 甲骨文 10240 / AWS 两台各 2048 GiB）。

## 2026-12-10 · 脚本版本 2026-12-10.2
- 机场节点加来源前缀：XT云 / 69云 / 星际穿越三家的节点名在国旗后插入 [XT云] / [69云] / [星际]（国旗不在开头的加在最前），一眼区分是哪个机场；自建节点不改。逐订阅取名单建对照，同名跨机场无法判定的不加。
- 新增「订阅信息」组（组列表最后）：按原始订阅链接（$arguments.subUrls，仅服务器端）逐个拉取——机场收原文里的信息节点（剩余流量 / 距离下次重置 / 套餐到期 / 官网），自建五台读响应头 subscription-userinfo 合成一条（已用 / 剩余或不限量 / 到期日，克隆该订阅节点当载体）。信息条目统一带 ℹ️ 前缀，全部 include-all 组补 exclude-filter 排除 ℹ️ 防误选；池里原有的官网类信息节点删除、统一由该组承载。

## 2026-12-10 · 脚本版本 2026-12-10.1
- 置顶规则新增 `DOMAIN-SUFFIX,today.ai,人工智能`：Muse App 的 API 域名 api.today.ai 此前被底板 China 规则集命中走直连（国内流量→直接连接），机主在 FlClash 请求页发现后要求改走人工智能组；整段后缀覆盖其子域名。

## 2026-12-09 · 脚本版本 2026-12-09.1
- 服务器 IP 钉默认代理补上甲骨文大阪 129.225.171.78/32（机主要求三台新机 SSH 只走代理、服务器侧屏蔽国内来源连 22 口）：五台服务器 IP 至此全部钉入（老 VPS、YINNET、AWS 新加坡/东京此前已有），FlClash 里连甲骨文的 SSH 流量改走默认代理出口，不再从国内 IP 直连。

## 2026-12-08 · 脚本版本 2026-12-08.3
- 「Error downloading UI」报错定案修复：生产产出核实底板的 external-ui / external-ui-name / external-ui-url 三个字段是非空的（zashboard 面板），.9 只删空值没删掉它们；FlClash 不用 mihomo 的 Web UI，生成运行时配置时把 external-ui-url 清空，内核便拿空地址下载 UI 报错。脚本改为三个字段无条件全删（external-controller / secret 不动）。
- 「Antigravity」组移到组列表最后（机主定：以后新加的组一律放最后，除非另有要求）；组内新增隐藏子组「Antigravity自动」（url-test，只含 YINNET 节点）并放在成员第一位作默认，其余成员顺序 HY2 / XHTTP / WS / Reality 不变。

## 2026-12-08 · 脚本版本 2026-12-08.2
- 「Antigravity」组成员排序调整：HY2 放第一作默认选中，其后 XHTTP / WS / Reality。Antigravity 跑在 PC 的 FlClash（mihomo 内核）上，mihomo 与 Xray 26.x 的 Reality（vision 流控）不互通，默认选中 Reality 会直接连不上；HY2 在 FlClash 可用且最快。

## 2026-12-08 · 脚本版本 2026-12-08.1
- 新增可见策略组「Antigravity」（机主要求）：只放 YINNET 的四个非 SS 节点（Reality / HY2 / XHTTP / WS），放在「默认代理」之后，方便把 Antigravity 出口固定在 YINNET 一台机器上、不走自动均衡（此前已建议固定出口以减少长连接中途终止）。不加分流规则，是否把 Antigravity 流量指到该组由客户端侧决定。

## 2026-12-06 · 脚本版本 2026-12-06.9
- 修 FlClash 报错「Error downloading UI: can't download file: Get "": unsupported protocol scheme ""」（机主截图）：底板 MihomoProMax.yaml 带空值的 external-ui-url，mihomo 启动时拿空地址去下载面板 UI 必然失败。脚本删除空值（空字符串/纯空白/null）的 external-ui-url，external-ui 若同样为空一并删除；external-controller / secret 不动。

## 2026-12-06 · 脚本版本 2026-12-06.8
- 所有 CDN 节点入口加 CF 优选 IP（机主要求）：Dedirock（la/cdn.291855406.xyz）、YINNET（ycdn.291855406.xyz）、甲骨文（jcdn.kirochan0804.cyou）、AWS 新加坡/东京（sgcdn/tkcdn.kirochan.bond）的 XHTTP/WS 节点，server 统一改为 CFST 优选 IP。优选 IP 由脚本每次运行时从 cfdata-results 的 results/ip.txt 拉取最新值（$substore.http.get，5 秒超时），拉不到时回退到 172.64.148.238，CFST 换 IP 后无需改脚本；产出带 x-cf-preferred-ip 标记当前生效 IP。只改入口地址，servername 与 ws/xhttp Host 头保留原 CDN 域名，回源仍按域名分离到各源站；不用 mihomo hosts 映射（会影响域名的一切解析），改 server 只作用于节点本身。直连节点（Reality/HY2/SS）不动，端口不变。

## 2026-12-06 · 脚本版本 2026-12-06.7
- 修高倍率过滤漏网（机主截图：香港自动仍选中 Premium 线）：生产核实香港自动/均衡组是 include-all 展开、无显式成员，漏网有三处——倍率写法不止【Nx】一种，IPLC 线写「✨ 2x / ✨ 5x」；Premium 02 只标【合理使用】不标倍率（与 Premium 01【10x】同线）；且 exclude-filter 只作用于 include-all 展开，proxies 显式数组成员管不到。倍率正则扩为【≥2x】|✨ ≥2x|Premium，所有 url-test / load-balance / fallback 组的 exclude-filter 追加新正则，并直接剔除其 proxies 显式数组里的高倍率成员（过滤后为空则保留原样防 mihomo 报错）；select 手动组不动，【1.2x】【0.8x】【1x】/✨ 1x 与自建节点不受影响。

## 2026-12-06 · 脚本版本 2026-12-06.6
- AWS 新加坡（aws-sg）与东京（aws-tokyo）两台 Lightsail 节点整合：订阅 AWSSG / AWSTK 加入 clash 与 zijian 组合；两台 SS 与其他 SS 一样只作链式落地、不进普通节点池，新增静态落地「链式落地-AWS新加坡」「链式落地-AWS东京」（dialer-proxy 全球手动）加入「我的链式」，组合密码经 $arguments 的 ssAwsSgPassword / ssAwsTkPassword 传入（只存服务器链接片段）。
- 自建分组按地区拆分（机主要求）：原「自建VPS」拆为「自建亚洲」（甲骨文大阪 + AWS 新加坡 + AWS 东京）与「自建美国」（Dedirock + YINNET），各带隐藏子组自动/均衡-散列/均衡-轮询；「美国策略」首位改为自建美国。
- 自建亚洲 + 自建美国加进每个策略组（机主要求，唯独美国策略不加）：非隐藏 select 型应用/地区策略组与故障转移的成员末尾追加两组，不改变各组默认选中；全球手动、我的链式、直接连接、自动组与隐藏克隆组不加。油管视频加的是克隆版自建亚洲-油管（全部亚洲节点）与自建美国-油管（只含 YINNET），克隆树全程无 Dedirock 出口，默认代理/故障转移/美国策略的克隆成员同步换成克隆版。
- 自定义规则置顶区新增 IP-CIDR,54.179.84.253/32 与 IP-CIDR,52.192.88.208/32（默认代理，no-resolve）：连接 AWS 两台服务器 IP 统一走默认代理，与老 VPS / YINNET 同等待遇，防自环。

## 2026-12-06 · 脚本版本 2026-12-06.5
- 修 dialer-proxy 环路（机主 FlClash 日志实证：dial 默认代理 github.com 报 no.291855406.xyz:53214 dialer-proxy loop，规则集 provider 拉取全 EOF）：脚本此前把「默认代理」加进「全球手动」成员，而链式落地的 dialer-proxy 正是全球手动——全球手动选默认代理、默认代理选我的链式→链式落地时成环。删除该注入逻辑，并过滤全球手动成员里的默认代理（底板自带也去掉）；链式落地前置请在全球手动里直接选具体节点/组。
- 高倍率节点不进自动选择（机主要求）：名字带【2x】【2.5x】【10x】等 ≥2 倍倍率的机场节点只留手动选。所有 url-test / load-balance / fallback 组（含模板地区自动/均衡组与油管克隆组）的 exclude-filter 追加倍率正则；select 手动组（香港策略等）不动，仍可手动选到。正则不误伤【1.2x】【0.8x】【1x】与自建节点名。
- 去掉底板自带的 ukwifi（机主要求，每次 provider 拉取 404 报错）：脚本删除 ukwifi rule-provider、同名分组，并移除 rules 里引用它的条目，防悬空引用；生产输出无 ukwifi 字样。

## 2026-12-06 · 脚本版本 2026-12-06.4
- 撤下 v2026-12-06.3 加入的秋风广告规则 awa_ads（机主决定）：生产验证时发现底板本身已带 AWAvenueAds 规则集，同一份秋风规则等于挂了两遍，故删掉脚本新增的 rule-provider 与 RULE-SET,awa_ads,REJECT，恢复 .2 的规则拼接行为；底板自带的 AWAvenueAds 保留，去广告效果不变。

## 2026-12-06 · 脚本版本 2026-12-06.3
- 加入秋风广告规则（AWAvenue-Ads-Rule，机主要求）：新增 rule-provider awa_ads（http 拉取官方 Clash 域名规则集，每日更新，合并进底板已有的 rule-providers、不动其余项），规则 RULE-SET,awa_ads,REJECT 放在自定义置顶规则之后、底板规则之前——钉死的 GitHub/Play/youtubei 等域名优先不被误杀，其余流量先过广告拦截再进底板分流。

## 2026-12-06 · 脚本版本 2026-12-06.2
- 甲骨文大阪机（Oracle 免费 ARM）节点整合：订阅 ORACLE 加入 clash 与 zijian 组合；日本大阪-Oracle-SS 与另两个 SS 一样只作链式落地、不进普通节点池，新增静态落地「链式落地-Oracle」（SS，dialer-proxy 全球手动）并加入「我的链式」组，其组合密码经 $arguments 的 ssOraclePassword 字段传入（只存服务器链接片段）。自建VPS 组名单来源加 ORACLE，甲骨文四个非 SS 节点（Reality/HY2/XHTTP/WS）自动进组；油管 -油管 自建克隆组放行甲骨文节点（出口可正常加载评论，不排除）。

## 2026-12-06 · 脚本版本 2026-12-06.1
- 应机主要求，自定义规则置顶区新增 IP-CIDR,216.36.125.61/32,默认代理,no-resolve：以后连接 YINNET 服务器 IP（SSH 等）统一走默认代理，与老 VPS 的 96.44.177.105 同等待遇。

## 2026-12-04 · 脚本版本 2026-12-04.6
- GitHub 钉代理：geosite 数据库把 GitHub 归在 microsoft 类别，底板的 GEOSITE,microsoft,DIRECT 让 github.githubassets.com、avatars.githubusercontent.com 等在国内直连（机主日志实证）。置顶规则新增 GEOSITE,github 与 DOMAIN-SUFFIX github.com / githubusercontent.com / githubassets.com，全部指向「默认代理」；microsoft 本身仍保持直连不变。

## 2026-12-04 · 脚本版本 2026-12-04.5
- 「油管视频」组全程去除 Dedirock 出口（机主实测：YouTube 评论接口对 Dedirock 机房 IP 不返回数据，走 YINNET、香港正常）。油管视频的成员全是组、Dedirock 经「美国策略→自建VPS」及各 include-all 美国子组混入，无法直接过滤，故脚本生成一套隐藏的「-油管」克隆组替换其成员：自建子组（自建自动/自建均衡-散列/自建均衡-轮询/自建VPS）只含 YINNET 节点；美国自动/美国均衡-散列/美国均衡-轮询/美国策略的克隆在 exclude-filter 上追加 Dedirock；默认代理/故障转移克隆把成员里的美国策略换成克隆版，且默认代理克隆去掉「我的链式」（落地含 Dedirock 出口）。「全球手动」不克隆（手选节点属明确动作）。油管以外 Dedirock 照常可用。

## 2026-12-04 · 脚本版本 2026-12-04.4
- 撤下 v2026-12-04.3 加入的 8 个 SKEET 链式落地（机主决定）。实测结论：入口 23.238.37.178 只接国内来源、从洛杉矶前置拨过去超时，链式形态走不通；且服务商后端的住宅出口当时全部拨号超时，直连同样出不了网。转换代码已从脚本移除（git 历史可找回）；SKEET 订阅仍登记在 Sub-Store 里未动，以后服务商恢复了可再加回。

## 2026-12-04 · 脚本版本 2026-12-04.3
- 新增 SKEET 订阅（skeet.cc.cd，kirochan0804 账号，住宅原生 IP）整批转链式落地：订阅在 Sub-Store 里单独登记为 SKEET（不进 clash 组合订阅），脚本用 produceArtifact 单独产出后逐个改名「链式落地-<地区>」（Hysteria2 版加 -HY2 后缀）并统一挂 dialer-proxy 全球手动，追加进「我的链式」组。首批 8 个：Frankfurt / London / New York / Toronto 各 VLESS + Hysteria2。拉取失败时 try/catch 静默跳过，不影响主配置；include-all 组的 链式落地 exclude-filter 照旧把它们挡在自动分组之外。订阅令牌只存在于 Sub-Store 服务器端，不进仓库。

## 2026-12-04 · 脚本版本 2026-12-04.2
- 应机主要求，自定义规则置顶区新增 DOMAIN-SUFFIX,googleapis.cn,默认代理：googleapis.cn 及其全部子域名统一走默认代理。

## 2026-12-04 · 脚本版本 2026-12-04.1
- 修复 Google Play「应用全堵在等待中、一个都下不了」：与 2026-11-30 的 YouTube 评论问题同源——底板 AI 规则集的 googleapis.com 宽泛条目把 Play 的下载接口 play.googleapis.com、voilatile-pa.googleapis.com 也抢去了「人工智能」组（FlClash 请求列表实测：连接挂在 0B/s、只走出 7–9KB 就不动）。自定义规则置顶区新增五条，整组 Play 域名钉回「默认代理」：play.googleapis.com、play-lh.googleusercontent.com（安装包本体）、gvt1.com 后缀（下载跳转）、voilatile-pa.googleapis.com、android.clients.google.com。

## 2026-11-30 · 脚本版本 2026-11-30.1
- 修复 YouTube「视频能播、评论刷不出来」：底板的 AI 规则集（666OS AI.mrs，内含 googleapis.com 宽泛条目）排在 YouTube 规则集之前，把 YouTube 的信息/评论接口 youtubei.googleapis.com 抢去了「人工智能」组，该组节点不通时评论区无限骨架屏（FlClash 请求列表实测确认）。自定义规则置顶区新增一条 DOMAIN,youtubei.googleapis.com,油管视频，把接口钉回与视频流同一组。

## 2026-11-29 · 脚本版本 2026-11-29.2
- 「自建VPS」组加入三个子组（排在节点名单前面）：自建自动（url-test 选最快）、自建均衡-散列（load-balance consistent-hashing）、自建均衡-轮询（load-balance round-robin），仿底板地区子组的做法，均为隐藏组，成员为自建节点名单。

## 2026-11-29 · 脚本版本 2026-11-29.1
- 「美国策略」组加入「自建VPS」组（排首位）：在美国策略里可以直接切到自建VPS 组当前选中的节点，不必先去组列表里翻自建组。

## 2026-11-28 · 脚本版本 2026-11-28.6
- 老 VPS 五个客户端在面板合并为一个统一订阅（同 YINNET 的做法）：自建VPS 名单来源由 LA1/LA4/LA5 改为只用 LA1（统一订阅）+ YINNET。
- DediRock 的 IP 解封，Reality 节点重新启用（8444 端口），美国LA-Dedirock-Reality 回归节点池与自建VPS 组。
- 链式落地-老VPS 改名为 链式落地-Dedirock。

## 2026-11-28 · 脚本版本 2026-11-28.5
- 配合面板节点统一改名（美国LA-服务商-协议）：SS 排除过滤改为新名字 美国LA-Dedirock-SS / 美国LA-YINNET-SS；自建VPS 组成员按订阅名动态匹配，无需改。

## 2026-11-28 · 脚本版本 2026-11-28.4
- 部署方式切换：脚本迁到 GitHub（men1ngiTis/substore-scripts），Sub-Store 改为链接模式拉取，产出与内嵌版逐字节一致、mihomo 测试通过。
- 注意：链接模式下操作符的 arguments 字段不生效，敏感值改由链接的 # 片段以 JSON 传入（只存服务器，仓库里没有）。

## 2026-11-28 · 脚本版本 2026-11-28.3
- 「全球手动」组里加入「默认代理」（排首位）：链式落地的前置可以直接选默认代理，用它当前选中的线路。为防组环（mihomo 会拒绝整份配置），同时把「默认代理」「故障转移」成员里的「全球手动」选项去掉——全球手动组本身还在，组列表里可直接打开。

## 2026-11-28 · 脚本版本 2026-11-28.2
- 分流规则改走默认代理：IP-CIDR（老 VPS 地址）、比特浏览器、MuMu 两个进程名原来指向 la-cf 专线，现全部改为默认代理。
- 删掉「la-cf专线」组，改为「自建VPS」组：放两台自建机的全部节点（la-cf、老 VPS 的 xhttp/hy2、YINNET 的 reality/hy2/xhttp/ws，共 7 个；两个 SS 只作链式落地，不重复进组）。
- 「默认代理」组排到组列表最开头。

## 2026-11-28 · 脚本版本 2026-11-28.1
- 初版：从 Sub-Store 内嵌脚本迁到 GitHub 链接模式，内容与原内嵌版一致。
- 组成：MihomoProMax 底板 + 组合订阅 clash 内嵌注入节点；三个链式落地（老VPS SS、YINNET SS、URnetwork #5）+ 直连；la-cf 专线组；5 条个人分流规则置顶。
- 安全改动：两个 SS 组合密码、UR 令牌域名从脚本中抽出，改存 Sub-Store 操作符的 $arguments（只在服务器上），脚本本体无任何敏感值。
