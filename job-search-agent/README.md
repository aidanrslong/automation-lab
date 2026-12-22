# Job Search Agent: run your own copy

A scheduled Claude task that runs your job search every morning. It updates your tracker from Gmail, finds new jobs that match your profile, tailors a one-page resume and cover letter for each one, drafts follow-ups, and publishes a "Job Search Daily" page whose buttons write back to your tracker.

It never applies, sends email or messages anyone for you. Everything stays in your own Google and Claude accounts.

Live page with a sample: https://aidanrslong.github.io/automation-lab/job-search-agent/

## Files

- `prompt.txt`: the daily task prompt. The only thing to change is `<YOUR SHEET LINK>`.
- Tracker template (Google Sheets): https://docs.google.com/spreadsheets/d/1i0YSC3_3azpdeIgm5gTvqLqt7DUvPGPFQ177DPIiC50/copy
- `index.html`: the case study page.

## What you need

- A paid Claude plan with scheduled tasks
- Gmail, Google Drive and Google Sheets connected in Claude (Settings > Connectors)
- Your resume as a Google Doc

## Setup (about 20 minutes)

1. Get the files: `git clone https://github.com/aidanrslong/automation-lab`, or just download `prompt.txt` from the page above.
2. Copy the tracker template (link above) into your Google Drive.
3. Fill in the **My profile** tab: target titles for each track, titles to skip, locations in order, minimum pay, skills, never-claim list and your sign-off.
4. In Google Drive, make a folder called **Tailored Resumes** and put your base resume in it as a Google Doc. Paste both links into My profile.
5. In Claude, connect Gmail, Google Drive and Google Sheets.
6. Open `prompt.txt` and replace `<YOUR SHEET LINK>` with the link to your copy of the tracker.
7. Start a new Claude chat, paste the prompt, and add: "Make this a daily scheduled task at 7am my time, then run it once now so I can check it."
8. Open the Job Search Daily page the first run links to, in Claude, and allow Google Sheets when asked so its buttons work. Pin it.
9. Check the first run. Fix My profile if the jobs are off, and tell Claude what to change.

## Day to day

- 15-20 minutes each morning: interview requests, follow-ups due, then new jobs (Apply first ones first).
- Read every resume and cover letter before sending.
- Tap "I applied", "I sent it" or "Skip" as you go.
- Change it in plain words in any Claude chat, e.g. "run it at 6am instead". Ask Claude to turn it off when you land something.
