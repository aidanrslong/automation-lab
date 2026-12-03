# Automation Lab

Small AI agent demos for intelligent automation (UiPath, Automation Anywhere, Alteryx), built by Aidan Long.

Live site: https://aidanrslong.github.io/automation-lab/

- **Should We Bot?** (`should-we-bot/`): scores whether a task is worth automating, picks the best-fit platform, estimates savings and sketches the design.
- **Prior Auth Intake Agent** (`prior-auth/`): reads a faxed PA request, sends low-confidence fields to a person, checks illustrative payer criteria and routes the case. Made-up data only.
- **Bot Rescue** (`bot-rescue/uipath/`, `bot-rescue/automation-anywhere/`): diagnoses a fragile UiPath or Automation Anywhere bot from a description or pasted error messages, scores fragility, prices keeping it and lays out a rescue plan. One edition per platform, each following that vendor's docs.
- **Selector Doctor** (`selector-doctor/`): flags the dynamic parts of a UiPath selector or Automation Anywhere object properties, prescribes a sturdier version with a fallback, and tests them against simulated page changes.
- Coming soon: PDD Drafter, Agent or Bot? Blueprint, Business Case Builder.

Each demo is a single static page; everything runs in the browser. Independent projects, not affiliated with or endorsed by UiPath, Automation Anywhere or Alteryx.

## Claude agents

The Claude agents run through a small Cloudflare Worker (`worker/worker.js`). Each agent's tools run in the browser; the Worker only relays each model turn to the Claude API, using the model, system prompt and tool list in `agents/<app>.json` on this site. It accepts requests only from this site, caps calls per visitor per day, and the API key lives in a Worker secret. Monthly spend is capped in the Anthropic Console.
