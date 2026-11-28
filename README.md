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
| Signed deals | 24 | 68 | 84 |
| Largest deal | ₹2L | ₹40L title | ₹50L title |
| Signed value | ₹22.4L (₹20.0L cash) | ₹2.03 Cr | ₹2.63 Cr |
| **Cash collected before the fest** | **unknown** (no receipts in data) | **₹1.52 Cr → target ₹1.5 Cr** | **₹2.13 Cr → target ₹2.1 Cr** |

**The story in four steps:**
1. **Size the prize from public benchmarks.** Large fests have reported sponsorship of ₹1–1.6 Cr for years: Mood Indigo over ₹1 Cr, Techfest ₹1.58 Cr. Both figures are old, so today's levels are higher.
2. **Check what sponsors pay today.** Amity's 2025 rate card puts its top five packages at ₹1.8 Cr. Our 50K footfall is about a third of Mood Indigo's ~1.45 lakh, so a ₹1.5 Cr base (stretch ₹2.1 Cr) is in range, with packages priced about 20% below Amity's.
3. **Rebuild the number bottom-up.** Five sponsorship packages, each pushed through a funnel that uses our own 2025 conversion rates.
4. **Count only cash collected before the fest.** Signed value is converted using the cash share and payment terms.

The top-down and bottom-up numbers agree, which is why the target is ₹1.5 Cr.

**The strategy:** sell bigger packages through the channels that actually closed deals in 2025 (warm intros, creator referrals, inbound), and collect cash early through payment terms.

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
- **₹0 recorded as cash received:** the dataset has no payment records.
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
- **Runner-up, Delhi NCR:** it has many D2C headquarters, but the warm network (the best 2025 channel) is deepest in Mumbai.

**From my own experience (qualitative only):** in college-fest sponsorship, a large share of deals are barter (goods or services instead of money). Barter raises the headline value but does not pay vendors. That is why this plan counts only cash toward the target and tracks in-kind deals separately. No brand-level figures from Mood Indigo or SARC are used.

## 3. Target model (slide 1)

`analysis/model.py` (output in `analysis/model_output.json`).

**Top-down (public figures only):**
- **What large fests raise:** they have reported ₹1–1.6 Cr in sponsorship (Mood Indigo over ₹1 Cr; Techfest ₹1.58 Cr). These figures are years old.
- **What sponsors pay today:** Amity's UNIFEST'25 rate card lists title ₹50L, "powered by" ₹40L, platinum ₹35L, gold ₹30L and silver ₹25L. Its top five packages add up to ₹1.8 Cr.
- **Our reach:** 50,000 footfall, about a third of Mood Indigo's ~1.45 lakh.
- **Result:** base **₹1.5 Cr** (about 83% of Amity's top-five card value), stretch **₹2.1 Cr**.

**Bottom-up (base case).** Each package is pushed through a funnel:

| Package | Price | Prospects | Meetings | Proposals | Signed | Value | Meeting / close rate |
|---|---|---|---|---|---|---|---|
| Title sponsor | ₹40L | 10 | 6 | 4 | 1 | ₹40L | 60% / 25% |
| Associate ("powered by") | ₹15L | 20 | 9 | 5 | 3 | ₹45L | 45% / 60% |
| Category partners | ₹5L | 45 | 28 | 19 | 10 | ₹50L | 62% / 53% |
| Event & stage partners | ₹2.5L | 40 | 30 | 20 | 12 | ₹30L | 75% / 60% |
| Standard partners | ₹0.9L | 120 | 75 | 55 | 42 | ₹37.8L | 62% / 76% |
| **Total** | | 235 | 148 | 103 | **68** | **₹2.03 Cr** | |

**Where the rates come from:**
- **Meeting rates:** 2025 warm channels got a meeting with 82% of brands; cold channels with 16%. The plan uses mostly warm channels, trimmed for bigger and busier brands.
- **Close rates:** 2025 warm opportunities closed 96%. Big-ticket close rates are **assumed** to be far lower.
- **Prices:** see the market research above. Standard partners are priced at the 2025 average (₹93K).

**Cash:**
- **Cash share:** ₹2.03 Cr × 88% = ₹1.79 Cr of signed cash. 2025's cash share was 89%.
- **Collected before the fest:** ₹1.79 Cr × 85% = **₹1.52 Cr**. This assumes payment terms of 50% on signing and 50% ten days before the fest, with all advances and 70% of balances arriving in time (**assumption**).
- **Stretch case:** 84 deals, ₹2.63 Cr signed (₹50L title, 4 associates, 14 category partners), × 90% cash × 90% collected = **₹2.13 Cr**.
- **Capacity check:** 148 meetings ÷ a team of 10 ÷ 10 weeks ≈ 1.5 meetings per person per week. 2025 had 60 meetings.

## 4. Strategies and prioritization (slide 2)

**Score = expected pre-fest cash (₹L) × confidence ÷ effort (person-weeks).**
- **Cash** comes from the target model, because the target is cash.
- **Confidence** reflects how much 2025 evidence backs the idea: 0.8 if proven with these brands, 0.6 if it's a proven channel at a new scale, 0.35 if untested.
- **Effort** is team time, the scarcest resource.
- **Ties** go to the faster route to cash.

| # | Strategy | Base-case deals | Signed | Pre-fest cash | Confidence | Effort | Score | Call |
|---|---|---|---|---|---|---|---|---|
| 1 | Cash-first terms + collection sprint | (all deals) | – | ₹44.6L uplift | 0.70 | 4 | 7.8 | Do first |
| 2 | Renew & upgrade 2025's 24 partners | 14 | ₹38.6L | ₹28.9L | 0.80 | 8 | 2.9 | Double down |
| 3 | Alumni & agency warm-intro engine | 20 | ₹49.0L | ₹36.7L | 0.60 | 14 | 1.6 | Double down |
| 4 | Title & associate packages (pronite-led) | 4 | ₹85.0L | ₹63.6L | 0.35 | 16 | 1.4 | Calculated bet |
| 5 | Creator & college-club referral bounty | 18 | ₹19.4L | ₹14.5L | 0.60 | 8 | 1.1 | Scale |
| – | Inbound partner page (keep running) | 10 | ₹9.0L | ₹6.7L | – | low | – | Keep |
| – | Cold account-based test | 2 | ₹1.8L | ₹1.3L | – | – | – | Test only |

- **How cash per strategy is worked out:** signed value × 88% cash × 85% collected.
- **Strategy #1:** worth (85% − 60%) × ₹1.79 Cr = ₹44.6L. The 60% collection rate without payment terms is an **assumption**.
- **Deprioritized:**
  - Mass cold email and LinkedIn (128 brands, 23 opportunities, 0 deals). Kept only as a 40-brand test.
  - Reviving dormant conversations (20 brands, 0 deals).
  - Counting barter toward the target.

## 5. Experimentation (slide 3)

Each bet has one leading signal with scale / change / stop thresholds and a deadline (see slide 3 and `js/plan.js`).

The Growth Center applies the same logic to live data. It flags each campaign:
- **Stop:** 25+ brands touched, under 15% reached a meeting, and 0 confirmed.
- **Fix:** 5+ opportunities opened and 0 confirmed.
- **Scale:** at least 50% meeting rate, at least 40% win rate, and 3+ deals confirmed.
- **Watch:** anything else.

**Back-test:** as of 5 Apr 2025, these flags mark cold email as Stop and LinkedIn and revival as Fix. They also surface 12 deals worth ₹9.05L stuck for 14+ days.

## 6. The Growth Center (Part 2)

**Screens:**
- **Overview:** KPIs vs the dated targets, a pace chart, a "needs attention" list, the funnel, and value and pipeline by campaign.
- **Campaigns:** funnel, rates, bottleneck, flag, budget and spend, cost per meeting and per partner. You can edit the plan, status, budget and spend, log activity, and add tasks.
- **Pipeline:** every opportunity at the as-of date. Updating a stage adds a new dated version, so history is kept. You can record payments to track real cash collected.
- **Brands:** qualification status and activity. You can change qualification and log outreach. Clicking a brand opens its full timeline.
- **Plan & tasks:** the target model, the five bets with live signals, a task list and a decision log.
- **Data & settings:** the dedupe report, the rules applied, what the data can't answer, editable stage-probability assumptions, workspaces, reset, a change log and an export.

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
- **Model:** Gemini, called with function calling through the server function `supabase/functions/risa-copilot`. The key stays a server secret.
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
   - Deploy `supabase/functions/risa-copilot/index.ts` as `risa-copilot` with JWT verification off.
   - Add the `GEMINI_API_KEY` secret.
3. **Connect the two:** put the function URL in `js/config.js`.
   - Without it, the dashboard still works (changes are saved in the browser) and the copilot is off.
4. **Rebuild the data:** `python3 -I analysis/build_seed.py "<Sponsor Dataset.xlsx>" "<Attendee Dataset.xlsx>"`.
5. **Rebuild the model:** `python3 -I analysis/model.py`.

## 8. Tools used

- **Analysis:** Python (pandas) for data cleaning and the model.
- **App:** vanilla JavaScript, HTML and CSS, with hand-written SVG charts.
- **Backend and AI:** Supabase Edge Functions and Postgres; Google Gemini API for the copilot.
- **Hosting:** GitHub Pages.
- **Slides:** PowerPoint built with python-pptx (`slides/build_deck.py`), with speaker notes; editable in PowerPoint, Keynote or Google Slides.
- **AI assistant:** Claude (Claude Code) was used for the build, analysis scripts and drafting. The strategy, the choices and the final edits are mine.

## 9. Limitations

- **No cash data:** there are no payment records in the source, so 2025 cash collected is unknown and cash in the app is only what users record.
- **Assumed rates and prices:** public fest sponsorship totals are years old, so the ₹1.5 Cr level is a judgement anchored on them and on Amity's 2025 rate card. Package prices, the package mix, the 50K footfall, collection rates and big-ticket close rates are assumptions, anchored on the sources above.
- **Small samples:** warm-channel rates come from small samples (9–19 brands), so they are cut for scale.
- **Attribution is observational:** a brand can be touched by several campaigns, and sponsor activations linked to attendee campaigns are associations, not proof of extra visitors.
- **No campaign costs:** sponsor campaigns have no budget or spend in the source, so ROI appears only once spend is entered.
- **Shared demo:** the demo workspace is shared and has no login. Anyone can edit or reset it, which is why private sandboxes exist. There is a per-workspace row cap, but no other abuse protection.
- **Free tiers:** the copilot depends on the Gemini free tier and may be slow or rate-limited. Free Supabase projects pause after about a week without use.
