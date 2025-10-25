import { allowCors, parseQuery, ok, fail, coerceNumber, randomId } from './utils.js';

export default async function handler(req, res) {
  try {
    if (allowCors(req, res)) return; // handles OPTIONS
    if (req.method !== "GET") return fail(res, 405, "Method Not Allowed");

    const q = parseQuery(req);
    const text = (q.q || "").slice(0,128);
    const page = coerceNumber(q.page, 1, 1, 100000);
    const pageSize = coerceNumber(q.pageSize, 24, 1, 50);
    const market = (q.market || "UK").toUpperCase();

    const mode = process.env.DATA_MODE || "mock"; // "mock" | "apify"

    if (mode === "apify") {
      const token = process.env.APIFY_TOKEN;
      const actorUrl = process.env.APIFY_ACTOR_URL; // e.g. your wrapper endpoint
      if (!token || !actorUrl) return fail(res, 500, "APIFY_TOKEN or APIFY_ACTOR_URL missing");

      // Example call; adapt to your actor
      const startPayload = { input: { query: text, page, pageSize, market } };
      const runResp = await fetch(actorUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(startPayload),
      });
      if (!runResp.ok) return fail(res, 502, `Apify run failed: ${runResp.status}`);
      const run = await runResp.json();
      const raw = run.items || run.results || [];
      const items = Array.isArray(raw) ? raw : [];

      const mapped = items.map(x => ({
        id: x.id || x.listingId || randomId(),
        url: x.url || x.permalink,
        address: x.address || x.title || "Unknown",
        city: x.city,
        postcode: x.postcode,
        price: x.price,
        rentEstimate: x.rentEstimate,
        grossYieldPct: x.grossYieldPct ?? calcGross(x),
        netYieldPct: x.netYieldPct,
        aiScore: x.aiScore ?? score(x),
        lat: x.lat, lng: x.lng,
        images: x.images || [],
        summary: x.summary || x.description,
        source: "Apify"
      }));
      const total = Number.isFinite(run.total) ? run.total : mapped.length;
      return ok(res, { total, page, pageSize, results: mapped });
    }

    // Mock data
    const total = 2847;
    const base = (page-1)*pageSize;
    const results = Array.from({ length: pageSize }).map((_, i) => {
      const price = 225000 + Math.floor(Math.random()*120000);
      const rent = 1100 + Math.floor(Math.random()*700);
      const gross = (rent*12/price)*100;
      return {
        id: `${market}-${base+i+1}`,
        url: "https://example.com/listing/"+(base+i+1),
        address: `${Math.floor(Math.random()*100)} Example Street`,
        city: text || "Manchester",
        postcode: "M1 1AA",
        price,
        rentEstimate: rent,
        grossYieldPct: Number(gross.toFixed(1)),
        netYieldPct: Number((gross-1.2).toFixed(1)),
        aiScore: Number(Math.min(10, 6 + Math.random()*3).toFixed(1)),
        lat: 53.48 + Math.random()/100,
        lng: -2.24 + Math.random()/100,
        images: ["/placeholder.png"],
        summary: "Well-located BTL with strong tenant demand.",
        source: "Mock"
      };
    });
    return ok(res, { total, page, pageSize, results });
  } catch (e) {
    return fail(res, 500, e.message || "Server error");
  }
}
function calcGross(x){ return x.rent && x.price ? ((x.rent*12/x.price)*100) : undefined; }
function score(x){ return Math.max(0, Math.min(10, (x.grossYieldPct || 0)/2)); }
