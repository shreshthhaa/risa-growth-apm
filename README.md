# RISA Growth APM: Sponsorship Growth (Challenge B)

**Shreshtha Agarwal · IIT Bombay**

- **Live Growth Center:** https://shreshthhaa.github.io/risa-growth-apm/
- **Deck (3 slides, editable PowerPoint):** [`slides/RISA_Growth_APM_Shreshtha_Agarwal.pptx`](slides/RISA_Growth_APM_Shreshtha_Agarwal.pptx). Speaker notes explain each slide; `slides/build_deck.py` regenerates it.
- **Challenge chosen:** B, sponsorship growth. North-star metric: **sponsorship cash collected before the festival.**
- **City:** Mumbai. **The fest (assumed):** CampusFest Mumbai, 3 days in mid-Feb 2027, 50,000 footfall target from 60+ colleges. Attractions: pronite with a headline artist, comedy night, celebrity talks, 30+ competitions, creator meetups, a food and flea market.

---

## 1. Summary

| | 2025 actual (dataset) | Next edition: base | Next edition: stretch |
|---|---|---|---|
| Signed deals | 24 | 62 | 72 |
| Largest deal | ₹2L | ₹15L associate (no title sponsor) | ₹40L title |
| Signed value | ₹22.4L (₹20.0L cash) | ₹1.36 Cr | ₹2.10 Cr |
| **Cash collected before the fest** | **unknown** (no receipts in data) | **₹1.02 Cr → target ₹1 Cr** | **₹1.57 Cr → target ₹1.5 Cr** |
| Barter (tracked separately) | ₹2.4L (4 deals) | ₹12L of fest costs covered | ₹12L+ |

**The story in four steps:**
1. **Size the prize from public benchmarks.** Large fests have reported sponsorship of ₹1–1.6 Cr for years: Mood Indigo over ₹1 Cr, Techfest ₹1.58 Cr. Both figures are old, so today's levels are higher.
2. **Check what sponsors pay today.** Amity's 2025 rate card puts its top five packages at ₹1.8 Cr. Our 50K footfall is about a third of Mood Indigo's ~1.45 lakh, and we have never sold a deal above ₹2L. So the target is ₹1 Cr, the low end of that range, and the stretch is ₹1.5 Cr, the high end. Packages are priced about 20% below Amity's.
3. **Rebuild the number bottom-up.** Four sponsorship packages (five in the stretch, with a title sponsor), each pushed through a funnel that uses our own 2025 conversion rates.
4. **Count only cash collected before the fest.** Signed value is converted using the cash share and payment terms.

The top-down and bottom-up numbers agree on ₹1 Cr. The target does not need a title sponsor, a deal size we have never sold; the title sponsor is what turns ₹1 Cr into the ₹1.5 Cr stretch.

**The strategy:** sell bigger packages through the channels that actually closed deals in 2025 (warm intros, creator referrals, inbound), and collect cash early through payment terms. Barter covers real fest costs and is tracked separately from the cash target.

## 2. Research: what the data says (CampusFest 2025)

All numbers come from `data/seed.json`, which `analysis/build_seed.py` builds from the two source workbooks. Rules applied:
- **Duplicates removed:** 3 interactions, 1 qualification version and 2 opportunity versions were exact import-retry duplicates (same ID, same content).
- **Latest version wins:** stage and qualification histories are full-state versions. The latest version on or before the selected date (end of day, IST) is used, and versions are never added up.
- **No leakage:** nothing dated after the selected date is used.
- **Confirmed ≠ cash:** confirmed value is not treated as cash collected.

**Headline (as of 20 Apr 2025):**
- 180 brands in research and all 180 touched; 102 responded; 60 had a meeting; 60 qualified.
- 58 opportunities, of which **24 confirmed** (revised goal 28, so missed by 4).
- **₹22.4L confirmed** = ₹20.0L cash + ₹2.4L in-kind (4 deals). Average deal ₹93K, largest ₹2L, so there was no title sponsor.
- **Cash received: not tracked.** The dataset has no payment records, so we can't tell how much of the ₹20L arrived.
- 26 deals were still open at the end, worth ₹14.4L, all from cold channels. Lost: 7 deals (₹7.8L).
- No confirmations came in the last 10 days before the fest.

**By channel:**

| Campaign | Brands touched | Meetings | Opportunities | Confirmed | Value | Growth Center flag |
|---|---|---|---|---|---|---|
| Warm Partner Introductions | 8 | 8 | 9 | 8 | ₹7.85L | Scale |
| Creator Network Referrals | 19 | 15 | 9 | 9 | ₹7.85L | Scale |
| Partner Interest Form | 17 | 13 | 7 | 7 | ₹6.70L | Scale |
| Brand Discovery Email | 91 | 7 | 11 | 0 | – | Stop |
| Brand Leader LinkedIn | 37 | 10 | 12 | 0 | – | Fix |
| Past Conversation Revival | 20 | 7 | 10 | 0 | – | Fix |

- **Warm vs cold:** the three warm channels turned 44 brands into 24 deals. The three cold channels touched 148 brands and closed 0.
- **Speed:** warm deals confirmed a median of 10 days after the opportunity was created.
- **Confirmed value by industry:** F&B ₹5.5L, Mobility ₹4.9L, Consumer products ₹4.5L, Media ₹2.85L, Education ₹2.65L, Personal care ₹2.0L.

**Market research (sourced; used to size the prize and price the packages):**
- **Mood Indigo, sponsorship:** older press reported over ₹1 Cr from 50+ corporates ([DNA India](https://www.dnaindia.com/mumbai/report-corporates-get-into-the-mood-i-1141506)). No recent figure is public, so none is used.
- **Mood Indigo, footfall:** about 1.43–1.45 lakh. IIT Bombay reported about 1,45,000 attendees in [2018](https://iitb.ac.in/breaking-news/mood-indigo-2018) and about 1,43,000 in [2019](https://www.iitb.ac.in/breaking-news/mood-indigo-2019).
- **Title package price:** Amity UNIFEST'25 lists a title sponsorship at ₹50L, "powered by" at ₹40L and silver at ₹25L ([Amity](https://www.amity.edu/unifest/sponsorship.asp)).
- **Other package prices (dated):** an older fest rate card (Splash 2015) lists title ₹20L, associate ₹10L, event sponsor ₹4L and brand partner ₹2L.
- **Techfest:** about ₹1.58 Cr of sponsorship in one edition ([Wikipedia](https://en.wikipedia.org/wiki/Techfest)).
- **Umang (NMIMS, Mumbai):** 50–80K footfall ([sponsormyevent](https://sponsormyevent.com/umang-2024-mumbai)).
- **Pronite artists:** quoted at ₹20–25L in older reporting ([India Today](https://www.pressreader.com/india/india-today/20140331/281522224038271)). Brand slots at youth concerts range from ₹20L to crores ([exchange4media](https://www.exchange4media.com/marketing-news/rs-20l-to-rs-12-cr-whats-drawing-brands-to-sing-along-at-concerts-149426.html)).
- **Gap:** most published price lists are a few years old, so package prices are **assumptions**, anchored on these figures.

**Why Mumbai:**
- **Brand headquarters:** HUL, P&G India, Marico, Godrej Consumer and Nykaa are based there, so in-person meetings fit a 12-week sprint.
- **Proven market:** Mumbai fests have a record of ₹1 Cr+ sponsorship.
- **Budget timing:** a Feb fest falls in Jan–Mar, the last quarter of the Indian financial year.
- **Agencies:** Mumbai is the agency hub.
- **Runner-up, Delhi NCR:** it has as many students (Delhi University alone has 90+ colleges), and PepsiCo, Coca-Cola and Nestlé are in Gurugram. Mumbai still wins: Delhi's college fests crowd into February–March, so brands split their money across many of them, and the warm network (introductions won every 2025 deal) is deepest in Mumbai.

**From my own experience (qualitative only):** in college-fest sponsorship, a large share of deals are barter (goods or services instead of money). Barter raises the headline value but does not pay vendors. That is why this plan counts only cash toward the target and tracks in-kind deals separately. No brand-level figures from Mood Indigo or SARC are used.

## 3. Target model (slide 1)

`analysis/model.py` (output in `analysis/model_output.json`).

**Top-down (public figures only):**
- **What large fests raise:** they have reported ₹1–1.6 Cr in sponsorship (Mood Indigo over ₹1 Cr; Techfest ₹1.58 Cr). These figures are years old.
- **What sponsors pay today:** Amity's UNIFEST'25 rate card lists title ₹50L, "powered by" ₹40L, platinum ₹35L, gold ₹30L and silver ₹25L. Its top five packages add up to ₹1.8 Cr.
- **Our reach:** 50,000 footfall, about a third of Mood Indigo's ~1.45 lakh.
- **Result:** target **₹1 Cr** (the low end of what big fests report; about 56% of Amity's top-five card value), stretch **₹1.5 Cr**.

**Bottom-up (base case).** Each package is pushed through a funnel:

| Package | Price | Prospects | Meetings | Proposals | Signed | Value | Meeting / close rate |
|---|---|---|---|---|---|---|---|
| Associate ("powered by") | ₹15L | 15 | 7 | 4 | 2 | ₹30L | 47% / 50% |
| Category partners | ₹5L | 35 | 20 | 13 | 8 | ₹40L | 57% / 62% |
| Event & stage partners | ₹2.5L | 40 | 30 | 20 | 12 | ₹30L | 75% / 60% |
| Standard partners | ₹0.9L | 110 | 70 | 52 | 40 | ₹36L | 64% / 77% |
| **Total** | | 200 | 127 | 89 | **62** | **₹1.36 Cr** | |

There is no title sponsor in the base case.

**Where the rates come from:**
- **Meeting rates:** 2025 warm channels got a meeting with 82% of brands; cold channels with 16%. The plan uses mostly warm channels, trimmed for bigger and busier brands.
- **Close rates:** 2025 warm opportunities closed 96%. Big-ticket close rates are **assumed** to be far lower.
- **Prices:** see the market research above. Standard partners are priced at the 2025 average (₹93K).

**Cash:**
- **Cash share:** ₹1.36 Cr × 88% = ₹1.20 Cr of signed cash. 2025's cash share was 89%.
- **Collected before the fest:** ₹1.20 Cr × 85% = **₹1.02 Cr**. This assumes payment terms of 50% on signing and 50% ten days before the fest, with all advances and 70% of balances arriving in time (**assumption**).
- **Stretch case:** 72 deals, ₹2.10 Cr signed (adds a ₹40L title sponsor, a third associate, 2 more category, 2 more event and 4 more standard deals), × 88% cash × 85% collected = **₹1.57 Cr**.
- **Barter:** not in the cash numbers. Goal: ₹12L of fest costs covered (2025: 4 in-kind deals, ₹2.4L).
- **Capacity check:** 127 meetings ÷ a team of 10 ÷ 10 weeks ≈ 1.3 meetings per person per week. 2025 had 60 meetings.

## 4. Strategies and prioritization (slide 2)

**Score = expected pre-fest cash (₹L; for barter, costs no longer paid) × confidence ÷ effort (person-weeks).**
- **Cash** comes from the target model, because the target is cash.
- **Confidence** reflects how much 2025 evidence backs the idea: 0.8 if proven with these brands, 0.6 if it's a proven channel at a new scale, 0.35 if untested.
- **Effort** is team time, the scarcest resource.
- **Ties** go to the faster route to cash.

| # | Strategy | Base-case deals | Signed | Pre-fest cash | Confidence | Effort | Score | Call |
|---|---|---|---|---|---|---|---|---|
| 1 | Ask for money early (cash-first terms) | (all deals) | – | ₹29.9L uplift | 0.70 | 4 | 5.2 | Start week 1 |
| 2 | Bring back last year's 24 sponsors | 14 | ₹34.5L | ₹25.8L | 0.80 | 8 | 2.6 | Main focus |
| 3 | Barter for things we would buy anyway | – | – | ₹12L of costs saved | 0.60 | 4 | 1.8 | Start week 1 |
| 4 | Warm introductions: alumni, agencies, creators and college clubs | 36 | ₹62.5L | ₹46.8L | 0.60 | 22 | 1.3 | Main focus |
| 5 | Big packages around the concert night | 2 | ₹30.0L | ₹22.4L | 0.35 | 10 | 0.8 | Try, capped |
| – | Inbound partner page (keep running) | 9 | ₹8.1L | ₹6.1L | – | low | – | Keep |
| – | Cold account-based test | 1 | ₹0.9L | ₹0.7L | – | – | – | Test only |

**Team, cost and timeline (our estimates; 12-week drive, about 10 people):**

| # | Strategy | Team | Cost | Weeks | Biggest risk (slide 3) |
|---|---|---|---|---|---|
| 1 | Ask for money early | 1 collections owner, part-time | ₹1.8L (3% early-payment discounts) | 1–12 | Brands sign, then pay late |
| 2 | Bring back last year's sponsors | 2 senior members | ₹0.3L | 1–4 | Their marketing head changed |
| 3 | Barter for costs | 1 person, half-time | ₹0.1L | 1–8 | Brands offer goods we don't need |
| 4 | Warm introductions | 3 people + alumni and creators | ₹2.0L (₹1.5L referral rewards, paid only after the brand pays; ₹0.5L alumni meetups and travel) | 1–9 | Introductions go to junior people, or referred brands don't fit |
| 5 | Big packages | 2 senior members | ₹0.8L | 1–5 | No buyer, or weeks lost on custom offers |

Total cost about ₹5L, 5% of the target. Person-weeks match the Effort column.

- **The values overlap and don't add up.** Strategy 1 is what makes 85% of each deal arrive before the fest; strategies 2–5 plus the inbound page bring the deals that make ₹1.02 Cr.
- **Payment rule:** no stall or logo goes up until the brand pays; brands 7+ days late get a call and their branding waits.
- **Big packages:** a custom offer is designed only once the brand names who controls its budget.
- **How cash per strategy is worked out:** signed value × 88% cash × 85% collected.
- **Strategy #1:** worth (85% − 60%) × ₹1.20 Cr = ₹29.9L. The 60% collection rate without payment terms is an **assumption**.
- **Strategy #3 (barter):** make a list of things the fest must buy anyway (drinks, volunteer food, printing, T-shirts, cabs, artist hotels). Brands that sell these supply them free in return for a standard package. Value is set at our vendor quote, not the brand's retail price. Barter is offered only after a brand says no to cash, never replaces a cash deal, and is tracked separately from the ₹1 Cr. Confidence 0.6: 2025 had 4 in-kind deals (₹2.4L), all from warm channels.
- **Strategy #4 (warm introductions):** two 2025 routes in one strategy, because both work the same way: someone the brand already trusts introduces us. Alumni in brand marketing and media agencies open doors to category and event partners (19 deals, ₹44L signed); creators and college clubs bring smaller brands for a fixed reward paid only once the brand pays its first 50% (17 deals, ₹18.5L signed). Evidence: Warm Partner Introductions, 8 of 8 brands met us and 8 of 9 deals confirmed; Creator Network Referrals, 19 brands, 79% meeting rate, 9 deals.
- **Strategy #5:** two associates are in the target; the title sponsor and a third associate (₹55L more signed) are the stretch. Capped at 10 person-weeks with a stop date.
- **Deprioritized:**
  - Mass cold email and LinkedIn (128 brands, 23 opportunities, 0 deals). Kept only as a 40-brand test.
  - Reviving dormant conversations (20 brands, 0 deals).
  - Barter we don't need, or barter in place of money.

## 5. Experimentation (slide 3)

Each bet has one leading signal with scale / change / stop thresholds and a deadline (see slide 3 and `js/plan.js`). Each signal tests that bet's biggest risk. Slides label every section DATA (RISA 2025 records), SOURCE (public figures) or ESTIMATE (our assumption).

The Growth Center applies the same logic to live data. It flags each campaign:
- **Stop:** 25+ brands touched, under 15% reached a meeting, and 0 confirmed.
- **Fix:** 5+ opportunities opened and 0 confirmed.
- **Scale:** at least 50% meeting rate, at least 40% win rate, and 3+ deals confirmed.
- **Watch:** anything else.

**Back-test:** as of 5 Apr 2025, these flags mark cold email as Stop and LinkedIn and revival as Fix. They also surface 12 deals worth ₹9.05L stuck for 14+ days.

## 6. The Growth Center (Part 2)

**Screens:**
- **Overview:** an "Ask the AI copilot anything" box with example questions, KPIs vs the dated targets, a pace chart (partners vs goal), confirmed value over time, outreach touches per week, a "needs attention" list, the funnel, and value and pipeline by campaign.
- **Campaigns:** a "where each campaign leaks" chart: for each campaign, one bar for the share of brands that reached a meeting and one for the share of deals confirmed, with tick marks at the 15% stop floor and the 50% / 40% scale bars. Below it: funnel, rates, bottleneck, flag, budget and spend, cost per meeting and per partner. You can edit the plan, status, budget and spend, log activity, and add tasks.
- **Pipeline:** every opportunity at the as-of date. Updating a stage adds a new dated version, so history is kept. You can record payments to track real cash collected.
- **Brands:** qualification status and activity. You can change qualification and log outreach. Clicking a brand opens its full timeline.
- **Plan & tasks:** the target model, a bar chart of the five bets' scores, the five bets (each with team, cost, weeks and live signals), a task list and a decision log.
- **Data & settings:** the dedupe report, the rules applied, what the data can't answer, editable stage-probability assumptions, workspaces, reset, a change log and an export.

**Charts we did not add, and why:** cash collected over time (the source has no payment records, so the line would be flat at ₹0) and cost per partner (no campaign spend in the source). Both charts can be added once payments and spend are entered in the app.

**On a phone:** a bottom tab bar has the six screens plus an **Ask AI** tab that opens the copilot full screen. Wide charts and tables scroll sideways.

**Global controls:**
- **As-of date:** every number is computed as of the end of that day in IST, with no future leakage.
- **"App changes" toggle:** switch it off to see the original dataset only.

**How the data works:**
- **Original data never changes:** `data/seed.json` is a static file.
- **App changes are stored separately:** new stage versions, payments, tasks, campaign edits, interactions and qualification changes are separate rows in one Supabase table, `risa_app_rows`, kept per workspace.
- **Merging:** the engine (`js/engine.js`) combines the original data and the app rows. App versions take part in the same latest-version-at-cutoff logic, so an edit dated 5 Apr shows from 5 Apr onward and never before.
- **Reset:** "Reset to original data" deletes a workspace's rows.
- **Testing without collisions:** "Open a private sandbox" gives each tester their own workspace (`?ws=...`).

**The AI copilot (`js/copilot.js`):**
- **How to open it:** the "Ask AI anything" button in the sidebar, the ask box on the Overview, the "Ask copilot" button on a campaign, or the **Ask AI** tab on a phone.
- **Model:** Gemini, called with function calling through one Supabase Edge Function (code in `supabase/functions/risa-copilot/`). The function uses the newest Gemini Flash model the key can reach and falls back down a list if one is busy; in the live test it answered with `gemini-3.5-flash-lite`. The key stays a server secret.
- **Dates:** actions it suggests must be dated after the dashboard date. If the fest is already over, it says so and frames actions as lessons for the next fest.
- **Where tools run:** in the browser, on the same engine as the dashboard. Answers therefore reflect the live data, including app edits, and always match the screens.
- **Data tools:** `get_overview`, `get_campaigns`, `get_entity`, `get_trend`, `compare_dates`, `get_plan`, `calculate`.
- **`query_data`:** a generic filter / group / aggregate tool over 13 tables, used for unfamiliar questions.
- **Creating tasks and changing data:** this only happens through `propose_task` / `propose_change`. These show a confirmation card, and nothing is saved until the user clicks Confirm.
- **Transparency:** every answer shows which look-ups it used, with the data.
- **Honesty:** the system prompt requires every number to come from a tool call. It also lists what the data cannot answer: bank receipts, campaign cost (unless entered), causal uplift from activations, loss reasons and brand budgets. The copilot must say so rather than guess.

**Architecture:** static site (GitHub Pages) + one Supabase Edge Function (Deno). The function does two jobs: it proxies Gemini, and it stores app rows using Postgres through `SUPABASE_DB_URL`. It creates its own table on first run. There is no build step.

## 7. Setup

1. **Static site:** this repo is served as-is by GitHub Pages. Locally, run `python3 -m http.server` in the repo and open `localhost:8000`.
2. **Server function:** see `docs/SUPABASE_SETUP.md`. In short:
   - Create a Supabase project.
   - Deploy `supabase/functions/risa-copilot/index.ts` as an Edge Function with JWT verification off. Any function name works (the live one is called `hyper-responder`), as long as its URL is in `js/config.js`.
   - Add the `GEMINI_API_KEY` secret.
3. **Connect the two:** put the function URL in `js/config.js`.
   - Without it, the dashboard still works (changes are saved in the browser) and the copilot is off.
4. **Rebuild the data:** `python3 -I analysis/build_seed.py "<Sponsor Dataset.xlsx>" "<Attendee Dataset.xlsx>"`.
5. **Rebuild the model:** `python3 -I analysis/model.py`.

## 8. Tools and plans used

| Tool | Used for | Plan |
|---|---|---|
| Python (pandas, python-pptx) | Data cleaning, the target model, building the deck | Free, open source |
| Vanilla JavaScript, HTML, CSS | The Growth Center, with hand-written SVG charts (no frameworks or chart libraries) | – |
| Google Gemini API (Flash models; `gemini-3.5-flash-lite` in the live test) | The AI copilot, with function calling | Free tier |
| Supabase (Edge Functions + Postgres) | Proxies Gemini so the key stays secret; stores app changes | Free plan |
| GitHub + GitHub Pages | Code and hosting | Free |
| Microsoft PowerPoint | Checking the deck and exporting the PDF | – |
| Claude (Claude Code) | AI assistant for the build, analysis scripts and drafting | – |

Claude was the only AI tool used; no app builders (such as Lovable) were used. The strategy, the choices and the final edits are mine.

### What was reused, modified and verified

- **Reused:** RISA's sponsor dataset (CampusFest 2025) as given; public figures for sizing (Mood Indigo, Techfest, Umang, Amity UNIFEST'25), cited where they are used. No code templates or UI kits.
- **Modified:** the dataset was cleaned, not changed: exact duplicate rows from import retries were removed (3 interactions, 1 qualification version, 2 opportunity versions), and the latest version of each record is used at the as-of date. The original file stays available in the app ("App changes" off, or "Reset to original data").
- **Written for this project:** the data pipeline (`analysis/build_seed.py`), the target model (`analysis/model.py`), the analytics engine, the dashboard and task tool, the copilot and its tools, the Supabase function, and the deck builder.

## 9. Testing

- **Numbers:** every figure in the deck and README was recomputed from code. `analysis/model.py` reproduces the target model (62 deals, ₹1.36 Cr signed, ₹1.02 Cr collected; stretch ₹1.57 Cr) and the cash per strategy. The 2025 figures (24 confirmed, ₹22.4L, warm 44 → 24, cold 148 → 0) come from the engine run on `data/seed.json` at 20 Apr 2025.
- **Data rules:** the dedupe report is stored with the data (`meta.dedupe_report` in `data/seed.json`), and the engine never uses a record dated after the as-of date.
- **Back-test of the rules:** run as of 5 Apr 2025, the Scale / Fix / Stop flags mark cold email as Stop and LinkedIn and revival as Fix, and surface 12 deals worth ₹9.05L stuck for 14+ days.
- **Deck:** rendered to PDF in PowerPoint and checked slide by slide for overflow; a script checks that no text is below 10pt except the footnotes.
- **App screens:** every screen was checked in a browser at desktop and phone sizes (375 px wide), including the charts, the Ask AI tab and the bottom tab bar, with no console errors.
- **Live copilot test** (on the deployed site, in a private sandbox so the shared demo was not touched; all passed):

| # | What we asked or did | What happened |
|---|---|---|
| 1 | "Which campaign should we stop?" | Brand Discovery Email: 91 brands touched, 7 meetings, 0 confirmed. It gave reasons and actions, and showed which look-ups it used. |
| 2 | Follow-up: "What about LinkedIn? Same call?" | It kept the context: Fix, not Stop, because LinkedIn gets meetings (27% meeting rate, 12 deals, ₹5.30L open) but doesn't close. |
| 3 | A what-if: confirmed value if 30% of the open cold-channel deals had closed | ₹14.40L × 30% + ₹22.40L = ₹26.72L, using the calculate tool. Matches the README. |
| 4 | ROI per campaign, and why brands said no | It said budget and spend are not entered, so ROI cannot be calculated, instead of guessing. |
| 5 | Asked it to add a follow-up task | It showed a confirmation card. After Confirm, the task was saved, labelled "copilot (confirmed)", and was still there after a reload. |
| 6 | Moved one LinkedIn deal to confirmed (₹25K) in the Pipeline screen, then asked again | Dashboard went from 24 to 25 confirmed (₹22.65L) at once. The copilot reported 25 and noticed LinkedIn moved from Fix to Watch. |
| 7 | "What should we do this week?" with the date set after the fest | It said the fest is over, put collections first (₹20.25L confirmed cash, ₹0 recorded) and framed stuck deals as lessons for next year, with no past dates. |

## 10. Limitations

- **No cash data:** there are no payment records in the source, so 2025 cash collected is unknown and cash in the app is only what users record.
- **Assumed rates and prices:** public fest sponsorship totals are years old, so the ₹1 Cr target and ₹1.5 Cr stretch are judgements anchored on them and on Amity's 2025 rate card. Package prices, the package mix, the 50K footfall, collection rates and big-ticket close rates are assumptions, anchored on the sources above.
- **Small samples:** warm-channel rates come from small samples (9–19 brands), so they are cut for scale.
- **Attribution is observational:** a brand can be touched by several campaigns, and sponsor activations linked to attendee campaigns are associations, not proof of extra visitors.
- **No campaign costs:** sponsor campaigns have no budget or spend in the source, so ROI appears only once spend is entered.
- **Shared demo:** the demo workspace is shared and has no login. Anyone can edit or reset it, which is why private sandboxes exist. There is a per-workspace row cap, but no other abuse protection.
- **Free tiers:** the copilot depends on the Gemini free tier and may be slow or rate-limited. Free Supabase projects pause after about a week without use.
