// 우리말샘 API 중계 서버 (Cloudflare Worker)
// API 키는 Worker 비밀값(OPENDICT_KEY)으로만 보관되고, 브라우저에는 전달되지 않습니다.
//   설정: npx wrangler secret put OPENDICT_KEY
//   허용 출처: wrangler.toml 의 ALLOWED_ORIGIN

const API = "https://opendict.korean.go.kr/api/search";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map((s) => s.trim());
    const cors = {
      "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Vary": "Origin",
    };

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "GET") return json({ error: "method" }, 405, cors);
    if (!allowed.includes(origin)) return json({ error: "origin" }, 403, cors);

    const q = (new URL(request.url).searchParams.get("q") || "").trim();
    if (!q || q.length > 30) return json({ error: "query" }, 400, cors);

    // 정해진 매개변수만 우리말샘으로 보냅니다.
    const url = new URL(API);
    url.searchParams.set("key", env.OPENDICT_KEY);
    url.searchParams.set("q", q);
    url.searchParams.set("req_type", "json");
    url.searchParams.set("num", "10");

    const res = await fetch(url, { cf: { cacheTtlByStatus: { "200-299": 86400, "300-599": 0 }, cacheEverything: true } });
    if (!res.ok) return json({ error: "upstream", status: res.status }, 502, cors);

    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch {
      return json({ error: "upstream-format" }, 502, cors);
    }

    // 필요한 항목만 골라 돌려줍니다 (용례·멀티미디어 제외).
    const items = [].concat(data?.channel?.item || []).map((it) => ({
      word: it.word,
      senses: [].concat(it.sense || []).map((s) => ({
        pos: s.pos || "",
        definition: s.definition || "",
        link: s.link || "",
      })),
    }));
    return json({ items }, 200, { ...cors, "Cache-Control": "public, max-age=3600" });
  },
};

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}
