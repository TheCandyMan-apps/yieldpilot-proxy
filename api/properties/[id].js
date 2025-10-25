import { allowCors, ok, fail } from '../../utils.js';

export default async function handler(req, res) {
  try {
    if (allowCors(req, res)) return;
    if (req.method !== "GET") return fail(res, 405, "Method Not Allowed");

    const parts = req.url.split("/");
    const idAndQuery = parts[parts.length-1];
    const id = idAndQuery.split("?")[0];
    if (!id) return fail(res, 400, "Missing id");

    const mode = process.env.DATA_MODE || "mock";

    if (mode === "apify") {
      // TODO: fetch real detail from your actor/dataset and map to the shape below
    }

    // Mock detail
    const price = 250000 + Math.floor(Math.random()*150000);
    const rent = 1200 + Math.floor(Math.random()*600);
    const gross = (rent*12/price)*100;
    const detail = {
      id, url: "https://example.com/listing/"+id, source: "Mock",
      address: "12 Demo Street", city: "Manchester", postcode: "M1 1AA",
      price, rentEstimate: rent, grossYieldPct: Number(gross.toFixed(1)), netYieldPct: Number((gross-1.1).toFixed(1)),
      aiScore: 8.9, images: ["/placeholder.png"],
      description: "Sample property detail for development.",
      bedrooms: 2, bathrooms: 1, floorAreaSqft: 780,
      charts: {
        roi5yr: Array.from({length:6}).map((_,y)=>({ year: y, roiPct: Number((5 + Math.random()*8).toFixed(1)) })),
        rentTrend: Array.from({length:12}).map((_,m)=>({ month: `2025-${String(m+1).padStart(2,'0')}`, rent: 1000 + Math.floor(Math.random()*500) }))
      },
      risk: { score: 0.32, factors: ["Vacancy risk low", "Stable rent growth", "Interest sensitivity moderate"] },
      comps: Array.from({length:4}).map((_,i)=> ({
        id: `comp-${i}`, address: `${20+i} Nearby Road`, price: 230000+ i*10000,
        rentEstimate: 1100+i*50, grossYieldPct: Number((5.8 + Math.random()).toFixed(1)),
        url: "https://example.com/comp/"+i, images: ["/placeholder.png"]
      }))
    };

    return ok(res, detail);
  } catch (e) {
    return fail(res, 500, e.message || "Server error");
  }
}
