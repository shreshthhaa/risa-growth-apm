/* RISA Growth Center: screens and actions. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = Charts.esc;
const inr = Engine.inr, pct = Engine.pct;
const STAGE_LABEL = { prospecting: "prospecting", contacted: "contacted", proposal_sent: "proposal sent", negotiating: "negotiating", partner_confirmed: "confirmed", lost: "lost", withdrawn: "withdrawn" };
const EVENT_TYPES = ["outreach_sent", "delivered", "replied", "meeting_booked", "meeting_held", "opt_out", "introduction_received", "web_inbound"];
const OUTCOME_FOR = { outreach_sent: ["sent"], delivered: ["delivered"], replied: ["positive", "neutral", "not_interested", "wrong_contact"], meeting_booked: ["scheduled"], meeting_held: ["attended"], opt_out: ["do_not_contact"], introduction_received: ["introduced"], web_inbound: ["interest_submitted"] };
const QUAL = ["unreviewed", "engaged", "qualified", "unqualified", "dormant"];

const App = {
  seed: null, asof: null, tab: "overview",
  f: { stage: "", camp: "", owner: "", q: "", qual: "", bq: "", sort: "confirmed_value_inr", dir: "desc" },
};

/* ---------------- boot ---------------- */
async function boot() {
  try {
    App.seed = await fetch("data/seed.json").then((r) => r.json());
  } catch (e) { $("#view").innerHTML = `<p>Could not load the dataset (data/seed.json). Open this through a web server, not as a file.</p>`; return; }
  const rows = await Store.init();
  Engine.load(App.seed, rows);
  try { Engine.setWeights(JSON.parse(localStorage.getItem("risa_weights") || "null")); } catch {}
  const p = new URLSearchParams(location.search);
  App.asof = p.get("asof") || App.seed.meta.history_end;
  App.tab = (location.hash || "#overview").slice(1) || "overview";
  const d = $("#asof"); d.min = App.seed.meta.history_start; d.max = "2025-12-31"; d.value = App.asof;
  d.addEventListener("change", () => { if (d.value) { App.asof = d.value; render(); } });
  $("#incApp").addEventListener("change", (e) => { Engine.setIncludeApp(e.target.checked); render(); });
  $$("#tabs button, #mtabs button[data-tab]").forEach((b) => b.addEventListener("click", () => { if (b.closest("#mtabs")) document.body.classList.remove("cp-open"); go(b.dataset.tab); }));
  window.addEventListener("hashchange", () => { App.tab = location.hash.slice(1) || "overview"; render(); });
  const banner = [];
  if (Store.status.message) banner.push(esc(Store.status.message));
  if (!Store.hasServer) banner.push("Running without the server: changes stay in this browser and the copilot is off.");
  else if (Store.mode === "cloud" && !Store.status.ai) banner.push("The AI key isn't set up on the server yet, so the copilot is off.");
  if (Store.ws !== "demo") banner.push(`Private sandbox: <b>${esc(Store.ws)}</b>. Changes here don't affect the shared demo.`);
  if (banner.length) { $("#banner").innerHTML = banner.join(" "); $("#banner").hidden = false; }
  render();
  if (window.Copilot) Copilot.init();
}
function go(tab) { location.hash = tab; }

function render() {
  $$("#tabs button, #mtabs button[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === App.tab));
  const fn = { overview: viewOverview, campaigns: viewCampaigns, pipeline: viewPipeline, brands: viewBrands, plan: viewPlan, data: viewData }[App.tab] || viewOverview;
  $("#view").innerHTML = fn();
  bind();
  window.scrollTo({ top: 0 });
}
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2600); }
const dateFmt = (s) => (s ? new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "–");
const ts = (day, time = "20:00:00") => `${day}T${time}+05:30`;
const FLAG_RULE = { Scale: "50%+ reach a meeting, 40%+ win, 3+ confirmed", Fix: "5+ deals open, none confirmed", Stop: "25+ touched, <15% meet, none confirmed", Watch: "Not enough signal yet" };
const FLAG_ORDER = ["Scale", "Watch", "Fix", "Stop", "Too"];
const FLAG_COLOR = { Scale: "var(--good)", Fix: "#C98A10", Stop: "var(--bad)", Watch: "var(--accent)", Too: "#9a958a" };
const flagPill = (f) => { const k = String(f).split(" ")[0]; return `<span class="pill f-${esc(k)}" title="${esc(FLAG_RULE[k] || "")}">${esc(f)}</span>`; };
const stPill = (s) => `<span class="st ${esc(s)}">${esc(STAGE_LABEL[s] || s)}</span>`;

/* ---------------- Overview ---------------- */
const ASK_CHIPS = [["What should we do this week?", "What should we do this week to close the gap to target? Be specific about which deals and campaigns."], ["Which campaign should we stop?"], ["How much cash have we collected?"]];
function askBar() {
  return `<form class="askbar" id="askbar"><span class="askbar-ic" aria-hidden="true">AI</span><input id="askIn" autocomplete="off" placeholder="Ask the AI copilot anything…"><button class="btn primary">Ask</button></form>
  <div class="askbar-chips"><span class="muted small">Try:</span>${ASK_CHIPS.map(([l, q]) => `<button type="button" class="chip" data-ask="${esc(q || l)}">${esc(l)}</button>`).join("")}</div>`;
}
const badge = (type, text) => `<span class="badge ${type}">${esc(text || type)}</span>`;
function topbar(title, desc, meta = "", actions = "") {
  return `<div class="topbar"><div><h1>${title}${meta ? ` <span class="meta">${meta}</span>` : ""}</h1><p class="lede">${desc}</p></div>${actions ? `<div class="actions">${actions}</div>` : ""}</div>`;
}
const cardHead = (title, sub = "", right = "") => `<div class="card-head"><div><h2>${title}</h2>${sub ? `<p class="card-sub">${sub}</p>` : ""}</div>${right}</div>`;
const sectionHead = (title, sub = "", right = "") => `<div class="section-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${right}</div>`;
function kpi(label, val, foot, prog, warn, tag = "data", tagText) {
  const p = prog != null ? Math.min(1, prog) : null;
  return `<section class="card kpi"><div class="label">${label} ${badge(tag, tagText || (tag === "data" ? "dataset" : "assumption"))}</div><div class="val">${val}</div><div class="foot">${foot}</div>${p != null ? `<div class="bar ${warn ? "warn" : p >= 1 ? "good" : ""}"><i style="width:${p * 100}%"></i></div>` : ""}</section>`;
}
function viewOverview() {
  const s = Engine.snapshot(App.asof), ins = Engine.insights(App.asof), camps = Engine.campaignFunnels(App.asof);
  const ser = Engine.series(App.asof, "day"), serW = Engine.series(App.asof, "week");
  const pg = s.confirmed_partnerships_goal, qg = s.qualified_brands_goal;
  const fest = s.days_to_event > 0 ? `${s.days_to_event} days to the fest` : s.days_to_event > -2 ? "Fest is on" : "Fest is over";
  return `
  ${topbar("Overview", "Headline numbers, progress against goal, the brand funnel and campaign results for the selected date.", `${dateFmt(ts(App.asof))} · ${fest}`)}
  ${askBar()}
  <div class="grid g3">
    ${kpi("Confirmed partners", `${s.confirmed_partnerships}<small> / ${pg ?? "–"}</small>`, pg != null ? (s.confirmed_partnerships >= pg ? "Goal met" : `${pg - s.confirmed_partnerships} short of goal`) : "No goal yet", pg ? s.confirmed_partnerships / pg : null, pg && s.confirmed_partnerships < pg)}
    ${kpi("Qualified brands", `${s.qualified_brands}<small> / ${qg ?? "–"}</small>`, qg != null ? (s.qualified_brands >= qg ? "Goal met" : `${qg - s.qualified_brands} short of goal`) : "", qg ? s.qualified_brands / qg : null, qg && s.qualified_brands < qg)}
    ${kpi("Confirmed value", inr(s.confirmed_value_inr), `${inr(s.confirmed_cash_value_inr)} cash · ${inr(s.confirmed_in_kind_value_inr)} in-kind`)}
    ${kpi("Cash collected", inr(s.cash_collected_inr), s.payments_recorded ? `${s.payments_recorded} payment(s) recorded · ${inr(s.outstanding_cash_inr)} still to collect` : `${inr(s.outstanding_cash_inr)} unverified`, s.confirmed_cash_value_inr ? s.cash_collected_inr / s.confirmed_cash_value_inr : null, true)}
    ${kpi("Open pipeline", inr(s.open_pipeline_value_inr), `${s.open_opportunities} deals · ${inr(s.weighted_pipeline_inr)} weighted`)}
    ${kpi("Projected finish", `${s.projected_partnerships}<small> partners</small>`, inr(s.projected_value_inr), null, false, "assumption", "weighted")}
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card">${cardHead("Partners vs goal")}
      ${Charts.line(ser, [
        { key: "confirmed_partnerships", color: "var(--accent)", label: "Confirmed partners", endLabel: true },
        { key: "partnerships_goal", color: "var(--bad)", dash: "5 4", label: "Partner goal (dated target)", step: true, width: 1.5 },
        { key: "qualified_brands", color: "#9a958a", label: "Qualified brands", width: 1.5 },
        { key: "qualified_goal", color: "#c9c3b4", dash: "2 3", label: "Qualified goal", step: true, width: 1.2 },
      ], { height: 240, marker: "2025-04-12" })}
    </div>
    <div class="card">${cardHead("Decision queue")}
      <ul class="insights">${ins.slice(0, 3).map((i) => `<li class="${i.level}">${esc(i.text)}</li>`).join("") || "<li>Nothing flagged.</li>"}</ul>
    </div>
  </div>
  <div class="grid g2e" style="margin-top:14px">
    <div class="card">${cardHead("Confirmed value over time", "Signed value, not cash")}
      ${Charts.line(ser, [{ key: "confirmed_value_inr", color: "var(--good)", label: "Confirmed value", endLabel: true }], { height: 230, width: 480, fmt: inr, marker: "2025-04-12" })}
    </div>
    <div class="card">${cardHead("Outreach activity per week", "All logged sponsor touches: emails, replies, meetings, intros")}
      ${Charts.line(serW, [{ key: "interactions", color: "var(--accent)", label: "Touches that week", endLabel: true }], { height: 230, width: 480, marker: "2025-04-12" })}
    </div>
  </div>
  <div class="card" style="margin-top:14px">${cardHead("Brand funnel")}
      ${Charts.funnel([
        { label: "Brands in research", value: s.brands_in_research }, { label: "Brands touched", value: s.brands_touched }, { label: "Brands responded", value: s.brands_responded },
        { label: "Had a meeting", value: s.brands_with_meeting }, { label: "Qualified", value: s.qualified_brands }, { label: "Confirmed", value: s.confirmed_partnerships },
      ])}
  </div>
  <div class="grid g2e" style="margin-top:14px">
    <div class="card">${cardHead("Confirmed value by campaign")}
      ${Charts.bars(camps.map((c) => ({ label: c.campaign_name, value: c.confirmed_value_inr })).sort((a, b) => b.value - a.value), inr, "var(--accent)")}
    </div>
    <div class="card">${cardHead("Open pipeline by campaign")}
      ${Charts.bars(camps.map((c) => ({ label: c.campaign_name, value: c.open_pipeline_value_inr })).sort((a, b) => b.value - a.value), inr, "#9a958a")}
    </div>
  </div>
  ${sectionHead("Campaign pulse", "", `<button class="btn ghost" onclick="location.hash='campaigns'">Open campaigns</button>`)}
  <div class="card tablewrap"><table><thead><tr><th>Campaign</th><th>Channel</th><th class="n">Brands</th><th class="n">Meetings</th><th class="n">Confirmed</th><th class="n">Value</th><th class="n">Win %</th><th>Decision</th></tr></thead><tbody>
    ${camps.map((c) => `<tr class="click" onclick="location.hash='campaigns'"><td><b>${esc(c.campaign_name)}</b></td><td class="small">${esc(c.channel)}</td><td class="n">${c.brands_touched}</td><td class="n">${c.brands_with_meeting}</td><td class="n">${c.confirmed}</td><td class="n">${inr(c.confirmed_value_inr)}</td><td class="n">${pct(c.win_rate)}</td><td>${flagPill(c.flag)}</td></tr>`).join("")}
  </tbody></table></div>`;
}

/* ---------------- Campaigns ---------------- */
function viewCampaigns() {
  const camps = Engine.campaignFunnels(App.asof);
  return `
  ${topbar("Campaigns", "Each sponsor outreach campaign with its funnel, results and a scale / fix / stop flag. Click a row for detail.", "", `<button class="btn primary" data-act="newCampaign">+ New campaign</button>`)}
  <div class="legend-row">${flagPill("Scale")}${flagPill("Fix")}${flagPill("Stop")}${flagPill("Watch")}<span class="muted">Hover a flag for the rule</span></div>
  <div class="card" style="margin-bottom:14px">${cardHead("Where each campaign leaks", "Two steps for each campaign: how many brands got to a meeting, and how many deals were confirmed. Tick marks show the rules: a meeting rate under 15% means stop; 50%+ meetings and 40%+ deals confirmed means scale.")}
    ${Charts.rates([...camps].sort((a, b) => FLAG_ORDER.indexOf(String(a.flag).split(" ")[0]) - FLAG_ORDER.indexOf(String(b.flag).split(" ")[0]) || (b.meeting_rate || 0) - (a.meeting_rate || 0)).map((c) => ({
      label: c.campaign_name, tag: flagPill(c.flag), color: FLAG_COLOR[String(c.flag).split(" ")[0]] || "#9a958a",
      rates: [
        { name: `Reached a meeting (${c.brands_with_meeting} of ${c.brands_touched} brands)`, v: c.meeting_rate, marks: [{ v: 0.15, label: "15% stop floor" }, { v: 0.5, label: "50% scale bar" }] },
        { name: `Deals confirmed (${c.confirmed} of ${c.opportunities})`, v: c.win_rate, marks: [{ v: 0.4, label: "40% scale bar" }] },
      ] })))}
  </div>
  <div class="card tablewrap"><table>
    <thead><tr><th>Campaign</th><th>Status</th><th class="n">Brands</th><th class="n">Responded</th><th class="n">Meetings</th><th class="n">Qualified</th><th class="n">Opps</th><th class="n">Confirmed</th><th class="n">Value</th><th class="n">Meeting %</th><th class="n">Win %</th><th>Bottleneck</th><th class="n">Spend</th><th class="n">₹/partner</th><th>Flag</th></tr></thead>
    <tbody>${camps.map((c) => `<tr class="click ${c._edited ? "app" : ""}" data-camp="${esc(c.sponsor_campaign_id)}">
      <td><b>${esc(c.campaign_name)}</b><div class="muted small">${esc(c.sponsor_campaign_id)} · ${esc(c.channel)} · ${esc(c.owner_name || "")}</div></td>
      <td>${esc(c.status)}</td><td class="n">${c.brands_touched}</td><td class="n">${c.brands_responded}</td><td class="n">${c.brands_with_meeting}</td><td class="n">${c.qualified_brands}</td>
      <td class="n">${c.opportunities}</td><td class="n">${c.confirmed}</td><td class="n">${inr(c.confirmed_value_inr)}</td><td class="n">${pct(c.meeting_rate)}</td><td class="n">${pct(c.win_rate)}</td>
      <td class="small">${esc(c.bottleneck || "–")}</td><td class="n">${c.spend_inr != null ? inr(c.spend_inr) : `<span class="muted">not set</span>`}</td><td class="n">${c.cost_per_partner_inr != null ? inr(c.cost_per_partner_inr) : "–"}</td>
      <td>${flagPill(c.flag)}</td></tr>`).join("")}</tbody></table>
  </div>
  <div id="campDetail" style="margin-top:14px"></div>`;
}
function campDetail(id) {
  const c = Engine.campaignFunnels(App.asof).find((x) => x.sponsor_campaign_id === id);
  if (!c) return "";
  const opps = Engine.oppsAt(App.asof).filter((o) => o.sponsor_campaign_id === id);
  return `<div class="card"><div class="row" style="margin-bottom:6px"><h2 style="margin:0">${esc(c.campaign_name)}</h2>${flagPill(c.flag)}<span class="spacer"></span>
    <button class="btn small" data-act="editCampaign" data-id="${esc(id)}">Edit</button>
    <button class="btn small" data-act="logActivity" data-camp="${esc(id)}">Log activity</button>
    <button class="btn small" data-act="newTask" data-camp="${esc(id)}">Add task</button>
    <button class="btn small" data-ask="Diagnose the ${esc(c.campaign_name)} campaign (${esc(id)}): where does it leak and what should we change?">Ask copilot</button></div>
    <div class="note">${esc(c.flag_reason)}</div>
    <div class="grid g2e"><div>${Charts.funnel([{ label: "Brands touched", value: c.brands_touched }, { label: "Responded", value: c.brands_responded }, { label: "Had a meeting", value: c.brands_with_meeting }, { label: "Qualified", value: c.qualified_brands }])}
      <div class="row" style="margin-top:10px">${[["Deals", c.opportunities], ["Won", c.confirmed], ["Lost", c.lost], ["Open", inr(c.open_pipeline_value_inr)], ["Days to win", c.median_days_to_confirm ?? "–"]].map(([l, v]) => `<div class="mini"><span>${l}</span><b>${v}</b></div>`).join("")}</div></div>
    <div class="tablewrap"><table><thead><tr><th>Opportunity</th><th>Stage</th><th class="n">Value</th><th class="n">Days in stage</th></tr></thead><tbody>
      ${opps.map((o) => `<tr class="click" data-opp="${esc(o.opportunity_id)}"><td>${esc(o.brand_name)} <span class="muted small">${esc(o.opportunity_id)}</span></td><td>${stPill(o.stage)}</td><td class="n">${inr(o.confirmed_value_inr || o.proposed_value_inr)}</td><td class="n">${o.days_in_stage}</td></tr>`).join("") || `<tr><td colspan="4" class="muted">No opportunities yet.</td></tr>`}
    </tbody></table></div></div></div>`;
}

/* ---------------- Pipeline ---------------- */
function viewPipeline() {
  const all = Engine.oppsAt(App.asof), f = App.f;
  let rows = all.filter((o) => (!f.stage || o.stage === f.stage) && (!f.camp || o.sponsor_campaign_id === f.camp) && (!f.owner || o.owner_name === f.owner) && (!f.q || `${o.brand_name} ${o.opportunity_id} ${o.opportunity_name}`.toLowerCase().includes(f.q.toLowerCase())));
  rows.sort((a, b) => { const x = a[f.sort], y = b[f.sort]; const c = typeof x === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? "")); return f.dir === "asc" ? c : -c; });
  const camps = Engine.campaignFunnels(App.asof);
  const owners = [...new Set(all.map((o) => o.owner_name).filter(Boolean))].sort();
  const byStage = Engine.STAGES.map((st) => { const r = all.filter((o) => o.stage === st); return { st, n: r.length, v: r.reduce((s, o) => s + (o.stage === "partner_confirmed" ? o.confirmed_value_inr : o.proposed_value_inr), 0) }; });
  const th = (k, l, n) => `<th class="sort ${n ? "n" : ""}" data-sort="${k}">${l}${f.sort === k ? (f.dir === "asc" ? " ↑" : " ↓") : ""}</th>`;
  return `
  ${topbar("Pipeline", "Every sponsorship deal by stage, with value, owner and cash received. Update stages and record payments here.", "", `<button class="btn primary" data-act="newOpp">+ New opportunity</button>`)}
  <div class="stage-tiles">${byStage.map((x) => `<div class="stage-tile ${f.stage === x.st ? "sel" : ""}" data-fstage="${x.st}">${stPill(x.st)}<div class="n">${x.n}</div><div class="card-sub">${inr(x.v)}</div></div>`).join("")}</div>
  <div class="row" style="margin-bottom:10px">
    <input class="search" id="fq" placeholder="Search brand or ID" value="${esc(f.q)}">
    <select class="f" id="fstage"><option value="">All stages</option>${Engine.STAGES.map((s) => `<option ${f.stage === s ? "selected" : ""} value="${s}">${STAGE_LABEL[s]}</option>`).join("")}</select>
    <select class="f" id="fcamp"><option value="">All campaigns</option>${camps.map((c) => `<option ${f.camp === c.sponsor_campaign_id ? "selected" : ""} value="${esc(c.sponsor_campaign_id)}">${esc(c.campaign_name)}</option>`).join("")}</select>
    <select class="f" id="fowner"><option value="">All owners</option>${owners.map((o) => `<option ${f.owner === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>
    <span class="muted small">${rows.length} of ${all.length}</span>
  </div>
  <div class="card tablewrap"><table><thead><tr>${th("brand_name", "Opportunity")}${th("campaign_name", "Campaign")}${th("stage", "Stage")}${th("proposed_value_inr", "Proposed", 1)}${th("confirmed_value_inr", "Confirmed", 1)}<th>Type</th>${th("days_in_stage", "Days in stage", 1)}${th("owner_name", "Owner")}${th("cash_collected_inr", "Cash in", 1)}<th></th></tr></thead>
  <tbody>${rows.map((o) => `<tr class="${o.edited_in_app ? "app" : ""}">
    <td class="click" data-opp="${esc(o.opportunity_id)}"><b>${esc(o.brand_name)}</b><div class="muted small">${esc(o.opportunity_id)} · ${esc(o.industry || "")}</div></td>
    <td class="small">${esc(o.campaign_name)}</td><td>${stPill(o.stage)}</td><td class="n">${inr(o.proposed_value_inr)}</td><td class="n">${o.confirmed_value_inr ? inr(o.confirmed_value_inr) : "–"}</td>
    <td class="small">${esc(o.support_type)}</td><td class="n">${o.days_in_stage}</td><td class="small">${esc(o.owner_name || "")}</td><td class="n">${o.cash_collected_inr ? inr(o.cash_collected_inr) : "–"}</td>
    <td style="white-space:nowrap"><button class="btn small" data-act="updateOpp" data-id="${esc(o.opportunity_id)}">Update</button> <button class="btn small" data-act="payment" data-id="${esc(o.opportunity_id)}" ${o.stage !== "partner_confirmed" ? "disabled title='Confirm the deal first'" : ""}>Payment</button></td></tr>`).join("")}</tbody></table>
</div>`;
}

/* ---------------- Brands ---------------- */
function viewBrands() {
  const all = Engine.brandsAt(App.asof), f = App.f;
  const rows = all.filter((b) => (!f.qual || b.qualification_status === f.qual) && (!f.bq || `${b.brand_name} ${b.brand_id} ${b.industry}`.toLowerCase().includes(f.bq.toLowerCase())));
  const counts = {}; all.forEach((b) => (counts[b.qualification_status] = (counts[b.qualification_status] || 0) + 1));
  return `${topbar("Brands", "All brands in research, their qualification status, outreach history and best deal stage.", `${all.length} brands`)}
  <div class="row" style="margin-bottom:10px"><input class="search" id="bq" placeholder="Search brand, ID, industry" value="${esc(f.bq)}">
  <select class="f" id="fqual"><option value="">All statuses</option>${[...QUAL, "not assessed"].map((q) => `<option ${f.qual === q ? "selected" : ""} value="${q}">${q} (${counts[q] || 0})</option>`).join("")}</select><span class="muted small">${rows.length} shown</span></div>
  <div class="card tablewrap"><table><thead><tr><th>Brand</th><th>Industry</th><th>Owner</th><th>Qualification</th><th class="n">Touches</th><th>Campaigns</th><th>Replied</th><th>Meeting</th><th>Best deal stage</th><th></th></tr></thead><tbody>
  ${rows.slice(0, 250).map((b) => `<tr><td class="click" data-brand="${esc(b.brand_id)}"><b>${esc(b.brand_name)}</b> <span class="muted small">${esc(b.brand_id)}</span></td><td class="small">${esc(b.industry)}</td><td class="small">${esc(b.owner_name)}</td>
    <td><span class="st ${esc(b.qualification_status)}">${esc(b.qualification_status)}</span></td><td class="n">${b.interactions}</td><td class="small">${esc(b.campaigns_touched)}</td><td>${b.responded ? "yes" : ""}</td><td>${b.had_meeting ? "yes" : ""}</td><td>${b.best_stage ? stPill(b.best_stage) : ""}</td>
    <td style="white-space:nowrap"><button class="btn small" data-act="qualify" data-id="${esc(b.brand_id)}">Qualify</button> <button class="btn small" data-act="logActivity" data-brand="${esc(b.brand_id)}">Log</button></td></tr>`).join("")}
  </tbody></table></div>`;
}

/* ---------------- Plan & tasks ---------------- */
function viewPlan() {
  const tasks = Engine.tables().tasks.sort((a, b) => String(a.due_date || "9").localeCompare(String(b.due_date || "9")));
  const decisions = Engine.tables().decisions;
  const camps = Engine.campaignFunnels(App.asof), s = Engine.snapshot(App.asof);
  const live = (b) => {
    if (b.live === "cash") return s.confirmed_cash_value_inr ? `Now: ${inr(s.cash_collected_inr)} collected of ${inr(s.confirmed_cash_value_inr)} confirmed cash (${pct(s.cash_collected_inr / s.confirmed_cash_value_inr)}).` : "";
    const ids = Array.isArray(b.live) ? b.live : [b.live];
    return ids.map((id) => camps.find((x) => x.sponsor_campaign_id === id)).filter(Boolean)
      .map((c) => `Now (${esc(c.campaign_name)}): meeting rate ${pct(c.meeting_rate)}, win rate ${pct(c.win_rate)}, ${c.confirmed} confirmed ${flagPill(c.flag)}`).join("<br>");
  };
  const m = PLAN.model;
  const tot = (rs, k) => rs.reduce((x, r) => x + r[k], 0);
  const F = PLAN.fest;
  return `${topbar("Plan & tasks", "Targets for the next fest, the ranked growth bets, the task board and the decision log.", `${esc(F.name)} · ${PLAN.city}`, `<button class="btn primary" data-act="newTask">+ Add task</button>`)}
  <div class="grid g4" style="margin-bottom:14px">
    ${kpi("Base target", inr(PLAN.target.base_cash_collected_inr), "Cash before the fest", null, false, "assumption", "target")}
    ${kpi("Stretch target", inr(PLAN.target.stretch_cash_collected_inr), `${PLAN.target.stretch_deals} deals · ${inr(PLAN.target.stretch_signed_value_inr)} signed`, null, false, "assumption", "target")}
    ${kpi("Open tasks", tasks.filter((k) => k.status !== "done").length, `${tasks.filter((k) => k.status === "doing").length} in progress`, null, false, "data", "live")}
    ${kpi("Overdue", tasks.filter((k) => k.status !== "done" && k.due_date && k.due_date < App.asof).length, "Not done, past due", null, false, "data", "live")}
  </div>
  <div class="grid g2e">
    <div class="card">${cardHead("Base-case model", "", badge("assumption", "model"))}<div class="tablewrap"><table><thead><tr><th>Package</th><th class="n">Price</th><th class="n">Prospects</th><th class="n">Meetings</th><th class="n">Proposals</th><th class="n">Signed</th><th class="n">Value</th></tr></thead><tbody>
      ${m.base.map((r) => `<tr><td>${esc(r.channel)}</td><td class="n">${inr(r.price_inr)}</td><td class="n">${r.prospects}</td><td class="n">${r.conversations}</td><td class="n">${r.proposals}</td><td class="n">${r.signed}</td><td class="n">${inr(r.value_inr)}</td></tr>`).join("")}
      <tr><td><b>Total</b></td><td></td><td class="n">${tot(m.base, "prospects")}</td><td class="n">${tot(m.base, "conversations")}</td><td class="n">${tot(m.base, "proposals")}</td><td class="n"><b>${tot(m.base, "signed")}</b></td><td class="n"><b>${inr(tot(m.base, "value_inr"))}</b></td></tr></tbody></table></div>
      <p class="small" style="margin:10px 0 0">→ <b>${inr(PLAN.target.base_model_cash_inr)}</b> cash collected after 88% cash share × 85% collection.</p>
      <details class="more"><summary>Assumptions</summary><ul class="dlist">${PLAN.assumptions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></details></div>
    <div class="card">${cardHead("The fest")}<ul class="dlist">${F.attractions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>
  </div>
  ${sectionHead(`${PLAN.bets.length} bets, ranked`, "Score = cash before the fest × confidence ÷ person-weeks of effort")}
  <div class="card" style="margin-bottom:14px">${Charts.bars(PLAN.bets.map((b) => ({ label: `${b.rank}. ${b.name}`, value: b.score })), (v) => v.toFixed(1), "var(--accent)")}</div>
  <div class="strategy-list">${PLAN.bets.map((b) => `<div class="bet"><div class="bet-top"><div class="rank">${b.rank}</div><div><div class="name">${esc(b.name)}</div><div class="card-sub" style="margin-top:3px">Signal: ${esc(b.signal)}</div>${b.team ? `<div class="card-sub">Team: ${esc(b.team)} · cost ${inr(b.cost_inr)} · weeks ${esc(b.weeks)}</div>` : ""}</div>${badge("assumption", b.call)}</div>
    <div class="thr"><div class="s"><b>Scale</b>${esc(b.scale)}</div><div class="c"><b>Change</b>${esc(b.change)}</div><div class="x"><b>Stop</b>${esc(b.stop)}</div></div>
    ${live(b) ? `<div class="note">${live(b)}</div>` : ""}<details class="more"><summary>Why</summary><p class="small">${esc(b.why)}</p><p class="card-sub">Score ${b.score} = ₹${b.cash_l}L × ${b.confidence} ÷ ${b.effort_pw} person-weeks · ${esc(b.evidence)}</p></details></div>`).join("")}</div>
  <div class="callout"><div><strong>Not doing</strong><p>${PLAN.deprioritize.map((d) => `<span title="${esc(d.why)}">${esc(d.name)}</span>`).join(" · ")}</p></div></div>
  ${sectionHead("Task board", "", `<button class="btn primary" data-act="newTask">+ Add task</button>`)}
  <div class="card tablewrap">
    <div class="tablewrap"><table><thead><tr><th>Task</th><th>Owner</th><th>Due</th><th>Status</th><th>Linked to</th><th>By</th><th></th></tr></thead><tbody>
    ${tasks.map((k) => `<tr class="app"><td><b>${esc(k.title)}</b>${k.notes ? `<div class="muted small">${esc(k.notes)}</div>` : ""}</td><td>${esc(k.owner_name || "")}</td><td class="mono small">${esc(k.due_date || "")}</td>
      <td><select class="f taskStatus" data-id="${esc(k.task_id)}">${["todo", "doing", "done"].map((x) => `<option ${k.status === x ? "selected" : ""}>${x}</option>`).join("")}</select></td>
      <td class="small">${esc([k.sponsor_campaign_id, k.opportunity_id].filter(Boolean).join(" · "))}</td><td class="small">${esc(k.created_by || "user")}</td>
      <td><button class="btn small" data-act="editTask" data-id="${esc(k.task_id)}">Edit</button></td></tr>`).join("") || `<tr><td colspan="7" class="muted">No tasks yet. Add one, or ask the copilot to propose some.</td></tr>`}
    </tbody></table></div></div>
  ${sectionHead("Decision log", "", `<button class="btn ghost" data-act="decision">+ Log a decision</button>`)}
  <div class="card"><ul class="dlist">${decisions.map((d) => `<li><span class="mono">${esc((d.decided_at || "").slice(0, 10))}</span> ${esc(d.text)}</li>`).join("") || `<li class="muted">Nothing logged yet.</li>`}</ul></div>`;
}

/* ---------------- Data & settings ---------------- */
function viewData() {
  const m = App.seed.meta, w = Engine.getWeights();
  const appRows = Store.rows;
  return `${topbar("Data & settings", "Where the data comes from, how it is cleaned, the assumptions you can change, and the log of app edits.")}
  <div class="grid g2e">
    <div class="card">${cardHead("The data", "", badge("data", "source"))}
      <p class="small muted">${m.history_start} → ${m.history_end}</p>
      <div class="tablewrap"><table><thead><tr><th>Table</th><th class="n">Source rows</th><th class="n">Duplicates removed</th><th class="n">Used</th></tr></thead><tbody>
      ${Object.entries(m.dedupe_report).map(([k, v]) => `<tr><td>${k}</td><td class="n">${v.source_rows}</td><td class="n">${v.duplicates_removed}</td><td class="n">${v.rows}</td></tr>`).join("")}</tbody></table></div>
      <details class="more"><summary>Rules applied</summary><ul class="dlist">
        <li>A selected date means the end of that day in India time. Nothing dated later is used.</li>
        <li>Deal stage and qualification histories are full-state versions. The latest version on or before the date wins, and versions are never added up.</li>
        <li>Import-retry duplicates (same ID, same content) are removed.</li>
        <li>Confirmed value is not cash. Cash collected only counts payments recorded here.</li>
        <li>Campaign attribution and sponsor-to-attendee links are associations, not proof of impact.</li></ul></details>
      <details class="more"><summary>What this data can't tell you</summary><ul class="dlist">
        <li>Whether money actually reached the bank (no receipts in the source).</li>
        <li>Campaign cost or ROI (no sponsor-campaign budgets or spend, unless you add them).</li>
        <li>Whether a sponsor activation caused extra visitors.</li>
        <li>Brand budgets, why a deal was lost (no loss reasons), or anything about real companies.</li></ul></details>
    </div>
    <div class="card">${cardHead("Assumptions you can change", "", badge("assumption", "editable"))}
      <p class="small muted">Win odds by stage</p>
      <div class="form two">${Engine.OPEN.map((st) => `<div><label>${STAGE_LABEL[st]}</label><input type="number" step="0.05" min="0" max="1" class="wt" data-st="${st}" value="${w[st]}"></div>`).join("")}</div>
      <div class="row" style="margin-top:8px"><button class="btn small" data-act="saveWeights">Save</button><button class="link" data-act="resetWeights">defaults</button></div>
      <h3 style="margin-top:18px">Workspace</h3>
      <p class="small muted">${Store.mode === "cloud" ? "Shared server" : "This browser"} · <span class="mono">${esc(Store.ws)}</span> · ${appRows.length} change(s)</p>
      <div class="row"><button class="btn small" data-act="sandbox">Open a private sandbox</button>${Store.ws !== "demo" ? `<button class="btn small" data-act="demoWs">Back to shared demo</button>` : ""}
        <button class="btn small danger" data-act="reset">Reset to original data</button><button class="btn small" data-act="export">Download changes (JSON)</button></div>
      <h3 style="margin-top:18px">Change log</h3>
      <div class="tablewrap" style="max-height:300px;overflow:auto"><table><thead><tr><th>When</th><th>Table</th><th>What</th></tr></thead><tbody>
      ${[...appRows].reverse().slice(0, 100).map((r) => `<tr><td class="mono small">${esc(String(r.created_at || "").slice(0, 16).replace("T", " "))}</td><td class="small">${esc(r.table_name)}</td><td class="small">${esc(describe(r))}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">No changes yet.</td></tr>`}
      </tbody></table></div></div>
  </div>`;
}
function describe(r) {
  const d = r.data || {};
  switch (r.table_name) {
    case "opportunity_history": return `${d.opportunity_id} → ${d.stage} (${inr(d.confirmed_value_inr || d.proposed_value_inr)}) effective ${String(d.effective_at).slice(0, 10)}`;
    case "payments": return `${inr(d.amount_inr)} received for ${d.opportunity_id} on ${String(d.received_at).slice(0, 10)}`;
    case "tasks": return `${d.title} [${d.status}]`;
    case "campaign_plans": return `${d.campaign_name || d.sponsor_campaign_id}: status ${d.status}, budget ${inr(d.budget_inr)}, spend ${inr(d.spend_inr)}`;
    case "interactions": return `${d.brand_name}: ${d.event_type} via ${d.campaign_name}`;
    case "qualification_history": return `${d.brand_name} → ${d.qualification_status}`;
    case "opportunities": return `New opportunity ${d.opportunity_id} for ${d.brand_name}`;
    case "decisions": return d.text;
    default: return JSON.stringify(d).slice(0, 80);
  }
}

/* ---------------- events ---------------- */
function bind() {
  $$("[data-act]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); act(b.dataset.act, b.dataset); }));
  $$("[data-ask]").forEach((b) => b.addEventListener("click", () => window.Copilot && Copilot.ask(b.dataset.ask)));
  const ab = $("#askbar"); if (ab) ab.addEventListener("submit", (e) => { e.preventDefault(); const v = $("#askIn").value.trim(); if (!window.Copilot) return; if (v) Copilot.ask(v); else Copilot.open(); });
  $$("tr[data-camp]").forEach((tr) => tr.addEventListener("click", () => { $("#campDetail").innerHTML = campDetail(tr.dataset.camp); bind(); $("#campDetail").scrollIntoView({ behavior: "smooth" }); }));
  $$("[data-opp]").forEach((el) => el.addEventListener("click", () => showBrand(Engine.oppsAt(App.asof).find((o) => o.opportunity_id === el.dataset.opp)?.brand_id)));
  $$("[data-brand]").forEach((el) => el.addEventListener("click", () => showBrand(el.dataset.brand)));
  $$("[data-fstage]").forEach((el) => el.addEventListener("click", () => { App.f.stage = App.f.stage === el.dataset.fstage ? "" : el.dataset.fstage; render(); }));
  $$("th[data-sort]").forEach((th) => th.addEventListener("click", () => { const k = th.dataset.sort; App.f.dir = App.f.sort === k && App.f.dir === "desc" ? "asc" : "desc"; App.f.sort = k; render(); }));
  const on = (id, k, ev = "change") => { const el = $(id); if (el) el.addEventListener(ev, () => { App.f[k] = el.value; render(); if (ev === "input") { const n = $(id); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); };
  on("#fstage", "stage"); on("#fcamp", "camp"); on("#fowner", "owner"); on("#fq", "q", "input"); on("#fqual", "qual"); on("#bq", "bq", "input");
  $$(".taskStatus").forEach((s) => s.addEventListener("change", async () => { const k = Engine.tables().tasks.find((x) => x.task_id === s.dataset.id); await Actions.saveTask({ ...stripU(k), status: s.value }); }));
}
const stripU = (o) => { const r = {}; for (const k in o) if (!k.startsWith("_")) r[k] = o[k]; return r; };

/* ---------------- modal forms ---------------- */
function modal(html) { $("#sheet").innerHTML = html; $("#modal").hidden = false; const first = $("#sheet input, #sheet select, #sheet textarea"); if (first) first.focus(); }
function closeModal() { $("#modal").hidden = true; }
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

function field(name, label, type = "text", val = "", opts) {
  if (type === "select") return `<label>${label}</label><select name="${name}">${opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val ?? "") ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
  if (type === "textarea") return `<label>${label}</label><textarea name="${name}" rows="2">${esc(val)}</textarea>`;
  return `<label>${label}</label><input name="${name}" type="${type}" value="${esc(val ?? "")}" ${type === "number" ? 'step="1000" min="0"' : ""}>`;
}
function form(title, body, onSave, sub = "") {
  modal(`<form class="form" id="mform"><h2>${title}</h2>${sub ? `<p class="small muted">${sub}</p>` : ""}${body}<div class="actions"><button type="button" class="btn" id="mcancel">Cancel</button><button class="btn primary">Save</button></div></form>`);
  $("#mcancel").onclick = closeModal;
  $("#mform").onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    try { const err = await onSave(data); if (err) { toast(err); return; } closeModal(); } catch (x) { toast("Couldn't save: " + x.message); }
  };
}
const campOpts = () => Engine.campaignFunnels(App.asof).map((c) => [c.sponsor_campaign_id, c.campaign_name]);
const ownerOpts = () => ["", ...new Set(Engine.tables().brands.map((b) => b.owner_name).concat(Engine.oppsAt(App.asof).map((o) => o.owner_name)).filter(Boolean))];

function act(a, d) {
  const T = Engine.tables();
  if (a === "updateOpp") {
    const o = Engine.oppsAt(App.asof).find((x) => x.opportunity_id === d.id);
    form(`Update ${esc(o.brand_name)}`, field("stage", "Stage", "select", o.stage, Engine.STAGES.map((s) => [s, STAGE_LABEL[s]])) +
      `<div class="two">${field("proposed_value_inr", "Proposed value (₹)", "number", o.proposed_value_inr)}${field("confirmed_value_inr", "Confirmed value (₹, only if confirmed)", "number", o.confirmed_value_inr || "")}</div>` +
      `<div class="two">${field("effective_date", "Effective date", "date", App.asof)}${field("owner_name", "Owner", "select", o.owner_name, ownerOpts())}</div>` + field("note", "Note (optional)", "textarea"),
      (v) => Actions.updateOpportunity({ opportunity_id: o.opportunity_id, ...v }), `Current: ${STAGE_LABEL[o.stage]}, since ${dateFmt(o.stage_since)}. This adds a new dated version; earlier dates are unchanged.`);
  }
  if (a === "payment") {
    const o = Engine.oppsAt(App.asof).find((x) => x.opportunity_id === d.id);
    form(`Record payment: ${esc(o.brand_name)}`, `<div class="two">${field("amount_inr", "Amount received (₹)", "number", Math.max(0, o.confirmed_value_inr - o.cash_collected_inr))}${field("received_date", "Received on", "date", App.asof)}</div>` + field("note", "Reference / note", "text"),
      (v) => Actions.recordPayment({ opportunity_id: o.opportunity_id, ...v }), `Confirmed ${inr(o.confirmed_value_inr)} (${o.support_type}); collected so far ${inr(o.cash_collected_inr)}.`);
  }
  if (a === "newOpp") {
    form("New opportunity", field("brand_id", "Brand", "select", "", T.brands.map((b) => [b.brand_id, `${b.brand_name} (${b.brand_id})`]).sort((x, y) => x[1].localeCompare(y[1]))) + field("sponsor_campaign_id", "Source campaign", "select", "", campOpts()) +
      `<div class="two">${field("support_type", "Type", "select", "cash", ["cash", "in_kind"])}${field("proposed_value_inr", "Proposed value (₹)", "number", 90000)}</div><div class="two">${field("stage", "Stage", "select", "prospecting", Engine.OPEN)}${field("effective_date", "Created on", "date", App.asof)}</div>`,
      (v) => Actions.createOpportunity(v));
  }
  if (a === "newCampaign" || a === "editCampaign") {
    const c = a === "editCampaign" ? Engine.campaignFunnels(App.asof).find((x) => x.sponsor_campaign_id === d.id) : { status: "active", channel: "introduction" };
    form(a === "newCampaign" ? "New campaign" : `Edit ${esc(c.campaign_name)}`, field("campaign_name", "Name", "text", c.campaign_name || "") +
      `<div class="two">${field("channel", "Channel", "select", c.channel, ["email", "linkedin", "introduction", "web_inbound", "referral", "renewal", "events", "other"])}${field("status", "Status", "select", c.status, ["planned", "active", "paused", "stopped"])}</div>` +
      `<div class="two">${field("budget_inr", "Budget (₹)", "number", c.budget_inr ?? "")}${field("spend_inr", "Spend so far (₹)", "number", c.spend_inr ?? "")}</div>` +
      field("owner_name", "Owner", "select", c.owner_name || "", ownerOpts()) + field("objective", "Objective / hypothesis", "textarea", c.objective || "") + field("notes", "Notes", "textarea", c.notes || ""),
      (v) => Actions.saveCampaign({ sponsor_campaign_id: c.sponsor_campaign_id, ...v }));
  }
  if (a === "logActivity") {
    const brands = T.brands.map((b) => [b.brand_id, `${b.brand_name} (${b.brand_id})`]).sort((x, y) => x[1].localeCompare(y[1]));
    form("Log outreach activity", field("brand_id", "Brand", "select", d.brand || "", brands) + field("sponsor_campaign_id", "Campaign", "select", d.camp || "", campOpts()) +
      `<div class="two">${field("event_type", "What happened", "select", "outreach_sent", EVENT_TYPES)}${field("outcome", "Outcome", "select", "sent", Object.values(OUTCOME_FOR).flat())}</div>` + field("occurred_date", "Date", "date", App.asof),
      (v) => Actions.logInteraction(v), "Adds an actual interaction. It shows in funnels from that date on.");
    const et = $("#mform [name=event_type]"), oc = $("#mform [name=outcome]");
    et.onchange = () => { oc.innerHTML = OUTCOME_FOR[et.value].map((o) => `<option>${o}</option>`).join(""); };
  }
  if (a === "qualify") {
    const b = Engine.brandsAt(App.asof).find((x) => x.brand_id === d.id);
    form(`Qualification: ${esc(b.brand_name)}`, field("qualification_status", "Status", "select", b.qualification_status, QUAL) + field("reason", "Reason", "text", "") + field("sponsor_campaign_id", "Source campaign", "select", "", campOpts()) + field("effective_date", "Effective date", "date", App.asof),
      (v) => Actions.setQualification({ brand_id: b.brand_id, ...v }), `Now: ${b.qualification_status}.`);
  }
  if (a === "newTask" || a === "editTask") {
    const k = a === "editTask" ? T.tasks.find((x) => x.task_id === d.id) : { status: "todo", sponsor_campaign_id: d.camp || "" };
    form(a === "newTask" ? "New task" : "Edit task", field("title", "Task", "text", k.title || "") + `<div class="two">${field("owner_name", "Owner", "select", k.owner_name || "", ownerOpts())}${field("due_date", "Due", "date", k.due_date || App.asof)}</div>` +
      `<div class="two">${field("status", "Status", "select", k.status, ["todo", "doing", "done"])}${field("sponsor_campaign_id", "Campaign (optional)", "select", k.sponsor_campaign_id || "", [["", "–"], ...campOpts()])}</div>` +
      field("opportunity_id", "Opportunity ID (optional)", "text", k.opportunity_id || "") + field("notes", "Notes", "textarea", k.notes || "") + (a === "editTask" ? `<label><input type="checkbox" name="deleted" value="1" style="width:auto"> Delete this task</label>` : ""),
      (v) => Actions.saveTask({ ...(k.task_id ? stripU(k) : {}), ...v, deleted: !!v.deleted, created_by: k.created_by || "user" }));
  }
  if (a === "decision") form("Log a decision", field("text", "Decision and why", "textarea"), (v) => Actions.logDecision(v));
  if (a === "saveWeights") { const w = {}; $$(".wt").forEach((i) => (w[i.dataset.st] = Math.max(0, Math.min(1, Number(i.value) || 0)))); localStorage.setItem("risa_weights", JSON.stringify(w)); Engine.setWeights(w); toast("Assumptions saved (this browser)"); render(); }
  if (a === "resetWeights") { localStorage.removeItem("risa_weights"); Engine.setWeights(null); render(); }
  if (a === "sandbox") Store.setWorkspace("sb-" + Math.random().toString(36).slice(2, 8));
  if (a === "demoWs") Store.setWorkspace("demo");
  if (a === "reset") {
    modal(`<h2>Reset to original data?</h2><p>This deletes the ${Store.rows.length} change(s) in workspace <b>${esc(Store.ws)}</b> (stages, payments, tasks, campaign edits). The original dataset is never touched.</p><div class="form"><div class="actions"><button class="btn" id="mcancel">Cancel</button><button class="btn danger" id="mok">Reset</button></div></div>`);
    $("#mcancel").onclick = closeModal;
    $("#mok").onclick = async () => { await Store.reset(); Engine.setApp([]); closeModal(); toast("Back to the original data"); render(); };
  }
  if (a === "export") { const blob = new Blob([JSON.stringify(Store.rows, null, 1)], { type: "application/json" }); const u = URL.createObjectURL(blob); const l = document.createElement("a"); l.href = u; l.download = `risa-changes-${Store.ws}.json`; l.click(); }
}

function showBrand(id) {
  if (!id) return;
  const e = Engine.entity(App.asof, id);
  if (e.type !== "brand") return;
  const b = e.brand;
  modal(`<div class="row"><h2 style="margin:0">${esc(b.brand_name)}</h2><span class="muted">${esc(b.brand_id)} · ${esc(b.industry)} · owner ${esc(b.owner_name)}</span><span class="spacer"></span><button class="x" onclick="closeModal()">×</button></div>
    <p class="small">Qualification: <b>${esc(b.qualification_status)}</b>${b.qualification_reason ? ` · ${esc(b.qualification_reason)}` : ""}</p>
    <h3>Opportunities</h3>${e.opportunities.map((o) => `<div class="row small" style="margin-bottom:4px">${stPill(o.stage)} <b>${esc(o.opportunity_id)}</b> ${inr(o.confirmed_value_inr || o.proposed_value_inr)} · ${esc(o.support_type)} · ${esc(o.campaign_name)} · ${o.days_in_stage} days in stage <button class="btn small" onclick="closeModal();act('updateOpp',{id:'${esc(o.opportunity_id)}'})">Update</button></div>`).join("") || `<p class="muted small">None.</p>`}
    <h3 style="margin-top:10px">Timeline (up to ${dateFmt(ts(App.asof))})</h3>
    <table><tbody>${[
      ...e.interactions.map((i) => ({ at: i.occurred_at, t: `${i.event_type.replace(/_/g, " ")} (${i.outcome}) · ${i.contact} · ${i.campaign}` })),
      ...e.opportunity_history.map((h) => ({ at: h.effective_at, t: `<b>${h.opportunity_id} → ${STAGE_LABEL[h.stage] || h.stage}</b> ${inr(h.confirmed_value_inr || h.proposed_value_inr)}${h.source === "app" ? " (app)" : ""}` })),
      ...e.qualification_history.map((h) => ({ at: h.effective_at, t: `qualification: <b>${h.status}</b>` })),
      ...e.payments.map((p) => ({ at: p.received_at, t: `<b>payment ${inr(p.amount_inr)}</b>` })),
    ].sort((x, y) => Date.parse(x.at) - Date.parse(y.at)).map((r) => `<tr><td class="mono small" style="white-space:nowrap">${dateFmt(r.at)}</td><td class="small">${r.t}</td></tr>`).join("")}</tbody></table>`);
}

/* ---------------- actions (used by forms and by the copilot after confirmation) ---------------- */
const Actions = {
  async _save(rows, msg) { await Store.put(rows); Engine.setApp(Store.rows); render(); if (msg) toast(msg); },
  async updateOpportunity(v) {
    const o = Engine.oppsAt(v.effective_date || App.asof).find((x) => x.opportunity_id === v.opportunity_id) || Engine.oppsAt(App.seed.meta.history_end).find((x) => x.opportunity_id === v.opportunity_id);
    if (!o) return `No opportunity ${v.opportunity_id} exists on that date.`;
    if (!Engine.STAGES.includes(v.stage)) return `Unknown stage ${v.stage}`;
    const confirmed = v.stage === "partner_confirmed" ? Number(v.confirmed_value_inr || v.proposed_value_inr || o.proposed_value_inr) : 0;
    const owner = v.owner_name || o.owner_name;
    const ownerId = (Engine.oppsAt(App.seed.meta.history_end).find((x) => x.owner_name === owner) || {}).owner_id || o.owner_id;
    const data = { history_id: Store.newId("OHA"), opportunity_id: o.opportunity_id, opportunity_name: o.opportunity_name, brand_id: o.brand_id, brand_name: o.brand_name, stage: v.stage,
      proposed_value_inr: Number(v.proposed_value_inr ?? o.proposed_value_inr) || 0, confirmed_value_inr: confirmed, owner_name: owner, owner_id: ownerId,
      effective_at: ts(v.effective_date || App.asof), note: v.note || "" };
    await this._save([{ table_name: "opportunity_history", id: data.history_id, data }], `${o.brand_name} → ${STAGE_LABEL[v.stage]}`);
    return null;
  },
  async recordPayment(v) {
    const amt = Number(v.amount_inr);
    if (!(amt > 0)) return "Enter an amount above zero.";
    const o = Engine.oppsAt(v.received_date || App.asof).find((x) => x.opportunity_id === v.opportunity_id);
    if (!o) return `Opportunity ${v.opportunity_id} doesn't exist on that date.`;
    if (o.stage !== "partner_confirmed") return `${o.brand_name} isn't confirmed on that date (stage: ${o.stage}).`;
    const data = { payment_id: Store.newId("PAY"), opportunity_id: o.opportunity_id, brand_id: o.brand_id, brand_name: o.brand_name, amount_inr: amt, received_at: ts(v.received_date || App.asof, "18:00:00"), note: v.note || "" };
    await this._save([{ table_name: "payments", id: data.payment_id, data }], `Payment ${inr(amt)} recorded`);
    return null;
  },
  async createOpportunity(v) {
    const b = Engine.tables().brandById.get(v.brand_id);
    if (!b) return "Pick a brand.";
    const id = Store.newId("OA");
    const created = ts(v.effective_date || App.asof, "09:00:00");
    const c = Engine.tables().campById.get(v.sponsor_campaign_id) || {};
    const opp = { opportunity_id: id, opportunity_name: `${b.brand_name} festival partnership`, brand_id: b.brand_id, brand_name: b.brand_name, originating_campaign_name: c.campaign_name, sponsor_campaign_id: v.sponsor_campaign_id, support_type: v.support_type || "cash", created_at: created };
    const hist = { history_id: Store.newId("OHA"), opportunity_id: id, opportunity_name: opp.opportunity_name, brand_id: b.brand_id, brand_name: b.brand_name, stage: v.stage || "prospecting", proposed_value_inr: Number(v.proposed_value_inr) || 0, confirmed_value_inr: 0, owner_name: b.owner_name, owner_id: b.owner_id, effective_at: created };
    await this._save([{ table_name: "opportunities", id, data: opp }, { table_name: "opportunity_history", id: hist.history_id, data: hist }], `Opportunity created for ${b.brand_name}`);
    return null;
  },
  async saveCampaign(v) {
    if (!v.campaign_name) return "Give the campaign a name.";
    const id = v.sponsor_campaign_id || Store.newId("SCA");
    const data = { sponsor_campaign_id: id, campaign_name: v.campaign_name, channel: v.channel, status: v.status || "active", owner_name: v.owner_name || "", objective: v.objective || "", notes: v.notes || "",
      budget_inr: v.budget_inr === "" || v.budget_inr == null ? null : Number(v.budget_inr), spend_inr: v.spend_inr === "" || v.spend_inr == null ? null : Number(v.spend_inr), updated_at: new Date().toISOString() };
    await this._save([{ table_name: "campaign_plans", id: Store.newId("CP"), data }], `Campaign "${v.campaign_name}" saved`);
    return null;
  },
  async logInteraction(v) {
    const b = Engine.tables().brandById.get(v.brand_id), c = Engine.tables().campById.get(v.sponsor_campaign_id);
    if (!b || !c) return "Pick a brand and a campaign.";
    const contact = Engine.tables().contacts.find((x) => x.brand_id === b.brand_id) || {};
    const id = Store.newId("SIA");
    const root = ["outreach_sent", "introduction_received", "web_inbound"].includes(v.event_type);
    const data = { interaction_id: id, attempt_id: root ? id : Store.newId("SAA"), origin_interaction_id: root ? null : id, brand_id: b.brand_id, brand_name: b.brand_name, contact_id: contact.contact_id, contact_name: contact.contact_name,
      sponsor_campaign_id: c.sponsor_campaign_id, campaign_name: c.campaign_name, channel: c.channel, event_type: v.event_type, outcome: v.outcome, occurred_at: ts(v.occurred_date || App.asof, "12:00:00"), owner_id: b.owner_id, summary: "Logged in the Growth Center." };
    await this._save([{ table_name: "interactions", id, data }], `Logged ${v.event_type.replace(/_/g, " ")} for ${b.brand_name}`);
    return null;
  },
  async setQualification(v) {
    const b = Engine.tables().brandById.get(v.brand_id); const c = Engine.tables().campById.get(v.sponsor_campaign_id) || {};
    if (!QUAL.includes(v.qualification_status)) return "Unknown status";
    const data = { history_id: Store.newId("BQA"), brand_id: b.brand_id, brand_name: b.brand_name, qualification_status: v.qualification_status, reason: v.reason || "Updated in the Growth Center.", source_campaign_name: c.campaign_name || null, sponsor_campaign_id: v.sponsor_campaign_id || null, effective_at: ts(v.effective_date || App.asof) };
    await this._save([{ table_name: "qualification_history", id: data.history_id, data }], `${b.brand_name} → ${v.qualification_status}`);
    return null;
  },
  async saveTask(v) {
    if (!v.title) return "Give the task a title.";
    const data = { task_id: v.task_id || Store.newId("T"), title: v.title, owner_name: v.owner_name || "", due_date: v.due_date || "", status: v.status || "todo", sponsor_campaign_id: v.sponsor_campaign_id || "", opportunity_id: v.opportunity_id || "", notes: v.notes || "", created_by: v.created_by || "user", deleted: !!v.deleted, updated_at: new Date().toISOString() };
    await this._save([{ table_name: "tasks", id: Store.newId("TV"), data }], v.deleted ? "Task deleted" : `Task saved: ${v.title}`);
    return null;
  },
  async logDecision(v) {
    if (!v.text) return "Write the decision.";
    const data = { decision_id: Store.newId("D"), text: v.text, decided_at: new Date().toISOString(), as_of: App.asof };
    await this._save([{ table_name: "decisions", id: data.decision_id, data }], "Decision logged");
    return null;
  },
};
window.Actions = Actions; window.act = act; window.closeModal = closeModal;
document.addEventListener("DOMContentLoaded", boot);
