// CFData 优选地址统一替换（IPv4 + 域名兼容 / 30min 缓存 / 上次成功值兜底）
// 源码：github.com/men1ngiTis/substore-scripts/cfdata-replace.js
// 挂在 LA1 / YINNET / ORACLE / AWSSG / AWSTK 五个自建订阅上（与 promax.js 共用缓存键 cfdata_best_host_v2）。
// 覆盖全部 5 个自建订阅、zijian 合集（含 singbox-arm）、clash 合集、mihomo 与 promax / promax-router。
// 只替换 server，保留原节点端口（443 / 2053 / 8443）与 SNI / Host 头；直连节点不在名单内不动。

const CFDATA_IP_URL = "https://raw.githubusercontent.com/men1ngiTis/cfdata-results/main/results/ip.txt";
const CFDATA_CACHE_KEY = "cfdata_best_host_v2";
const CFDATA_CACHE_TTL = 30 * 60 * 1000;           // 30 分钟正常刷新周期
const CFDATA_STALE_TTL = 30 * 24 * 60 * 60 * 1000; // 30 天保留上次成功值用于失败兜底
const CFDATA_CDN_DOMAINS = new Set([
  "la.291855406.xyz", "cdn.291855406.xyz", // Dedirock
  "ycdn.291855406.xyz",                    // YINNET
  "jcdn.kirochan.bond",                    // Oracle 大阪（已从被阻断的 .cyou 迁至 .bond）
  "sgcdn.kirochan.bond", "tkcdn.kirochan.bond" // AWS 新加坡 / 东京
]);

function parseCfHost(line) {
  const m = String(line || "").trim().match(/^([^\s:#/]+)(?::\d+)?(?:#.*)?$/);
  if (!m) return "";
  const h = m[1];
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h)) {
    const parts = h.split(".").map(Number);
    return parts.every(n => n >= 0 && n <= 255) ? h : "";
  }
  if (/^(?=.{1,253}$)(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/.test(h)) return h;
  return "";
}

function readCfCache(cache) {
  try {
    const raw = cache && cache.get(CFDATA_CACHE_KEY);
    if (!raw) return null;
    const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (obj && typeof obj.host === "string" && obj.host) return obj;
  } catch (_) {}
  return null;
}

async function operator(proxies) {
  const $ = $substore;
  const cache = typeof scriptResourceCache !== "undefined" ? scriptResourceCache : null;
  const cached = readCfCache(cache);
  let bestHost = "";
  let source = "cache";

  if (cached && cached.fetchedAt && (Date.now() - cached.fetchedAt < CFDATA_CACHE_TTL)) {
    bestHost = cached.host;
  } else {
    try {
      const res = await $.http.get({ url: CFDATA_IP_URL, timeout: 6000 });
      const body = res && res.statusCode === 200 && res.body ? String(res.body).replace(/^\uFEFF/, "") : "";
      for (const line of body.split(/\r?\n/)) {
        const h = parseCfHost(line);
        if (h) { bestHost = h; break; }
      }
      if (bestHost) {
        source = "github";
        if (cache) cache.set(CFDATA_CACHE_KEY, JSON.stringify({ host: bestHost, fetchedAt: Date.now() }), CFDATA_STALE_TTL);
      }
    } catch (e) {
      $.info("CFData 拉取失败：" + e);
    }
    if (!bestHost && cached && cached.host) {
      bestHost = cached.host;
      source = "stale-cache";
    }
  }

  if (!bestHost) {
    $.info("CFData 无可用优选地址且无历史缓存，保持原 CDN 域名");
    return proxies;
  }

  let hit = 0;
  for (const p of proxies) {
    if (!p || !CFDATA_CDN_DOMAINS.has(p.server)) continue;
    const domain = p.server;
    p.server = bestHost;
    if (!p.servername && !p.sni) p.servername = domain;
    const ws = p["ws-opts"];
    if (ws) {
      ws.headers = ws.headers || {};
      if (!ws.headers.Host && !ws.headers.host) ws.headers.Host = domain;
    }
    const xh = p["xhttp-opts"];
    if (xh && !xh.host) xh.host = domain;
    hit++;
  }
  $.info("CFData 优选地址(" + source + ") = " + bestHost + "，已替换 " + hit + " 个节点");
  return proxies;
}
