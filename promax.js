// ===== ProMax 底板 + 个人定制 =====
// 仓库：github.com/men1ngiTis/substore-scripts/promax.js（Sub-Store 文件 promax 以链接模式拉取本脚本）
// 底板：HenryChiao/MIHOMO_YAMLS 的 MihomoProMax.yaml（远程文件，自动跟更新）
// 节点来自组合订阅 clash（三台面板 + 两个机场）；每次拉取重新套用，底板更新不影响这里的改动
// 敏感值（三个 SS 的组合密码、UR 的令牌域名）不在本文件里：链接模式下 $arguments 由 Sub-Store 操作符链接的 # 片段（JSON）传入，只存在服务器上
const A = $arguments || {}
if (!A.ssOldPassword || !A.ssYinnetPassword || !A.ssOraclePassword || !A.urServer) {
  throw new Error('promax 脚本缺少 $arguments：需要 ssOldPassword / ssYinnetPassword / ssOraclePassword / urServer')
}
const yaml = ProxyUtils.yaml.safeLoad($content ?? $files[0])
yaml['x-promax-script-version'] = '2026-12-06.5'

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
// 三个 SS 只作链式落地，不进普通节点池（名字 = 三台面板的 SS 节点名，2026-11-28 统一命名）
nodes = nodes.filter(p => !/美国LA-Dedirock-SS|美国LA-YINNET-SS|日本大阪-Oracle-SS/.test(p.name))
// 组合订阅会给节点名加国旗前缀，逐个订阅取到的名字没有——按去前缀的名字建对照表
const stripFlag = n => n.replace(/^[^\p{L}\p{N}]+/u, '')
const poolByBare = new Map(nodes.map(p => [stripFlag(p.name), p.name]))

// 3) 四个链式落地，前置统一走「全球手动」（在里面任选前置）
const landings = [
  { name: '链式落地-Dedirock', type: 'ss', server: 'no.291855406.xyz', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssOldPassword, udp: true, 'dialer-proxy': '全球手动' },
  { name: '链式落地-YINNET', type: 'ss', server: 'us.291855406.xyz', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssYinnetPassword, udp: true, 'dialer-proxy': '全球手动' },
  { name: '链式落地-Oracle', type: 'ss', server: 'jp.kirochan0804.cyou', port: 53214, cipher: '2022-blake3-aes-128-gcm', password: A.ssOraclePassword, udp: true, 'dialer-proxy': '全球手动' },
  { name: '链式落地-UR', type: 'http', server: A.urServer, port: A.urPort || 7149, tls: true, 'dialer-proxy': '全球手动' }
]
yaml.proxies = [...nodes, ...landings]

// 4) 策略组：我的链式（只放四个落地+直连）、自建VPS（三台自建机的节点）
yaml['proxy-groups'] ??= []
const groups = yaml['proxy-groups']
// 自建节点名单：按订阅逐个取节点名，再与节点池求交集（SS 已被过滤掉，不会混进来）
const ownNames = []
for (const sub of ['LA1', 'YINNET', 'ORACLE']) {
  const subNodes = await produceArtifact({
    type: 'subscription',
    name: sub,
    platform: 'ClashMeta',
    produceType: 'internal'
  })
  for (const p of subNodes) {
    const hit = poolByBare.get(stripFlag(p.name))
    if (hit && !ownNames.includes(hit)) ownNames.push(hit)
  }
}
if (ownNames.length && !groups.some(g => g.name === '自建VPS')) {
  // 自建版的自动/均衡子组（仿底板的地区子组：隐藏组，成员就是自建节点名单）
  const ownSubs = [
    { name: '自建均衡-轮询', type: 'load-balance', strategy: 'round-robin' },
    { name: '自建均衡-散列', type: 'load-balance', strategy: 'consistent-hashing' },
    { name: '自建自动', type: 'url-test' }
  ]
  for (const s of ownSubs) {
    if (!groups.some(g => g.name === s.name)) {
      groups.unshift({ ...s, url: 'https://www.google.com/generate_204', interval: 200, lazy: true, hidden: true, proxies: ownNames })
    }
  }
  groups.unshift({ name: '自建VPS', type: 'select', proxies: ['自建自动', '自建均衡-散列', '自建均衡-轮询', ...ownNames] })
}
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
// 「美国策略」里加上「自建VPS」组（排首位；自建节点本身也会被美国策略的 filter 自动收进，这里是把整组作为一个可选项挂进去，方便一键切到自建组当前选中的节点）
const usg = groups.find(g => g.name === '美国策略')
if (usg && groups.some(g => g.name === '自建VPS')) {
  if (!Array.isArray(usg.proxies)) usg.proxies = []
  if (!usg.proxies.includes('自建VPS')) usg.proxies.unshift('自建VPS')
}

// 4b) 油管专用通道：YouTube 的评论接口（youtubei）对 Dedirock 的机房出口不返回数据
//     （2026-12-04 用户实测：走 Dedirock 评论无限骨架屏，走 YINNET、香港都正常），
//     故给「油管视频」换上一套全程碰不到 Dedirock 的克隆组（全部隐藏，只在油管视频里作选项）：
//     自建子组只含 YINNET 与甲骨文节点；美国的 include-all 子组克隆时 exclude-filter 追加 Dedirock；
//     「默认代理」克隆里去掉「我的链式」（落地里含 Dedirock 出口）。
//     「全球手动」不克隆——在里面手选节点是明确动作，不在本次处理范围。
const ytSfx = '-油管'
const yinnetNames = ownNames.filter(n => n.includes('YINNET') || n.includes('Oracle'))
if (yinnetNames.length) {
  const ytOwnSubs = [
    { name: '自建均衡-轮询' + ytSfx, type: 'load-balance', strategy: 'round-robin' },
    { name: '自建均衡-散列' + ytSfx, type: 'load-balance', strategy: 'consistent-hashing' },
    { name: '自建自动' + ytSfx, type: 'url-test' }
  ]
  for (const s of ytOwnSubs) {
    if (!groups.some(g => g.name === s.name)) {
      groups.push({ ...s, url: 'https://www.google.com/generate_204', interval: 200, lazy: true, hidden: true, proxies: yinnetNames })
    }
  }
  if (!groups.some(g => g.name === '自建VPS' + ytSfx)) {
    groups.push({ name: '自建VPS' + ytSfx, type: 'select', hidden: true, proxies: ['自建自动' + ytSfx, '自建均衡-散列' + ytSfx, '自建均衡-轮询' + ytSfx, ...yinnetNames] })
  }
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
    c.proxies = (c.proxies || []).map(n => n === '自建VPS' ? '自建VPS' + ytSfx : (['美国自动', '美国均衡-散列', '美国均衡-轮询'].includes(n) ? n + ytSfx : n))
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
        .map(n => n === '美国策略' ? '美国策略' + ytSfx : (n === '故障转移' ? '故障转移' + ytSfx : n))
      groups.push(c)
    }
  }
  const ytGroup = groups.find(x => x.name === '油管视频')
  if (ytGroup && Array.isArray(ytGroup.proxies)) {
    ytGroup.proxies = ytGroup.proxies.map(n =>
      n === '默认代理' ? '默认代理' + ytSfx :
      n === '故障转移' ? '故障转移' + ytSfx :
      n === '美国策略' ? '美国策略' + ytSfx : n)
  }
}

// 4c) 高倍率节点不进自动选择（机主要求）：名字带【2x】【2.5x】【10x】等 ≥2 倍倍率的机场节点，
//     只留给手动选；所有 url-test / load-balance / fallback 组（模板地区自动/均衡组、油管克隆组都在内）
//     的 exclude-filter 追加倍率正则。select 手动组不动。正则只匹配整数部分 ≥2 的倍率，
//     【1.2x】【0.8x】【1x】不受影响，自建节点名无此格式也不会误伤。
const highRateRe = '【(?:[2-9]|[1-9][0-9]+)(?:\\.[0-9]+)?[xX]】'
for (const g of groups) {
  if (['url-test', 'load-balance', 'fallback'].includes(g.type)) {
    if (!String(g['exclude-filter'] || '').includes(highRateRe)) {
      g['exclude-filter'] = (g['exclude-filter'] ? g['exclude-filter'] + '|' : '') + highRateRe
    }
  }
}

// 5) 自定义分流规则置顶（以前在 FlClash 里逐条加的那些走默认代理；
//    youtubei 例外：底板的 AI 规则集（666OS AI.mrs，含 googleapis.com 宽泛条目）排在 YouTube 规则集之前，
//    会把 YouTube 的信息/评论接口 youtubei.googleapis.com 抢去「人工智能」组，节点不通时评论区无限骨架屏，
//    故单独钉死到「油管视频」组，与视频流同路；
//    Play 商店同理：play.googleapis.com 等下载接口同样被 AI 规则集抢进「人工智能」组，
//    2026-12-04 实测连接挂在 0B/s、24 个应用全堵在“等待中”，故整组 Play 域名钉死到「默认代理」；
//    GitHub 同理：geosite 数据库把 GitHub 归在 microsoft 类别里，底板让 microsoft 整体直连，
//    GitHub 在国内跟着直连等于不可用（2026-12-04 日志实证），故用 GEOSITE,github + 三个域名后缀钉到「默认代理」）
const myRules = [
  'IP-CIDR,96.44.177.105/32,默认代理,no-resolve',
  'IP-CIDR,216.36.125.61/32,默认代理,no-resolve',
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
  'DOMAIN-SUFFIX,googleapis.cn,默认代理'
]
yaml.rules = [...myRules.filter(r => !(yaml.rules || []).includes(r)), ...(yaml.rules || [])]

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

$content = ProxyUtils.yaml.dump(yaml)
