# Automation Lab

Small AI agent demos for intelligent automation (UiPath, Automation Anywhere, Alteryx), built by Aidan Long.

Live site: https://aidanrslong.github.io/automation-lab/

- **Should We Bot?** (`should-we-bot/`): scores whether a task is worth automating, picks the best-fit platform, estimates savings and sketches the design.
- Coming soon: Prior Auth Intake Agent, PDD Drafter, Agent or Bot? Blueprint, Business Case Builder, Selector Doctor.

Each demo is a single static page; everything runs in the browser. Independent projects, not affiliated with or endorsed by UiPath, Automation Anywhere or Alteryx.

## Should We Bot? AI advisor

Outside Claude, the "Ask the advisor" review runs through a small Cloudflare Worker (`worker/worker.js`). The agent's tools (`read_intake`, `update_intake`, `get_assessment`) run in the browser; the Worker only relays each model turn to the Claude API with a fixed model, system prompt and tool list. It accepts requests only from this site, caps calls per visitor per day, and the API key lives in a Worker secret. Monthly spend is capped in the Anthropic Console.
