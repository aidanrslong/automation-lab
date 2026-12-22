# Automation Lab

Small AI agent demos for intelligent automation (UiPath, Automation Anywhere, Alteryx), built by Aidan Long.

Live site: https://aidanrslong.github.io/automation-lab/

- **Should We Bot?** (`should-we-bot/`): scores whether a task is worth automating, picks the best-fit platform, estimates savings and sketches the design.
- **Bot Rescue** (`bot-rescue/uipath/`, `bot-rescue/automation-anywhere/`): diagnoses a fragile UiPath or Automation Anywhere bot from a description or pasted error messages, scores fragility, prices keeping it and lays out a rescue plan. One edition per platform, each following that vendor's docs.
- **Selector Doctor** (`selector-doctor/`): reads a UiPath selector, a Modern or Classic activity copied out of Studio, a selector-not-found error, or Automation Anywhere object properties. Flags the dynamic parts, prescribes a sturdier version (anchored to a nearby label when wildcards can't single the element out) plus a fallback, and shows each one on four simulated test screens.

- **Job Search Agent** (`job-search-agent/`): case study of the scheduled agent that runs my job search every weekday (inbox to tracker, job board search, tailored resumes, outreach drafts, a daily page with buttons that write back to the tracker), with a sample daily page. Sample data only.

Each demo is a single static page; everything runs in the browser. Independent projects, not affiliated with or endorsed by UiPath, Automation Anywhere or Alteryx.

## Claude agents

The Claude agents run through a small Cloudflare Worker (`worker/worker.js`). Each agent's tools run in the browser; the Worker only relays each model turn to the Claude API, using the model, system prompt and tool list in `agents/<app>.json` on this site. It accepts requests only from this site, caps calls per visitor per day, and the API key lives in a Worker secret. Monthly spend is capped in the Anthropic Console.
