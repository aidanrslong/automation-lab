// Automation Lab agent proxy (Cloudflare Worker).
// Each demo page runs its agent's tools in the browser; this Worker only relays
// each model turn to the Claude API. The model, system prompt and tool list for
// each agent come from agents/<app>.json on the Automation Lab site, never from
// the visitor, so the proxy can't be used as a general-purpose chatbot.
// New agents only need a new agents/<app>.json file: no change here.
// Setup: secret ANTHROPIC_API_KEY, KV binding RL (per-visitor daily cap).
// Spending is capped by the monthly limit set in the Anthropic Console.

const ALLOWED_ORIGINS = ["https://aidanrslong.github.io"];
const CONFIG_BASE = "https://aidanrslong.github.io/automation-lab/agents/";
const ALLOWED_MODELS = ["claude-sonnet-5-5", "claude-haiku-5-5"];
const MAX_TOKENS_CAP = 1500;
const DAILY_CALLS_PER_VISITOR = 40;   // one agent run is about 4-8 calls
const MAX_MESSAGES = 40;
const MAX_BODY_CHARS = 120000;

async function loadConfig(app) {
  if (!/^[a-z0-9-]{1,40}$/.test(app)) return null;
  const r = await fetch(CONFIG_BASE + app + ".json", { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) return null;
  const c = await r.json().catch(() => null);
  if (!c || !ALLOWED_MODELS.includes(c.model) || typeof c.system !== "string" || !Array.isArray(c.tools)) return null;
  return { model: c.model, max_tokens: Math.min(+c.max_tokens || 1000, MAX_TOKENS_CAP), system: c.system, tools: c.tools };
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const okOrigin = ALLOWED_ORIGINS.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": okOrigin ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
      "Vary": "Origin",
    };
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || !okOrigin) return json({ code: "forbidden" }, 403);

    const raw = await req.text();
    if (raw.length > MAX_BODY_CHARS) return json({ code: "too_long" }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ code: "bad_request" }, 400); }
    const messages = body.messages;
    const validRole = m => m && (m.role === "user" || m.role === "assistant") && (typeof m.content === "string" || Array.isArray(m.content));
    if (!Array.isArray(messages) || !messages.length || messages.length > MAX_MESSAGES || !messages.every(validRole) || messages[0].role !== "user")
      return json({ code: "bad_request" }, 400);

    const cfg = await loadConfig(typeof body.app === "string" ? body.app : "swb");
    if (!cfg) return json({ code: "unknown_app" }, 400);

    if (env.RL) {
      const ip = req.headers.get("CF-Connecting-IP") || "unknown";
      const key = "rl:" + new Date().toISOString().slice(0, 10) + ":" + ip;
      const n = +(await env.RL.get(key)) || 0;
      if (n >= DAILY_CALLS_PER_VISITOR) return json({ code: "daily_limit" }, 429);
      await env.RL.put(key, String(n + 1), { expirationTtl: 172800 });
    }

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: cfg.model, max_tokens: cfg.max_tokens,
        system: [{ type: "text", text: cfg.system, cache_control: { type: "ephemeral" } }],
        tools: cfg.tools, messages,
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = (j && j.error && j.error.message) || "";
      const code = /credit|billing|spend|limit/i.test(msg) && r.status !== 429 ? "budget" : r.status === 429 ? "rate_limited" : "upstream_error";
      return json({ code }, 502);
    }
    return json({ content: j.content, stop_reason: j.stop_reason });
  },
};
