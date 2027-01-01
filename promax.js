// ===== ProMax 底板 + 个人定制 =====
// 仓库：github.com/men1ngiTis/substore-scripts/promax.js（Sub-Store 文件 promax 以链接模式拉取本脚本）
// 底板：HenryChiao/MIHOMO_YAMLS 的 MihomoProMax.yaml（远程文件，自动跟更新）
// 节点来自组合订阅 clash（五台自建面板 + 两个机场）；每次拉取重新套用，底板更新不影响这里的改动
// 敏感值（五个 SS 的组合密码、UR 的令牌域名）不在本文件里：链接模式下 $arguments 由 Sub-Store 操作符链接的 # 片段（JSON）传入，只存在服务器上
const A = $arguments || {}
if (!A.ssOldPassword || !A.ssYinnetPassword || !A.ssOraclePassword || !A.ssAwsSgPassword || !A.ssAwsTkPassword || !A.urServer) {
  throw new Error('promax 脚本缺少 $arguments：需要 ssOldPassword / ssYinnetPassword / ssOraclePassword / ssAwsSgPassword / ssAwsTkPassword / urServer')
}
const yaml = ProxyUtils.yaml.safeLoad($content ?? $files[0])
yaml['x-promax-script-version'] = '2027-01-01.1'

// 1) 删底板自带监听器（含一个用公开默认密码的 SS 入站）
delete yaml.listeners

// 2) 节点改为从组合订阅内嵌注入，删掉底板的 proxy-providers 占位符
delete yaml['proxy-providers']
let nodes = await produceArtifact({
  type: 'collection',
  name: 'clash',
  platform: 'ClashMeta',
  produceType: 'internal'
})
// 五个 SS 只作链式落地，不进普通节点池（名字 = 五台面板的 SS 节点名，2026-11-28 统一命名）
nodes = nodes.filter(p => !/美国LA-Dedirock-SS|美国LA-YINNET-SS|日本大阪-Oracle-SS|新加坡-AWS-SS|日本东京-AWS-SS|美国LA-Panstar-SS|美国LA-CST-SS|美国SJ-Joysol-SS|日本东京-Lain-SS/.test(p.name))
// 2b) CDN 节点入口换 CF 优选地址（机主要求：亚洲/美国 CDN 节点都加优选）。
//     优选地址由 CFST 发布到 cfdata-results 的 results/ip.txt（格式 IP:8443 或域名:端口），
//     与 5 个自建订阅上的 cfdata-replace.js 共用同一缓存键 cfdata_best_host_v2（30 分钟刷新，
//     30 天保留上次成功值兜底，无写死旧 IP 回退），兼容 IPv4 与优选域名。
//     上面 produceArtifact(collection: clash) 已先跑过自建订阅的 cfdata-replace.js，正常情况
//     此处直接命中缓存且节点已替换完毕（!cdnDomains.has(p.server) 跳过）；保留循环作为兜底，
//     防止某条漏替。只改 server，端口与 SNI/Host 头一律保留原域名。
const cdnDomains = new Set([
  'la.291855406.xyz', 'cdn.291855406.xyz', // Dedirock
  'ycdn.291855406.xyz', // YINNET
  'jcdn.kirochan.bond', // 甲骨文大阪（已从被阻断的 .cyou 迁至 .bond）
  'sgcdn.kirochan.bond', 'tkcdn.kirochan.bond', // AWS 新加坡/东京
  'pcdn.291855406.xyz', // Panstar
  'ccdn.woshishabi.cv', // CST
  'lcdn.woshishabi.cv' // Lain 东京
])
const cfCacheKey = 'cfdata_best_host_v2'
const cfCacheTtl = 30 * 60 * 1000
const cfStaleTtl = 30 * 24 * 60 * 60 * 1000
const parseCfHost = line => {
  const m = String(line || '').trim().match(/^([^\s:#/]+)(?::\d+)?(?:#.*)?$/)
  if (!m) return ''
  const h = m[1]
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h)) {
    return h.split('.').map(Number).every(n => n >= 0 && n <= 255) ? h : ''
  }
  if (/^(?=.{1,253}$)(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/.test(h)) return h
  return ''
}
const cfCache = typeof scriptResourceCache !== 'undefined' ? scriptResourceCache : null
let cfCached = null
try {
  const raw = cfCache && cfCache.get(cfCacheKey)
  if (raw) {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (obj && typeof obj.host === 'string' && obj.host) cfCached = obj
  }
} catch (_) {}
let cfPreferredHost = ''
if (cfCached && cfCached.fetchedAt && (Date.now() - cfCached.fetchedAt < cfCacheTtl)) {
  cfPreferredHost = cfCached.host
} else {
  try {
    const { body, statusCode } = await $substore.http.get({
      url: 'https://raw.githubusercontent.com/men1ngiTis/cfdata-results/main/results/ip.txt',
      timeout: 6000
    })
    if (statusCode === 200 && body) {
      for (const line of String(body).replace(/^\uFEFF/, '').split(/\r?\n/)) {
        const h = parseCfHost(line)
        if (h) { cfPreferredHost = h; break }
      }
      if (cfPreferredHost && cfCache) {
        cfCache.set(cfCacheKey, JSON.stringify({ host: cfPreferredHost, fetchedAt: Date.now() }), cfStaleTtl)
      }
    }
  } catch (e) { /* 拉取失败走历史缓存或保持原域名，不影响主配置 */ }
  if (!cfPreferredHost && cfCached && cfCached.host) cfPreferredHost = cfCached.host
}
if (cfPreferredHost) {
  yaml['x-cf-preferred-ip'] = cfPreferredHost
  for (const p of nodes) {
    if (!cdnDomains.has(p.server)) continue
    const domain = p.server
    p.server = cfPreferredHost
    if (!p.servername && !p.sni) p.servername = domain
    const ws = p['ws-opts']
    if (ws) {
      ws.headers ??= {}
      if (!ws.headers.Host && !ws.headers.host) ws.headers.Host = domain
    }
    const xh = p['xhttp-opts']
    if (xh && !xh.host) xh.host = domain
  }
}
// 组合订阅会给节点名加国旗前缀，逐个订阅取到的名字没有——按去前缀的名字建对照表
const stripFlag = n => n.replace(/^[^\p{L}\p{N}]+/u, '')
const poolByBare = new Map(nodes.map(p => [stripFlag(p.name), p.name]))

// 2c) 机场节点加来源前缀（机主 2026-12-10 要求：节点名带上机场名，一眼知道是哪个机场的）。
//     逐个机场订阅取节点名建对照（与自建那套 ownBySub 同法），池里命中的节点在国旗之后
//     插入 [机场名]；国旗不在开头的名字（[商寬]🇭🇰 这类）直接加在最前面。
//     同名节点若同时出现在两个机场（无法判定来源）不加前缀。自建节点不改（名字里本就有服务商）。
const airportTags = { XTCLOUD: 'XT云', 69: '69云', XJCY: '星际' }
const bareToTag = new Map()
for (const [sub, tag] of Object.entries(airportTags)) {
  const subNodes = await produceArtifact({
    type: 'subscription',
    name: sub,
    platform: 'ClashMeta',
    produceType: 'internal'
  })
  for (const p of subNodes) {
    const bare = stripFlag(p.name)
    if (bareToTag.has(bare) && bareToTag.get(bare) !== tag) bareToTag.set(bare, null)
    else bareToTag.set(bare, tag)
  }
}
for (const p of nodes) {
  const bare = stripFlag(p.name)
  const tag = bareToTag.get(bare)
  if (!tag) continue
  const idx = p.name.indexOf(bare)
  if (idx < 0) continue
  const head = p.name.slice(0, idx)
  const tagged = '[' + tag + '] '
  p.name = /^[\p{Extended_Pictographic}\p{Regional_Indicator}\s]*$/u.test(head)
    ? head + tagged + p.name.slice(idx)
    : tagged + p.name
  poolByBare.set(bare, p.name)
}

// 3) 六个链式落地，前置统一走「全球手动」（在里面任选前置）
const landings = [
  { name: '链式落地-Dedirock', type: 'ss', server: 'no.291855406.xyz', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssOldPassword, udp: true, 'dialer-proxy': '全球手动' },
  { name: '链式落地-YINNET', type: 'ss', server: 'us.291855406.xyz', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssYinnetPassword, udp: true, 'dialer-proxy': '全球手动' },
  { name: '链式落地-Oracle', type: 'ss', server: 'jp.kirochan.bond', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssOraclePassword, udp: true, 'dialer-proxy': '全球手动' },
  { name: '链式落地-AWS新加坡', type: 'ss', server: 'sg.kirochan.bond', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssAwsSgPassword, udp: true, 'dialer-proxy': '全球手动' },
  { name: '链式落地-AWS东京', type: 'ss', server: 'tk.kirochan.bond', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssAwsTkPassword, udp: true, 'dialer-proxy': '全球手动' },
  ...(A.ssJoysolPassword ? [{ name: '链式落地-Joysol', type: 'ss', server: '204.202.11.173', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssJoysolPassword, udp: true, 'dialer-proxy': '全球手动' }] : []),
  { name: '链式落地-UR', type: 'http', server: A.urServer, port: A.urPort || 7149, tls: true, 'dialer-proxy': '全球手动' }
]
yaml.proxies = [...nodes, ...landings]

// 3b) 日本家宽节点（机主 2026-12-13 要求，2026-12-14 切 SS 直连）：Oracle 大阪网关收割
//     VPN Gate 日本志愿者家宽池（只留 hosting=false 且 proxy=false 的住宅段，每 30 分钟保鲜），
//     SS 直连 18443（自动池）/18444（钉死），OCI 安全列表已开放；旧 VLESS+WS 80 明文
//     中转已下线（relay 服务保留）。server 用 IP 直连防节点域名 DNS 死循环。
//     SS 密码在 $arguments fragment（jpHomePoolPassword/jpHomePinnedPassword），
//     缺失时整组不生成、不影响主配置。
//     流量经陌生人家宽：重要账号/支付不走这条线，只作手动选择组，不挂任何规则。
const jpHomeNodes = (A.jpHomePoolPassword && A.jpHomePinnedPassword) ? [
  { name: '日本家宽-自动池', type: 'ss', server: '129.225.164.33', port: 18443, cipher: 'chacha20-ietf-poly1305', password: A.jpHomePoolPassword, udp: true },
  { name: '日本家宽-钉死', type: 'ss', server: '129.225.164.33', port: 18444, cipher: 'chacha20-ietf-poly1305', password: A.jpHomePinnedPassword, udp: true }
] : []
yaml.proxies.push(...jpHomeNodes)

// 4) 策略组：我的链式（只放六个落地+直连）、自建亚洲 / 自建美国（五台自建机按地区拆分，2026-12-06 机主要求）
yaml['proxy-groups'] ??= []
const groups = yaml['proxy-groups']
// 自建节点名单：按订阅逐个取节点名，再与节点池求交集（SS 已被过滤掉，不会混进来）
const ownBySub = {}
for (const sub of ['LA1', 'YINNET', 'ORACLE', 'AWSSG', 'AWSTK', 'PANSTAR', 'CST', 'LAIN']) {
  const names = []
  const subNodes = await produceArtifact({
    type: 'subscription',
    name: sub,
    platform: 'ClashMeta',
    produceType: 'internal'
  })
  for (const p of subNodes) {
    const hit = poolByBare.get(stripFlag(p.name))
    if (hit && !names.includes(hit)) names.push(hit)
  }
  ownBySub[sub] = names
}
const dedup = arr => [...new Set(arr)]
const asiaNames = dedup([...ownBySub.ORACLE, ...ownBySub.AWSSG, ...ownBySub.AWSTK, ...ownBySub.LAIN])
const usNames = dedup([...ownBySub.LA1, ...ownBySub.YINNET, ...ownBySub.PANSTAR, ...ownBySub.CST])
const yinnetNames = ownBySub.YINNET
// Antigravity 组额外成员（2026-12-26 机主要求）：小妈/CST 上带 -YINNET 后缀的节点
// （经 YINNET 落地的那批）也加进 Antigravity 专线组
// 2026-12-30 机主要求：小妈/CST 上带 -Joysol 后缀的中转节点（经 Joysol 落地）同样加入
const agExtraNames = dedup([...ownBySub.PANSTAR, ...ownBySub.CST].filter(n => n.endsWith('-YINNET') || n.endsWith('-Joysol')))
// 油管克隆版自建美国成员：YINNET + Panstar（2026-12-24 机主要求把小妈节点加回油管组；
// Dedirock 仍排除在外，Antigravity 组仍只含 YINNET 不变）
const ytUsNames = dedup([...ownBySub.YINNET, ...ownBySub.PANSTAR, ...ownBySub.CST])
// 建一个自建组 + 三个隐藏子组（自动/均衡-散列/均衡-轮询，仿底板地区子组）
function addOwnGroup(name, names) {
  if (!names.length || groups.some(g => g.name === name)) return
  const subs = [
    { name: name + '均衡-轮询', type: 'load-balance', strategy: 'round-robin' },
    { name: name + '均衡-散列', type: 'load-balance', strategy: 'consistent-hashing' },
    { name: name + '自动', type: 'url-test' }
  ]
  for (const s of subs) {
    if (!groups.some(g => g.name === s.name)) {
      groups.unshift({ ...s, url: 'https://www.google.com/generate_204', interval: 200, lazy: true, hidden: true, proxies: names })
    }
  }
  groups.unshift({ name, type: 'select', proxies: [name + '自动', name + '均衡-散列', name + '均衡-轮询', ...names] })
}
addOwnGroup('自建美国', usNames)
addOwnGroup('自建亚洲', asiaNames)
if (!groups.some(g => g.name === '我的链式')) {
  groups.unshift({ name: '我的链式', type: 'select', proxies: [...landings.map(l => l.name), 'DIRECT'] })
}
// 落地节点不进任何 include-all 自动分组，防自环和误选
groups.forEach(g => {
  if (g['include-all']) g['exclude-filter'] = (g['exclude-filter'] ? g['exclude-filter'] + '|' : '') + '链式落地'
})
// 把「我的链式」挂到「默认代理」最前面
const main = groups.find(g => g.name === '默认代理')
if (main && Array.isArray(main.proxies) && !main.proxies.includes('我的链式')) main.proxies.unshift('我的链式')
// 「默认代理」组本身排到组列表最开头
const di = groups.findIndex(g => g.name === '默认代理')
if (di > 0) groups.unshift(groups.splice(di, 1)[0])
// 「全球手动」成员里不能有「默认代理」：链式落地的 dialer-proxy 是全球手动，
// 全球手动选默认代理、默认代理选我的链式→链式落地时成环（2026-12-06 机主 FlClash 日志实证
// dialer-proxy loop，规则集 provider 拉取全 EOF）。底板若自带也过滤掉。
const gm = groups.find(g => g.name === '全球手动')
if (gm && Array.isArray(gm.proxies)) gm.proxies = gm.proxies.filter(n => n !== '默认代理')
// 防环：底板里「默认代理」「故障转移」的成员都含「全球手动」，同样可能经我的链式成环——把这两处的「全球手动」选项去掉（组本身还在，列表里可直接打开）
for (const host of ['默认代理', '故障转移']) {
  const hg = groups.find(g => g.name === host)
  if (hg && Array.isArray(hg.proxies)) hg.proxies = hg.proxies.filter(n => n !== '全球手动')
}
// 「美国策略」里加上「自建美国」组（排首位；自建节点本身也会被美国策略的 filter 自动收进，这里是把整组作为一个可选项挂进去，方便一键切到自建组当前选中的节点）
const usg = groups.find(g => g.name === '美国策略')
if (usg && groups.some(g => g.name === '自建美国')) {
  if (!Array.isArray(usg.proxies)) usg.proxies = []
  if (!usg.proxies.includes('自建美国')) usg.proxies.unshift('自建美国')
}
// 自建亚洲 + 自建美国加进应用组（2026-12-06 机主要求；2026-12-13 机主改：带「策略」的地区组
// 一律不放自建组——香港/台湾/狮城/日本/韩国/欧盟策略等删除自建亚洲+自建美国，
// 美国策略只保留首位的自建美国、删除自建亚洲）。
// 范围：非隐藏的 select 型应用组 + 故障转移（fallback）；追加在成员末尾，不改变各组默认选中。
// 不加：全球手动（链式前置，防环）、我的链式、自建亚洲/自建美国自身、直接连接、油管视频（在 4b 加 -油管 克隆版，防 Dedirock 出口混入）、
//       全部「*策略」组、url-test/load-balance 自动组与隐藏克隆组。自建组内只有节点、不引用其他组，加进任何组都不会成环。
const ownGroupNames = ['自建亚洲', '自建美国'].filter(n => groups.some(g => g.name === n))
const skipOwnHosts = new Set(['全球手动', '我的链式', '自建亚洲', '自建美国', '美国策略', '油管视频', '直接连接'])
for (const g of groups) {
  if (g.name.endsWith('策略') && Array.isArray(g.proxies)) {
    // 策略组清理：美国策略保留自建美国，其余策略组两个自建组都删
    g.proxies = g.proxies.filter(n => n !== '自建亚洲' && (g.name === '美国策略' || n !== '自建美国'))
  }
  if (g.hidden || skipOwnHosts.has(g.name) || g.name.endsWith('-油管') || g.name.endsWith('策略')) continue
  if (g.type !== 'select' && g.name !== '故障转移') continue
  if (!Array.isArray(g.proxies)) g.proxies = []
  for (const n of ownGroupNames) {
    if (!g.proxies.includes(n)) g.proxies.push(n)
  }
}

// 4b) 油管专用通道：YouTube 的评论接口（youtubei）对 Dedirock 的机房出口不返回数据
//     （2026-12-04 用户实测：走 Dedirock 评论无限骨架屏，走 YINNET、香港都正常），
//     故给「油管视频」换上一套全程碰不到 Dedirock 的克隆组（全部隐藏，只在油管视频里作选项）：
//     自建亚洲-油管含全部亚洲节点（甲骨文/AWS 新加坡/AWS 东京），自建美国-油管含 YINNET + Panstar 节点（2026-12-24 起）；
//     美国 include-all 子组克隆时 exclude-filter 追加 Dedirock；「默认代理」克隆里去掉「我的链式」（落地里含 Dedirock 出口）；
//     各克隆成员里的自建亚洲/自建美国/美国策略/故障转移一律换成克隆版。
//     「全球手动」不克隆——在里面手选节点是明确动作，不在本次处理范围。
const ytSfx = '-油管'
const ytMap = n => ({
  '自建亚洲': '自建亚洲' + ytSfx,
  '自建美国': '自建美国' + ytSfx,
  '美国策略': '美国策略' + ytSfx,
  '故障转移': '故障转移' + ytSfx,
  '默认代理': '默认代理' + ytSfx
}[n] || n)
if (asiaNames.length || ytUsNames.length) {
  function addYtOwnGroup(name, names) {
    if (!names.length || groups.some(g => g.name === name + ytSfx)) return
    const subs = [
      { name: name + '均衡-轮询' + ytSfx, type: 'load-balance', strategy: 'round-robin' },
      { name: name + '均衡-散列' + ytSfx, type: 'load-balance', strategy: 'consistent-hashing' },
      { name: name + '自动' + ytSfx, type: 'url-test' }
    ]
    for (const s of subs) {
      if (!groups.some(g => g.name === s.name)) {
        groups.push({ ...s, url: 'https://www.google.com/generate_204', interval: 200, lazy: true, hidden: true, proxies: names })
      }
    }
    groups.push({ name: name + ytSfx, type: 'select', hidden: true, proxies: [name + '自动' + ytSfx, name + '均衡-散列' + ytSfx, name + '均衡-轮询' + ytSfx, ...names] })
  }
  addYtOwnGroup('自建亚洲', asiaNames)
  addYtOwnGroup('自建美国', ytUsNames)
  for (const src of ['美国自动', '美国均衡-散列', '美国均衡-轮询']) {
    const g = groups.find(x => x.name === src)
    if (g && !groups.some(x => x.name === src + ytSfx)) {
      const c = JSON.parse(JSON.stringify(g))
      c.name = src + ytSfx
      c['exclude-filter'] = (c['exclude-filter'] ? c['exclude-filter'] + '|' : '') + 'Dedirock'
      groups.push(c)
    }
  }
  const usSrc = groups.find(x => x.name === '美国策略')
  if (usSrc && !groups.some(x => x.name === '美国策略' + ytSfx)) {
    const c = JSON.parse(JSON.stringify(usSrc))
    c.name = '美国策略' + ytSfx
    c.hidden = true
    c.proxies = (c.proxies || []).map(n => ['美国自动', '美国均衡-散列', '美国均衡-轮询'].includes(n) ? n + ytSfx : ytMap(n))
    c['exclude-filter'] = (c['exclude-filter'] ? c['exclude-filter'] + '|' : '') + 'Dedirock'
    groups.push(c)
  }
  for (const src of ['故障转移', '默认代理']) {
    const g = groups.find(x => x.name === src)
    if (g && !groups.some(x => x.name === src + ytSfx)) {
      const c = JSON.parse(JSON.stringify(g))
      c.name = src + ytSfx
      c.hidden = true
      c.proxies = (c.proxies || [])
        .filter(n => !(src === '默认代理' && n === '我的链式'))
        .map(n => ytMap(n))
      groups.push(c)
    }
  }
  const ytGroup = groups.find(x => x.name === '油管视频')
  if (ytGroup && Array.isArray(ytGroup.proxies)) {
    ytGroup.proxies = ytGroup.proxies.map(n => ytMap(n))
    // 油管视频也加自建组，但只能加克隆版（原版自建美国含 Dedirock 出口）
    for (const n of ['自建亚洲' + ytSfx, '自建美国' + ytSfx]) {
      if (groups.some(x => x.name === n) && !ytGroup.proxies.includes(n)) ytGroup.proxies.push(n)
    }
  }
}

// 4c) 高倍率节点不进自动选择（机主要求）：≥2 倍倍率的机场节点只留给手动选。
//     倍率写法有三种（2026-12-06 生产节点池核实）：【2x】【2.5x】【10x】、✨ 2x / ✨ 5x（IPLC 线）、
//     以及 Premium 线（Premium 01【10x】同线、Premium 02 只标【合理使用】不标倍率，香港自动曾选中它）。
//     所有 url-test / load-balance / fallback 组（模板地区自动/均衡组、油管克隆组都在内）：
//     exclude-filter 追加倍率正则（管 include-all 展开），proxies 显式数组里的高倍率成员直接剔除
//     （exclude-filter 只作用于 include-all 展开，管不到显式成员）。select 手动组不动。
//     正则只匹配整数部分 ≥2 的倍率，【1.2x】【0.8x】【1x】/✨ 1x 不受影响，自建节点名也不会误伤。
const highRateRe = '【(?:[2-9]|[1-9][0-9]+)(?:\\.[0-9]+)?[xX]】|✨\\s*(?:[2-9]|[1-9][0-9]+)(?:\\.[0-9]+)?[xX]|Premium'
const highRateJsRe = new RegExp(highRateRe)
for (const g of groups) {
  if (['url-test', 'load-balance', 'fallback'].includes(g.type)) {
    if (!String(g['exclude-filter'] || '').includes(highRateRe)) {
      g['exclude-filter'] = (g['exclude-filter'] ? g['exclude-filter'] + '|' : '') + highRateRe
    }
    if (Array.isArray(g.proxies) && g.proxies.length) {
      const kept = g.proxies.filter(n => !highRateJsRe.test(String(n)))
      // 过滤后为空会让 mihomo 报错，宁可保留原样
      if (kept.length) g.proxies = kept
    }
  }
}

// 4d) Antigravity 专用组（2026-12-08 机主要求）：只放 YINNET 节点，方便把 Antigravity 的出口
//     固定在一台机器上（此前它与 Google 后端的长连接频繁中途终止，已建议固定出口）。
//     yinnetNames 来自 YINNET 订阅与节点池交集，SS 已在第 2 步过滤掉，故组内只有
//     Reality / HY2 / XHTTP / WS 四个节点。具体流向由第 5 步 myRules 置顶规则强制指过来，
//     确保 Antigravity 流量只走 YINNET，不漏走其他节点。
//     位置（机主 2026-12-08 定）：放在组列表最后——以后新加的组一律追加到最后，
//     除非机主另有要求，不要再往前面插。配套隐藏子组「Antigravity自动」（url-test，
//     机主要求加在组内第一位作默认）；其余成员顺序 HY2 / XHTTP / WS / Reality：
//     Antigravity 跑在 PC 的 FlClash（mihomo 内核）上，mihomo 与 Xray 26.x 的 Reality
//     （vision 流控）不互通，Reality 放最后避免手选时误触。
if (yinnetNames.length && !groups.some(g => g.name === 'Antigravity')) {
  const agOrder = ['-HY2', '-XHTTP', '-WS', '-Reality']
  const agNames = [...yinnetNames, ...agExtraNames].sort((a, b) => {
    const ia = agOrder.findIndex(s => a.endsWith(s)), ib = agOrder.findIndex(s => b.endsWith(s))
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
  if (!groups.some(g => g.name === 'Antigravity自动')) {
    groups.push({ name: 'Antigravity自动', type: 'url-test', url: 'https://www.google.com/generate_204', interval: 200, lazy: true, hidden: true, proxies: agNames })
  }
  groups.push({ name: 'Antigravity', type: 'select', proxies: ['Antigravity自动', ...agNames] })
}

// 4e) 「订阅信息」组（机主 2026-12-10 要求）：专门放各订阅的剩余用量 / 重置日 / 到期信息，
//     放在组列表最后（新组放最后的规矩）。数据不走组合产出——机场的信息节点被各订阅自己的
//     正则过滤挡掉了，故按原始订阅链接（存在 $arguments.subUrls，只在服务器上）逐个拉原文：
//     机场取原文里的信息节点（剩余流量 / 距离下次重置 / 套餐到期 / 官网这类，是真节点条目）；
//     自建面板订阅没有信息节点，改读响应头 subscription-userinfo（已用 / 总量 / 到期），
//     克隆该订阅在池里的第一个节点当载体合成一条。所有信息条目名字统一带 ℹ️ 前缀，
//     并给全部 include-all 组补 exclude-filter 排除 ℹ️，防它们混进地区组 / 全球手动被误选。
//     拉不到某个订阅就跳过它，不影响主配置。
const infoRe = /剩余|到期|重置|流量|套餐|距离|官网|过期|续费/
const subDisplay = { LA1: '美国Dedirock', YINNET: 'YINNET美国', ORACLE: 'ORACLE大阪', AWSSG: 'AWS新加坡', AWSTK: 'AWS东京', PANSTAR: 'Panstar美国', CST: 'CST美国', LAIN: 'Lain日本', XTCLOUD: 'XT云', 69: '69云', XJCY: '星际穿越' }
const subUrls = (A.subUrls && typeof A.subUrls === 'object') ? A.subUrls : {}
const fmtGB = b => {
  const g = b / 1073741824
  return (g >= 100 ? g.toFixed(0) : g >= 10 ? g.toFixed(1) : g.toFixed(2)) + ' GB'
}
const infoProxies = []
for (const [sub, url] of Object.entries(subUrls)) {
  const disp = subDisplay[sub] || sub
  try {
    const res = await $substore.http.get({
      url: String(url).split('#')[0],
      headers: { 'User-Agent': 'clash.meta' },
      timeout: 8000
    })
    if (!res || res.statusCode !== 200) continue
    if (airportTags[sub]) {
      // 机场：原文里的信息节点直接收进来（名字加 ℹ️ 与机场标签）
      const raw = ProxyUtils.yaml.safeLoad(String(res.body || ''))
      for (const p of (raw && raw.proxies) || []) {
        if (p && p.name && infoRe.test(p.name)) {
          infoProxies.push({ ...p, name: 'ℹ️ [' + airportTags[sub] + '] ' + p.name })
        }
      }
    } else {
      // 自建：读响应头流量信息，克隆池里该订阅的第一个节点当载体
      let ui = ''
      for (const k of Object.keys(res.headers || {})) {
        if (k.toLowerCase() === 'subscription-userinfo') ui = String(res.headers[k])
      }
      const get = key => {
        const m = ui.match(new RegExp(key + '=(\\d+)'))
        return m ? Number(m[1]) : 0
      }
      const used = get('upload') + get('download'), expire = get('expire')
      // 面板订阅头里的 total 恒为 0（客户端没设配额），但机器套餐本身有月流量限额，
      // 按套餐填（单位 GiB）：Dedirock 2048 / YINNET 1000 / 甲骨文 10240（10TB）/ AWS 两台各 2048
      const planGiB = { LA1: 2048, YINNET: 1000, ORACLE: 10240, AWSSG: 2048, AWSTK: 2048, PANSTAR: 512, CST: 1024, LAIN: 500 }
      const total = get('total') > 0 ? get('total') : (planGiB[sub] || 0) * 1073741824
      if (!ui) continue
      const carrierName = (typeof ownBySub !== 'undefined' && ownBySub[sub] && ownBySub[sub][0]) || null
      const carrier = carrierName ? yaml.proxies.find(p => p.name === carrierName) : null
      if (!carrier) continue
      let label = 'ℹ️ ' + disp + '｜已用 ' + fmtGB(used) + '｜' + (total > 0 ? '剩余 ' + fmtGB(Math.max(total - used, 0)) : '不限量')
      if (expire > 0) {
        const d = new Date((expire + 28800) * 1000)
        label += '｜到期 ' + d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0')
      }
      infoProxies.push({ ...JSON.parse(JSON.stringify(carrier)), name: label })
    }
  } catch (e) { /* 单个订阅拉取失败就跳过 */ }
}
if (infoProxies.length) {
  // 池里若有同类信息节点（如星际穿越的官网节点，它没被订阅过滤挡住），删掉，统一由信息组承载
  yaml.proxies = yaml.proxies.filter(p => p.name.startsWith('链式落地') || !infoRe.test(p.name))
  const seen = new Set(yaml.proxies.map(p => p.name))
  for (const p of infoProxies) {
    if (!seen.has(p.name)) { yaml.proxies.push(p); seen.add(p.name) }
  }
  for (const g of groups) {
    if (g['include-all'] && !String(g['exclude-filter'] || '').includes('ℹ️')) {
      g['exclude-filter'] = (g['exclude-filter'] ? g['exclude-filter'] + '|' : '') + 'ℹ️'
    }
  }
  if (!groups.some(g => g.name === '订阅信息')) {
    groups.push({ name: '订阅信息', type: 'select', proxies: infoProxies.map(p => p.name) })
  }
}

// 4f) 「甲骨文专线」组（机主 2026-12-10 要求）：甲骨文大阪机装了 Chromium + VNC，
//     家里直连日本 TCP 丢包抖动大（实测东京 105–1151ms）、Tailscale 走洛杉矶 DERP 中继 280ms，
//     故把连甲骨文 IP 的流量单独钉到日本节点（机场日本节点 / 自建 AWS 东京），不影响默认代理组的选择。
//     include-all + filter 只收日本节点；exclude 掉甲骨文自己的节点（出口绕回本机没意义）、
//     链式落地、ℹ️ 信息条目、Premium 与 ≥2x 倍率（VNC 流量大，别烧倍率）。
//     纯手动 select 不加自动子组：VNC 长连接中途被自动切换会断。按机主规矩新组放最后。
if (!groups.some(g => g.name === '甲骨文专线')) {
  groups.push({
    name: '甲骨文专线', type: 'select', 'include-all': true,
    filter: '🇯🇵|日本|东京|大阪|Tokyo|Osaka',
    'exclude-filter': '链式落地|ℹ️|Oracle|Premium|✨\\s*(?:[2-9]|[1-9][0-9]+)(?:\\.[0-9]+)?[xX]'
  })
}

// 4g) 「日本家宽」组（机主 2026-12-13 要求）：自动池（池内自动切换）+ 钉死（单节点不跳 IP，
//     注册/登录用）；纯手动 select、不挂规则。按机主规矩新组放最后。
//     家宽节点不进任何 include-all 自动分组，防误选与出口漂移。
if (jpHomeNodes.length) {
  for (const g of groups) {
    if (g['include-all'] && !String(g['exclude-filter'] || '').includes('日本家宽')) {
      g['exclude-filter'] = (g['exclude-filter'] ? g['exclude-filter'] + '|' : '') + '日本家宽'
    }
  }
  if (!groups.some(g => g.name === '日本家宽')) {
    groups.push({ name: '日本家宽', type: 'select', proxies: jpHomeNodes.map(p => p.name) })
  }
  // 「日本家宽」挂进「默认代理」成员末尾（机主 2026-12-13 要求：默认代理里能直接选家宽组）
  const mainG = groups.find(g => g.name === '默认代理')
  if (mainG && Array.isArray(mainG.proxies) && !mainG.proxies.includes('日本家宽')) mainG.proxies.push('日本家宽')
}

// 5) 自定义分流规则置顶（以前在 FlClash 里逐条加的那些走默认代理；
//    youtubei 例外：底板的 AI 规则集（666OS AI.mrs，含 googleapis.com 宽泛条目）排在 YouTube 规则集之前，
//    会把 YouTube 的信息/评论接口 youtubei.googleapis.com 抢去「人工智能」组，节点不通时评论区无限骨架屏，
//    故单独钉死到「油管视频」组，与视频流同路；
//    Play 商店同理：play.googleapis.com 等下载接口同样被 AI 规则集抢进「人工智能」组，
//    2026-12-04 实测连接挂在 0B/s、24 个应用全堵在“等待中”，故整组 Play 域名钉死到「默认代理」；
//    GitHub 同理：geosite 数据库把 GitHub 归在 microsoft 类别里，底板让 microsoft 整体直连，
//    GitHub 在国内跟着直连等于不可用（2026-12-04 日志实证），故用 GEOSITE,github + 三个域名后缀钉到「默认代理」）
const agTarget = (yaml['proxy-groups'] || []).some(g => g.name === 'Antigravity') ? 'Antigravity' : '美国策略'
const myRules = [
  // Antigravity 专属分流（2026-12-12 机主要求）：只走「Antigravity」组（全组均为 YINNET 节点），
  // 防止落入「人工智能」/「谷歌服务」/「兜底流量」而漏走 Dedirock、AWS 或机场节点。
  // routerMode 会自动剔除下方的 PROCESS-NAME，域名规则在 FlClash 与 RAX3000M 主路由均生效。
  `DOMAIN-KEYWORD,antigravity,${agTarget}`,
  `DOMAIN-KEYWORD,cloudcode,${agTarget}`,
  `DOMAIN,aicode.googleapis.com,${agTarget}`,
  `DOMAIN-SUFFIX,generativelanguage.googleapis.com,${agTarget}`,
  `DOMAIN,gemini-api-docs-mcp.dev,${agTarget}`,
  `PROCESS-NAME,Antigravity.exe,${agTarget}`,
  `PROCESS-NAME,language_server_windows_x64.exe,${agTarget}`,
  // Cloudflare Tunnel (cloudflared) 直连放行（2026-12-11 机主要求）：
  // 7844 端口需直连真实 Cloudflare Edge IP，避免经代理转发或域名落入 Fake-IP 导致 TLS 握手 EOF
  'DOMAIN-SUFFIX,argotunnel.com,DIRECT',
  'IP-CIDR,198.41.192.0/24,DIRECT,no-resolve',
  'IP-CIDR,198.41.200.0/24,DIRECT,no-resolve',
  'IP-CIDR,96.44.177.105/32,默认代理,no-resolve',
  'IP-CIDR,216.36.125.61/32,默认代理,no-resolve',
  'IP-CIDR,54.179.84.253/32,默认代理,no-resolve',
  'IP-CIDR,52.192.88.208/32,默认代理,no-resolve',
  'IP-CIDR,204.202.11.173/32,默认代理,no-resolve',
  // 甲骨文 IP 改钉「甲骨文专线」（日本节点）而非默认代理：SSH 与 VNC 都走日本出口，
  // 不用为了连甲骨文去切默认代理组、影响其他流量（2026-12-10 机主要求）。
  // 2026-12-11 迁移到 Ubuntu 4C/24G 新机 129.225.164.33 并钉专线；老机已退役，旧 IP 钉已删。
  'IP-CIDR,129.225.164.33/32,甲骨文专线,no-resolve',
  'DOMAIN,jp.kirochan.bond,甲骨文专线',
  'PROCESS-NAME,比特浏览器.exe,默认代理',
  'PROCESS-NAME,CefViewWing.exe,默认代理',
  'PROCESS-NAME,MuMuNxDevice.exe,默认代理',
  'DOMAIN-SUFFIX,infini.money,默认代理',
  'GEOSITE,github,默认代理',
  'DOMAIN-SUFFIX,github.com,默认代理',
  'DOMAIN-SUFFIX,githubusercontent.com,默认代理',
  'DOMAIN-SUFFIX,githubassets.com,默认代理',
  'DOMAIN,youtubei.googleapis.com,油管视频',
  'DOMAIN,play.googleapis.com,默认代理',
  'DOMAIN,play-lh.googleusercontent.com,默认代理',
  'DOMAIN-SUFFIX,gvt1.com,默认代理',
  'DOMAIN,voilatile-pa.googleapis.com,默认代理',
  'DOMAIN,android.clients.google.com,默认代理',
  'DOMAIN-SUFFIX,googleapis.cn,默认代理',
  // Muse App（ai.today.android.app）的 API 域名 api.today.ai 被底板 China 规则集判直连，
  // 机主 2026-12-10 要求改走人工智能组；整段 today.ai 后缀一并钉，覆盖它家其他子域名
  'DOMAIN-SUFFIX,today.ai,人工智能',
  // 防 WebRTC 泄露（机主 2026-12-11 要求）：STUN 域名一律拒绝，防浏览器/应用经 STUN 探出真实 IP。
  // 只拦域名不封 UDP 3478 端口，避免误伤语音通话；对进内核的流量有效（手机 VPN、路由器 TUN），
  // 桌面系统代理模式下浏览器 UDP 不进内核，仍需浏览器扩展补齐。routerMode 下同样保留（已同步对侧）。
  'DOMAIN-KEYWORD,stun,REJECT',
  // Tailscale 与自定义 DERP 直连放行（2026-12-19 排查定案）：
  // 此前 tailscale.com 走香港代理、UDP 3478 STUN 探测按纯 IP 落入兜底代理，导致 netcheck 出口变成代理 IP
  // 且 DERP 延迟飙升至 2.5s+、Funnel 公网回源超时。放行域名、FlClash 进程及纯 IP 的 UDP 3478/41641，
  // 置于 DOMAIN-KEYWORD,stun,REJECT 之后以保留浏览器 WebRTC 防泄露。
  'PROCESS-NAME,tailscale.exe,DIRECT',
  'PROCESS-NAME,tailscaled.exe,DIRECT',
  'DOMAIN,derp.291855406.xyz,DIRECT',
  'DOMAIN-SUFFIX,ts.net,DIRECT',
  'DOMAIN-SUFFIX,tailscale.com,DIRECT',
  'DOMAIN-SUFFIX,tailscale.io,DIRECT',
  'AND,((DST-PORT,3478),(NETWORK,UDP)),DIRECT',
  'AND,((DST-PORT,41641),(NETWORK,UDP)),DIRECT',
  // Google Fonts 与静态图标资源钉「香港策略」（纯机场节点、不含自建，机主 2026-12-16 要求）：
  // 谷歌服务总体保留在自建美国（YINNET），但 YINNET 出口访问 fonts.gstatic.com / fonts.googleapis.com /
  // www.gstatic.com 全部失败导致 Gemini 图标退化成残缺文字，故将这几个静态/字体域名单独分流到非自建组
  'DOMAIN-SUFFIX,fonts.gstatic.com,香港策略',
  'DOMAIN-SUFFIX,fonts.googleapis.com,香港策略',
  'DOMAIN,www.gstatic.com,香港策略',
  // voxl 浏览器远程桌面域名钉甲骨文 HY2 节点（机主 2026-12-16 要求；域名解析到 tailnet
  // 地址 100.64.16.53，只有甲骨文本身能连通，故不钉自建亚洲组、不钉甲骨文专线组）
  'DOMAIN,voxl.kirochan0804.cyou,🇯🇵 日本大阪-Oracle-HY2',
  // NectarLink / iroh 中继直连放行（机主 2026-12-16 要求）：
  // 避免自定义中继 iroh.kirochan.bond 与 n0 官方中继（如 aps1-1.relay.n0.iroh.link）走代理绕路，
  // 放行直连以确保中继落在亚洲并降低延迟
  'DOMAIN,iroh.kirochan.bond,DIRECT',
  'DOMAIN-SUFFIX,iroh.link,DIRECT'
]
yaml.rules = [...myRules.filter(r => !(yaml.rules || []).includes(r)), ...(yaml.rules || [])]

// 5b) DNS fake-ip-filter 追加直连域名，避免解析成 Fake-IP 导致握手/中继异常
if (yaml.dns && Array.isArray(yaml.dns['fake-ip-filter'])) {
  for (const domain of [
    '+.lan',
    '+.local',
    '+.argotunnel.com',
    'iroh.kirochan.bond',
    '+.iroh.link',
    'derp.291855406.xyz',
    '+.ts.net',
    '+.tailscale.com',
    '+.tailscale.io'
  ]) {
    if (!yaml.dns['fake-ip-filter'].includes(domain)) {
      yaml.dns['fake-ip-filter'].push(domain)
    }
  }
}

// 5c) 防江苏电信阿里 DoH 污染（2026-12-18 曾遇 .cyou DNS 污染，2026-12-22 已实锤 *.kirochan0804.cyou
//     遭江苏电信 DNS + TLS SNI TCP RST 双重阻断并迁至 jp/jcdn.kirochan.bond）：
//     1) 静态 hosts 钉死 jp.kirochan.bond -> 129.225.164.33，确保 Oracle-Reality / HY2 节点拨号更稳；
//     2) proxy-server-nameserver / direct-nameserver 优先使用 doh.pub，阿里 DoH 退居备选。
yaml.hosts = (yaml.hosts && typeof yaml.hosts === 'object' && !Array.isArray(yaml.hosts)) ? yaml.hosts : {}
yaml.hosts['jp.kirochan.bond'] = '129.225.164.33'
if (yaml.dns && typeof yaml.dns === 'object') {
  yaml.dns['use-hosts'] = true
  for (const key of ['proxy-server-nameserver', 'direct-nameserver']) {
    if (Array.isArray(yaml.dns[key]) && yaml.dns[key].includes('https://doh.pub/dns-query')) {
      yaml.dns[key] = [
        'https://doh.pub/dns-query',
        ...yaml.dns[key].filter(u => u !== 'https://doh.pub/dns-query')
      ]
    }
  }
}

// 6) 去掉底板自带的 ukwifi（机主要求：每次 provider 拉取 404 报错很烦）：
//    rule-provider、同名分组、以及 rules 里引用它的条目一并删除，防悬空引用导致 mihomo 报错
if (yaml['rule-providers']) {
  for (const k of Object.keys(yaml['rule-providers'])) {
    if (/^ukwifi$/i.test(k)) delete yaml['rule-providers'][k]
  }
}
yaml['proxy-groups'] = (yaml['proxy-groups'] || []).filter(g => !/^ukwifi$/i.test(g.name))
for (const g of yaml['proxy-groups']) {
  if (Array.isArray(g.proxies)) g.proxies = g.proxies.filter(n => !/^ukwifi$/i.test(n))
}
yaml.rules = (yaml.rules || []).filter(r => !/^RULE-SET,ukwifi(,|$)/i.test(r) && !/,ukwifi$/i.test(r))

// 6b) 小报告广告域名拦截（机主 2026-12-26 要求）：rule-provider xiaobaogao + RULE-SET 置于 rules 最前 REJECT
yaml['rule-providers'] = yaml['rule-providers'] || {}
yaml['rule-providers'].xiaobaogao = {
  type: 'http',
  behavior: 'domain',
  format: 'text',
  url: 'https://bufanche.com/xiaobaogao/rules/clash.txt',
  interval: 86400
}
yaml.rules = (yaml.rules || []).filter(r => !/^RULE-SET,xiaobaogao(,|$)/i.test(r))
yaml.rules.unshift('RULE-SET,xiaobaogao,REJECT')

// 7) 删掉底板全部 external-ui* 字段（2026-12-08 排查定案）：
//    报错 Error downloading UI: can't download file: Get "": unsupported protocol scheme ""
//    .9 版只删空值没用——生产产出核实底板这三个字段是非空的（external-ui: ui、
//    external-ui-name: zashboard、external-ui-url: zashboard 的 dist.zip），照样报错：
//    FlClash 有自己的界面、根本不用 mihomo 的 Web UI，它在生成运行时配置时把
//    external-ui-url 清空，内核启动便拿空地址下载 UI 必然失败（2026-11-17 旧交付文件
//    删掉 zashboard 行后该报错消失，是同一问题）。故三个字段无条件全删；
//    external-controller / secret 不动。
for (const k of ['external-ui-url', 'external-ui', 'external-ui-name']) {
  if (k in yaml) delete yaml[k]
}

// 8) 路由器 / Smart 模式适配（通过 $arguments.routerMode / $arguments.smartMode 控制，默认关闭，
//    原 promax 产出完全不变、不影响 FlClash）：
//    - routerMode：剔除桌面端 PROCESS-NAME 规则、关闭 find-process-mode、关闭 tun.auto-route/auto-redirect
//      以交由 OpenWrt nikki 透明代理管理；其余全局规则与 myRules 与 promax 同源自动同步。
//    - smartMode：将全部 url-test 自动测速组升级为 Smart 组（type: smart, uselightgbm: true, collectdata: false），
//      保留既有高倍率/链式落地/ℹ️ 过滤规则；select / load-balance / fallback 组不动。
const isRouter = Boolean(A.routerMode || A.router)
const isSmart = Boolean(A.smartMode || A.smart)
if (isRouter) {
  yaml['x-promax-profile'] = 'router'
  yaml['find-process-mode'] = 'off'
  if (yaml.tun && typeof yaml.tun === 'object') {
    yaml.tun['auto-route'] = false
    yaml.tun['auto-redirect'] = false
    yaml.tun['auto-detect-interface'] = false
  }
  yaml.rules = (yaml.rules || []).filter(r => !/^PROCESS-NAME,/i.test(String(r)))
}
if (isSmart) {
  yaml['x-promax-smart'] = true
  for (const g of (yaml['proxy-groups'] || [])) {
    if (g && g.type === 'url-test') {
      g.type = 'smart'
      g.uselightgbm = true
      g.collectdata = false
    }
  }
}

$content = ProxyUtils.yaml.dump(yaml)
