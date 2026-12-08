# Project Strategy AI

A daily, gamified prep app for **AI and agentic AI**, **strategy consulting**, and **PM, Lean and Six Sigma** interviews. It installs on your phone's home screen, works offline, and refreshes four times a day.

**Open the app:** https://ninjapotato069.github.io/Project_Strategy_AI/
**Android app:** [ProjectStrategyAI.apk](https://ninjapotato069.github.io/Project_Strategy_AI/apk/ProjectStrategyAI.apk) (also on the **Me** tab)

<p>
  <img src="docs/today.png" width="250" alt="Today screen: daily XP run chart, review queue, daily challenge and the latest drop">
  <img src="docs/case.png" width="250" alt="A consulting case revealed step by step">
  <img src="docs/drill.png" width="250" alt="A generated earned-value question with a worked solution">
</p>

## What's inside

| Track | Content |
|---|---|
| AI & Agentic | 211 concepts in 13 categories: LLM core, training and alignment, inference, prompting and context, RAG, agents and agentic patterns, MCP and A2A, evals and security, governance (EU AI Act, DPDP Act), AI economics, AI strategy, and 2025–26 buzzwords |
| Consulting | 14 full cases with worked numbers, 13 classic guesstimates, and 118 toolkit cards: case playbook, firm formats (McKinsey Solve, BCG Casey, Big 4), frameworks, finance and case maths, India and world fingertip numbers, operations and supply chain, energy |
| PM, Lean & Six Sigma | 191 cards: Lean, DMAIC and tools, Six Sigma statistics, PMP (EVM, CPM, risk, contracts), Scrum, Kanban, SAFe and DevOps, Jira and JQL, programme, portfolio and change management |

Plus 58 interview-style scenario questions, and practice that never runs out:

- **Case maths sprints:** 13 generators (percentages, CAGR, breakeven, payback, perpetuity, elasticity, unit conversions)
- **PM and Six Sigma formula sprints:** 16 generators (EVM, PERT, critical path, takt, Little's Law, OEE, DPMO, Cpk, RTY, FMEA, EMV, velocity)
- **Improvised guesstimates:** 15 templates (cities, markets, operations, AI infrastructure) with randomised assumptions and a worked driver tree

## How it refreshes (four times a day)

A GitHub Action runs at about 06:40, 12:40, 18:40 and 22:40 IST. It:

1. Rebuilds the library from `content/*.md`.
2. Pulls AI headlines from Hacker News, Hugging Face daily papers, and lab and media feeds.
3. Matches headlines against the glossary to build the **buzz radar**: concepts in the news, models, companies, and new terms to look up.
4. Publishes a new **drop**: 8 cards (trending concepts plus a rotation across all three tracks), one case and one guesstimate.
5. Commits `data/` and deploys to GitHub Pages.

**One-time setup:** in the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**. Deploys start with the next run.

**Optional:** add a repository secret named `ANTHROPIC_API_KEY` and new buzzwords get short definitions written automatically. It uses Claude Haiku by default; set a repository variable `ANTHROPIC_MODEL` to change the model.

## Android app

Download the APK on your phone, open it from your downloads, and allow installs from your browser when Android asks. The app is a thin shell around the live site, so new content and features arrive without reinstalling, and it works offline after the first launch. It keeps its own progress, separate from the browser: use **Export** and **Import** on the **Me** tab to move progress between them.

## Updates and your progress

- **New versions:** when the app's code or styling changes, bump `version` and `notes` in `version.json`. The deploy stamps `sw.js` with the version and a hash of the app files, so open apps show "Version X is ready" and switch only when you tap **Update**. The four daily data refreshes never trigger the prompt.
- **Android updates:** bump `versionCode` and `versionName` in `android/app/build.gradle`. The *Android app* workflow builds the APK; installed apps are offered it, and it installs over the old one because it's signed with the same key.
- **Signing key:** `android/keystore/release.p12`, encrypted; its password is not in the repository. Add the password as the repository secret `ANDROID_KEYSTORE_PASSWORD` and the workflow signs and publishes APKs itself. Without it, the workflow leaves an unsigned build on a draft release for signing.
- **Progress safety:** progress lives on the device (localStorage, with a copy in IndexedDB), is saved whenever the app goes to the background, and is backed up once a day and before every update, import, reset or restore (**Me → Automatic backups**, with one-tap restore). New versions only ever add to saved data (`migrate()` in `js/store.js`).

## Gamification

XP and levels on a consulting ladder (Intern to Managing Partner), a daily goal drawn as a run chart, streaks with freezes, spaced repetition (five-box Leitner), a daily challenge, four drops a day, and 21 badges.

## Add or edit content

Edit the Markdown files in `content/`. The format is described at the top of `scripts/build_content.py`. The next refresh publishes your changes, or run the workflow manually from the Actions tab.

## Run locally

```bash
python3 scripts/build_content.py
python3 -m http.server 8000          # then open http://localhost:8000
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -p 'test_*.py'
```

No build step and no dependencies beyond Python 3 and Node for the web app; the Android project in `android/` builds with Gradle 8.11 and JDK 17 (`gradle -p android assembleRelease`). Fonts: IBM Plex and Kalam (SIL Open Font License).

## Notes

Fingertip numbers are dated and sourced (as of December 2026). Guesstimate assumptions are for practice, not official statistics; the method is what interviews test.
