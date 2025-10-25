export function allowCors(req, res) {
  const origin = req.headers.origin || "";
  const allow = (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  if (allow.length && origin && allow.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}
export function parseQuery(req) {
  const url = new URL(req.url, "http://local");
  const params = Object.fromEntries(url.searchParams.entries());
  return params;
}
export function ok(res, data, cacheSeconds=60) {
  if (cacheSeconds) res.setHeader("Cache-Control", `s-maxage=${cacheSeconds}, stale-while-revalidate=600`);
  res.status(200).json(data);
}
export function fail(res, code, message) {
  res.status(code).json({ error: message });
}
export function coerceNumber(v, def, min, max){
  let n = Number.parseFloat(v);
  if (Number.isNaN(n)) n = def;
  if (min != null) n = Math.max(min, n);
  if (max != null) n = Math.min(max, n);
  return n;
}
export function randomId() {
  return Math.random().toString(36).slice(2);
}
