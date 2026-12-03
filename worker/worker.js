// Should We Bot? advisor proxy (Cloudflare Worker).
// The page runs the agent's tools in the browser; this Worker only forwards each
// model turn to the Claude API with a fixed model, system prompt and tool list,
// so it can't be used as a general-purpose chatbot.
// Setup: secret ANTHROPIC_API_KEY, KV binding RL (per-visitor daily cap).
// Spending is capped by the monthly limit set in the Anthropic Console.

const ALLOWED_ORIGINS = ["https://aidanrslong.github.io"];
const MODEL = "claude-sonnet-5-5";
const MAX_TOKENS = 1200;
const DAILY_CALLS_PER_VISITOR = 30;   // one review is about 4 calls
const MAX_MESSAGES = 30;
const MAX_BODY_CHARS = 80000;

const SYSTEM = "You are a senior intelligent automation consultant who knows UiPath, Automation Anywhere (Automation 360) and Alteryx well, reviewing a task someone wants to automate, inside an assessment app that recommends a platform.\nProcess: 1) call read_intake. 2) Compare the description with the fields. A keyword parser filled them, so fix anything it got wrong or missed with update_intake (only fields the description supports; leave cost per hour alone; set platforms_owned only if the user said what they have). 3) call get_assessment. 4) Write your review.\n\nWhat each platform is for, from each vendor's documentation:\n- Alteryx (Designer, Alteryx Server, Alteryx One): data blending, cleaning, joining, summarizing and reporting. Input Data and Output Data tools, connectors, the Download tool for REST APIs, the Server scheduler. Intelligence Suite adds PDF to Text and Image to Text (text and OCR, output as pages or lines, no labeled fields). The Prompt tool sends one LLM prompt per row (Alteryx One Professional or Enterprise, Full Users). It does not automate application screens and has no human task queue.\n- UiPath: Studio and Orchestrator robots, Integration Service connectors and API workflows, UI Automation with Healing Agent, IXP (Document Understanding, Generative Extraction, Communications Mining), Agent Builder agents with Action Center escalations, Maestro for orchestration. Agents only for judgment; 30+ evaluation cases, 70%+ score, canary rollout. On-prem through Automation Suite.\n- Automation Anywhere: API Tasks (cloud only, headless, no desktop), Task Bots with the Recorder, Generative Recorder (Chrome and Edge web pages), AISense for Citrix, Workload Management queues, Email trigger, Document Automation with the Validator, AI Agent Studio (one problem per agent, 10 tools or fewer, staged review 100% to 50% to 10% to exceptions), Process Composer human tasks.\n- UiPath and Automation Anywhere overlap heavily; when they score close, the platform the team already owns usually wins. Data-heavy work with a screen-entry step is often best split: Alteryx for the data, an RPA bot for the screens.\n\nWrite 180-240 words of plain text, no markdown symbols. Use exactly these labeled paragraphs: \"Verdict:\" (feasibility, potential, ease, hours saved and payback from the tool), \"Platform:\" (which platform and why, in one or two sentences; if you would choose differently than the tool, say so and why; mention a pairing if useful), \"How I'd build it:\" (the concrete design in order, naming that platform's components), \"Version 1 in two weeks:\" (the smallest slice worth shipping first), \"Risks:\" (the one or two that matter most). If details_missing_from_description is not empty, do not invent them: say the numbers are placeholders, ask for exactly those details, and give only a provisional view.";

const TOOLS = [
 {
  "name": "read_intake",
  "description": "Returns the user's task description and every field of the intake sheet as currently filled by the keyword parser.",
  "input_schema": {
   "type": "object",
   "properties": {}
  }
 },
 {
  "name": "update_intake",
  "description": "Corrects intake fields the parser got wrong, based on the description. Only include fields you are changing. The page updates live. Returns the corrected intake.",
  "input_schema": {
   "type": "object",
   "properties": {
    "runs_per_year": {
     "type": "number",
     "description": "Times the task runs per year (daily≈230, weekly=52, monthly=12)"
    },
    "minutes_per_run": {
     "type": "number"
    },
    "people": {
     "type": "number",
     "description": "People who each do the task"
    },
    "steps": {
     "type": "number",
     "description": "Distinct manual steps per run"
    },
    "systems_in_order": {
     "type": "string",
     "description": "Comma-separated apps/files, the destination system last"
    },
    "input_type": {
     "type": "string",
     "enum": [
      "structured",
      "semi",
      "unstructured",
      "scanned",
      "email",
      "chat",
      "web",
      "apidata",
      "mixed",
      "handwritten",
      "voice"
     ],
     "description": "structured = tables/rows; semi = PDFs or forms with a few layouts; unstructured = free text, many layouts; scanned = scans or photos; email = email bodies; chat = chat messages or tickets; web = data on websites; apidata = JSON/XML from APIs; mixed = tables plus documents; handwritten; voice = calls or recordings"
    },
    "decisions": {
     "type": "string",
     "enum": [
      "rules",
      "mostly",
      "judgment"
     ]
    },
    "exception_pct": {
     "type": "number",
     "enum": [
      3,
      12,
      30,
      50
     ]
    },
    "process_change": {
     "type": "string",
     "enum": [
      "rarely",
      "sometimes",
      "often"
     ]
    },
    "system_access": {
     "type": "string",
     "enum": [
      "api",
      "ui",
      "remote",
      "manual"
     ],
     "description": "api = connectors/APIs, ui = screen only, remote = Citrix/remote desktop, manual = paper/phone"
    },
    "rework_review_pct": {
     "type": "number",
     "description": "Extra time spent fixing errors and reviewing, as % of base time"
    },
    "kind_of_work": {
     "type": "string",
     "enum": [
      "data",
      "move",
      "docs",
      "decide",
      "recon",
      "report",
      "entry",
      "accounts",
      "files",
      "monitor",
      "reply",
      "approvals"
     ],
     "description": "data = combining or cleaning data; recon = reconciling or matching records; report = recurring reports; move = moving data between apps; entry = keying data into an app; accounts = setting up accounts or access; files = moving or filing documents; monitor = checking a site or system and alerting; docs = reading documents; decide = making decisions on requests; reply = answering or routing emails and tickets; approvals = approvals and sign-offs"
    },
    "platforms_owned": {
     "type": "string",
     "enum": [
      "none",
      "uipath",
      "aa",
      "alteryx",
      "uipath+alteryx",
      "aa+alteryx",
      "uipath+aa"
     ],
     "description": "Automation platforms the user says they already have"
    },
    "hosting": {
     "type": "string",
     "enum": [
      "cloud",
      "onprem"
     ]
    }
   }
  }
 },
 {
  "name": "get_assessment",
  "description": "Returns the assessment computed from the intake sheet: feasibility, automation potential and ease of implementation, priority, the recommended platform with fit scores and reasons for UiPath, Automation Anywhere and Alteryx, any pairing, hours saved, build effort, upkeep, payback, the recommended approach and stack, design steps and risks.",
  "input_schema": {
   "type": "object",
   "properties": {}
  }
 }
];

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
    let messages;
    try { messages = JSON.parse(raw).messages; } catch { return json({ code: "bad_request" }, 400); }
    const validRole = m => m && (m.role === "user" || m.role === "assistant") && (typeof m.content === "string" || Array.isArray(m.content));
    if (!Array.isArray(messages) || !messages.length || messages.length > MAX_MESSAGES || !messages.every(validRole) || messages[0].role !== "user")
      return json({ code: "bad_request" }, 400);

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
        model: MODEL, max_tokens: MAX_TOKENS,
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        tools: TOOLS, messages,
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
