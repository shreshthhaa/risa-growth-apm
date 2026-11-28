/* RISA Growth Center: analytics engine.
   One engine feeds the dashboard and the AI copilot, so their numbers always match.
   Rules from the source pack:
   - a selected date means the end of that day in India time (23:59:59 IST);
   - histories are full-state versions: take the latest version at or before the cutoff, never sum versions;
   - nothing after the cutoff may leak into a snapshot;
   - confirmed value is not cash; cash collected comes only from payments recorded in this app. */
const Engine = (() => {
  let SEED = null;
  let APP = [];          // rows added in the app: {table_name, id, data, created_at}
  let INCLUDE_APP = true;
  let cache = new Map();

  const STAGES = ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn"];
  const OPEN = ["prospecting", "contacted", "proposal_sent", "negotiating"];
  // ASSUMPTION (editable in Settings): chance an open deal at this stage ends confirmed. Used only for "weighted pipeline".
  const DEFAULT_WEIGHTS = { prospecting: 0.05, contacted: 0.10, proposal_sent: 0.25, negotiating: 0.50 };
  let WEIGHTS = { ...DEFAULT_WEIGHTS };

  const t = (s) => (s ? Date.parse(s) : NaN);
  const cutoff = (asof) => Date.parse(`${asof}T23:59:59.999+05:30`);
  const dayStr = (ms) => new Date(ms + 5.5 * 3600e3).toISOString().slice(0, 10);
  const uniq = (a) => [...new Set(a)];
  const sum = (a, f = (x) => x) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const ratio = (a, b) => (b > 0 ? a / b : null);

  function load(seed, appRows) { SEED = seed; APP = appRows || []; cache.clear(); }
  function setApp(rows) { APP = rows || []; cache.clear(); }
  function setIncludeApp(v) { INCLUDE_APP = !!v; cache.clear(); }
  function setWeights(w) { WEIGHTS = { ...DEFAULT_WEIGHTS, ...(w || {}) }; cache.clear(); }
  const meta = () => SEED.meta;

  // ---------- merged tables (source + app rows) ----------
  function appRows(table) {
    if (!INCLUDE_APP) return [];
    return APP.filter((r) => r.table_name === table).map((r) => ({ ...r.data, _source: "app", _id: r.id, _created_at: r.created_at }));
  }
  function tables() {
    if (cache.has("tables")) return cache.get("tables");
    const s = SEED.tables;
    const src = (rows) => rows.map((r, i) => ({ ...r, _source: "source", _ord: i }));
    const T = {
      brands: [...src(s.brands), ...appRows("brands")],
      contacts: [...src(s.contacts), ...appRows("contacts")],
      interactions: [...src(s.interactions), ...appRows("interactions")],
      qualification_history: [...src(s.qualification_history), ...appRows("qualification_history").map((r, i) => ({ ...r, _ord: 1e6 + i }))],
      opportunities: [...src(s.opportunities), ...appRows("opportunities")],
      opportunity_history: [...src(s.opportunity_history), ...appRows("opportunity_history").map((r, i) => ({ ...r, _ord: 1e6 + i }))],
      activations: src(s.activations),
      attendee_campaigns: src(s.attendee_campaigns || SEED.attendee_campaigns || []),
      payments: appRows("payments"),
      tasks: latestById(appRows("tasks"), "task_id"),
      decisions: appRows("decisions"),
    };
    // Campaigns: source rows, plus app edits (budget, spend, status, notes) and new campaigns.
    const plans = latestById(appRows("campaign_plans"), "sponsor_campaign_id");
    const camps = src(s.campaigns).map((c) => ({ ...c, status: "active", budget_inr: null, spend_inr: null, notes: "" }));
    for (const p of plans) {
      const i = camps.findIndex((c) => c.sponsor_campaign_id === p.sponsor_campaign_id);
      if (i >= 0) camps[i] = { ...camps[i], ...stripMeta(p), _edited: true };
      else camps.push({ status: "active", channel: "other", ...stripMeta(p), _source: "app" });
    }
    T.campaigns = camps;
    T.brandById = new Map(T.brands.map((b) => [b.brand_id, b]));
    T.campById = new Map(T.campaigns.map((c) => [c.sponsor_campaign_id, c]));
    T.oppById = new Map(T.opportunities.map((o) => [o.opportunity_id, o]));
    T.contactById = new Map(T.contacts.map((c) => [c.contact_id, c]));
    cache.set("tables", T);
    return T;
  }
  function stripMeta(o) { const r = {}; for (const k in o) if (!k.startsWith("_")) r[k] = o[k]; return r; }
  // For edited app records (tasks, plans) the newest row per id wins.
  function latestById(rows, key) {
    const m = new Map();
    for (const r of rows) { const p = m.get(r[key]); if (!p || (r.updated_at || r._created_at || "") >= (p.updated_at || p._created_at || "")) m.set(r[key], r); }
    return [...m.values()].filter((r) => !r.deleted);
  }

  // Latest full-state version per key at or before cutoff.
  function latestAt(rows, key, cut) {
    const m = new Map();
    for (const r of rows) {
      const e = t(r.effective_at);
      if (!(e <= cut)) continue;
      const p = m.get(r[key]);
      if (!p || e > t(p.effective_at) || (e === t(p.effective_at) && (r._ord || 0) > (p._ord || 0))) m.set(r[key], r);
    }
    return m;
  }

  function targetAt(cut) {
    const ts = SEED.targets.filter((x) => t(x.effective_at) <= cut).sort((a, b) => t(a.effective_at) - t(b.effective_at));
    return ts.length ? ts[ts.length - 1] : null;
  }

  // ---------- opportunities as of cutoff ----------
  function oppsAt(asof) {
    const key = "opps" + asof;
    if (cache.has(key)) return cache.get(key);
    const cut = cutoff(asof), T = tables();
    const hist = T.opportunity_history.filter((h) => t(h.effective_at) <= cut).sort((a, b) => t(a.effective_at) - t(b.effective_at) || (a._ord || 0) - (b._ord || 0));
    const byOpp = new Map();
    for (const h of hist) { if (!byOpp.has(h.opportunity_id)) byOpp.set(h.opportunity_id, []); byOpp.get(h.opportunity_id).push(h); }
    const pays = T.payments.filter((p) => t(p.received_at) <= cut);
    const out = [];
    for (const o of T.opportunities) {
      if (!(t(o.created_at) <= cut)) continue;
      const vs = byOpp.get(o.opportunity_id) || [];
      const last = vs[vs.length - 1];
      let since = last ? last.effective_at : o.created_at;
      for (let i = vs.length - 1; i >= 0 && vs[i].stage === (last && last.stage); i--) since = vs[i].effective_at;
      const brand = T.brandById.get(o.brand_id) || {};
      const camp = T.campById.get(o.sponsor_campaign_id) || {};
      const stage = last ? last.stage : "prospecting";
      const confirmed = stage === "partner_confirmed" ? Number(last.confirmed_value_inr) || 0 : 0;
      const collected = sum(pays.filter((p) => p.opportunity_id === o.opportunity_id), (p) => p.amount_inr);
      const firstConfirmed = vs.find((v) => v.stage === "partner_confirmed");
      out.push({
        opportunity_id: o.opportunity_id, opportunity_name: o.opportunity_name, brand_id: o.brand_id, brand_name: brand.brand_name || o.brand_name,
        industry: brand.industry || null, sponsor_campaign_id: o.sponsor_campaign_id, campaign_name: camp.campaign_name || o.originating_campaign_name,
        channel: camp.channel || null, support_type: o.support_type, created_at: o.created_at, stage,
        proposed_value_inr: last ? Number(last.proposed_value_inr) || 0 : 0, confirmed_value_inr: confirmed,
        owner_id: last ? last.owner_id : null, owner_name: last ? last.owner_name : null,
        stage_since: since, days_in_stage: Math.max(0, Math.floor((cut - t(since)) / 864e5)),
        versions: vs.length, last_change_at: last ? last.effective_at : null,
        confirmed_at: stage === "partner_confirmed" && firstConfirmed ? firstConfirmed.effective_at : null,
        days_to_confirm: stage === "partner_confirmed" && firstConfirmed ? Math.round((t(firstConfirmed.effective_at) - t(o.created_at)) / 864e5) : null,
        cash_collected_inr: collected,
        outstanding_cash_inr: stage === "partner_confirmed" && o.support_type === "cash" ? Math.max(0, confirmed - collected) : 0,
        is_open: OPEN.includes(stage), edited_in_app: vs.some((v) => v._source === "app") || o._source === "app",
      });
    }
    cache.set(key, out);
    return out;
  }

  function interactionsAt(asof) {
    const cut = cutoff(asof);
    return tables().interactions.filter((i) => t(i.occurred_at) <= cut);
  }

  function qualAt(asof) {
    const key = "qual" + asof;
    if (cache.has(key)) return cache.get(key);
    const m = latestAt(tables().qualification_history, "brand_id", cutoff(asof));
    cache.set(key, m);
    return m;
  }

  // ---------- headline snapshot ----------
  function snapshot(asof) {
    const key = "snap" + asof;
    if (cache.has(key)) return cache.get(key);
    const cut = cutoff(asof), T = tables();
    const opps = oppsAt(asof), ints = interactionsAt(asof), qual = qualAt(asof);
    const target = targetAt(cut);
    const conf = opps.filter((o) => o.stage === "partner_confirmed");
    const open = opps.filter((o) => o.is_open);
    const qualified = [...qual.values()].filter((q) => q.qualification_status === "qualified");
    const qualCounts = {};
    for (const q of qual.values()) qualCounts[q.qualification_status] = (qualCounts[q.qualification_status] || 0) + 1;
    const pays = T.payments.filter((p) => t(p.received_at) <= cut);
    const confCash = sum(conf.filter((o) => o.support_type === "cash"), (o) => o.confirmed_value_inr);
    const collected = sum(pays, (p) => p.amount_inr);
    const fest = t(SEED.meta.event_starts_at);
    const responded = new Set(ints.filter(isResponse).map((i) => i.brand_id));
    const s = {
      as_of: asof, event_name: SEED.meta.event_name, event_starts_at: SEED.meta.event_starts_at,
      days_to_event: Math.ceil((fest - cut) / 864e5),
      target_version: target ? target.target_version : null,
      qualified_brands: qualified.length, qualified_brands_goal: target ? target.qualified_brands_goal : null,
      confirmed_partnerships: conf.length, confirmed_partnerships_goal: target ? target.confirmed_partnerships_goal : null,
      confirmed_value_inr: sum(conf, (o) => o.confirmed_value_inr),
      confirmed_cash_value_inr: confCash, confirmed_in_kind_value_inr: sum(conf.filter((o) => o.support_type !== "cash"), (o) => o.confirmed_value_inr),
      in_kind_deals: conf.filter((o) => o.support_type !== "cash").length,
      avg_confirmed_deal_inr: conf.length ? Math.round(sum(conf, (o) => o.confirmed_value_inr) / conf.length) : null,
      largest_confirmed_deal_inr: conf.length ? Math.max(...conf.map((o) => o.confirmed_value_inr)) : null,
      cash_collected_inr: collected, payments_recorded: pays.length,
      outstanding_cash_inr: Math.max(0, confCash - sum(pays.filter((p) => (oppsAt(asof).find((o) => o.opportunity_id === p.opportunity_id) || {}).stage === "partner_confirmed"), (p) => p.amount_inr)),
      open_opportunities: open.length, open_pipeline_value_inr: sum(open, (o) => o.proposed_value_inr),
      weighted_pipeline_inr: Math.round(sum(open, (o) => o.proposed_value_inr * (WEIGHTS[o.stage] || 0))),
      lost_opportunities: opps.filter((o) => o.stage === "lost").length, lost_value_inr: sum(opps.filter((o) => o.stage === "lost"), (o) => o.proposed_value_inr),
      withdrawn_opportunities: opps.filter((o) => o.stage === "withdrawn").length,
      opportunities_total: opps.length,
      stage_counts: Object.fromEntries(STAGES.map((st) => [st, opps.filter((o) => o.stage === st).length])),
      qualification_counts: qualCounts,
      brands_in_research: T.brands.filter((b) => t(b.created_at) <= cut).length,
      brands_touched: uniq(ints.map((i) => i.brand_id)).length,
      contacts_touched: uniq(ints.map((i) => i.contact_id)).length,
      outreach_attempts: uniq(ints.filter((i) => i.event_type === "outreach_sent").map((i) => i.attempt_id)).length,
      brands_responded: responded.size,
      brands_with_meeting: uniq(ints.filter((i) => i.event_type === "meeting_held").map((i) => i.brand_id)).length,
      meetings_held: ints.filter((i) => i.event_type === "meeting_held").length,
      opt_outs: ints.filter((i) => i.event_type === "opt_out").length,
      interactions_last_7_days: ints.filter((i) => t(i.occurred_at) > cut - 7 * 864e5).length,
      confirmations_last_14_days: conf.filter((o) => o.confirmed_at && t(o.confirmed_at) > cut - 14 * 864e5).length,
      stage_weights_assumed: WEIGHTS,
      data_includes_app_changes: INCLUDE_APP, app_rows: INCLUDE_APP ? APP.length : 0,
    };
    s.projected_partnerships = Math.round(s.confirmed_partnerships + sum(open, (o) => WEIGHTS[o.stage] || 0));
    s.projected_value_inr = s.confirmed_value_inr + s.weighted_pipeline_inr;
    s.partnerships_gap_to_goal = s.confirmed_partnerships_goal != null ? s.confirmed_partnerships_goal - s.confirmed_partnerships : null;
    cache.set(key, s);
    return s;
  }

  // A brand "responded" if a contact replied (positive or neutral), sent an introduction, or submitted the web form.
  function isResponse(i) {
    return (i.event_type === "replied" && ["positive", "neutral"].includes(i.outcome)) || i.event_type === "introduction_received" || i.event_type === "web_inbound";
  }

  // ---------- campaign funnels and Scale / Watch / Fix / Stop flags ----------
  function campaignFunnels(asof) {
    const key = "camp" + asof;
    if (cache.has(key)) return cache.get(key);
    const T = tables(), ints = interactionsAt(asof), opps = oppsAt(asof), qual = qualAt(asof);
    const rows = T.campaigns.map((c) => {
      const id = c.sponsor_campaign_id;
      const ci = ints.filter((i) => i.sponsor_campaign_id === id);
      const touched = uniq(ci.map((i) => i.brand_id));
      const responded = uniq(ci.filter(isResponse).map((i) => i.brand_id));
      const positive = uniq(ci.filter((i) => (i.event_type === "replied" && i.outcome === "positive") || i.event_type === "introduction_received" || i.event_type === "web_inbound").map((i) => i.brand_id));
      const meetings = uniq(ci.filter((i) => i.event_type === "meeting_held").map((i) => i.brand_id));
      const qualified = [...qual.values()].filter((q) => q.sponsor_campaign_id === id && q.qualification_status === "qualified").length;
      const co = opps.filter((o) => o.sponsor_campaign_id === id);
      const conf = co.filter((o) => o.stage === "partner_confirmed");
      const open = co.filter((o) => o.is_open);
      const attempts = uniq(ci.filter((i) => ["outreach_sent", "introduction_received", "web_inbound"].includes(i.event_type)).map((i) => i.attempt_id)).length;
      const spend = c.spend_inr != null && c.spend_inr !== "" ? Number(c.spend_inr) : null;
      const r = {
        sponsor_campaign_id: id, campaign_name: c.campaign_name, channel: c.channel, owner_name: c.owner_name, status: c.status || "active",
        objective: c.objective, audience: c.audience, budget_inr: c.budget_inr != null && c.budget_inr !== "" ? Number(c.budget_inr) : null, spend_inr: spend, notes: c.notes || "",
        attempts, outreach_sent: ci.filter((i) => i.event_type === "outreach_sent").length,
        brands_touched: touched.length, brands_responded: responded.length, brands_positive: positive.length,
        brands_with_meeting: meetings.length, qualified_brands: qualified,
        opportunities: co.length, confirmed: conf.length, confirmed_value_inr: sum(conf, (o) => o.confirmed_value_inr),
        open_opportunities: open.length, open_pipeline_value_inr: sum(open, (o) => o.proposed_value_inr),
        lost: co.filter((o) => o.stage === "lost").length,
        cash_collected_inr: sum(co, (o) => o.cash_collected_inr),
        median_days_to_confirm: median(conf.map((o) => o.days_to_confirm).filter((x) => x != null)),
        last_activity_at: ci.length ? ci.reduce((m, i) => (i.occurred_at > m ? i.occurred_at : m), "") : null,
      };
      r.response_rate = ratio(r.brands_responded, r.brands_touched);
      r.meeting_rate = ratio(r.brands_with_meeting, r.brands_touched);
      r.qualification_rate = ratio(r.qualified_brands, r.brands_touched);
      r.win_rate = ratio(r.confirmed, r.opportunities);
      r.partners_per_100_brands = r.brands_touched ? Math.round((r.confirmed / r.brands_touched) * 1000) / 10 : null;
      r.cost_per_meeting_inr = spend != null && r.brands_with_meeting ? Math.round(spend / r.brands_with_meeting) : null;
      r.cost_per_partner_inr = spend != null && r.confirmed ? Math.round(spend / r.confirmed) : null;
      const steps = [
        ["Touched → responded", r.brands_responded, r.brands_touched],
        ["Responded → meeting", r.brands_with_meeting, r.brands_responded],
        ["Meeting → qualified", r.qualified_brands, r.brands_with_meeting],
        ["Opportunity → confirmed", r.confirmed, r.opportunities],
      ].map(([name, a, b]) => ({ step: name, rate: ratio(a, b), from: b, to: a }));
      r.steps = steps;
      const valid = steps.filter((s) => s.rate != null && s.from >= 3);
      r.bottleneck = valid.length ? valid.reduce((m, s) => (s.rate < m.rate ? s : m)).step : null;
      Object.assign(r, flag(r));
      return r;
    });
    cache.set(key, rows);
    return rows;
  }

  // Thresholds mirror slide 3 of the deck.
  function flag(r) {
    if (r.brands_touched < 8) return { flag: "Too early", flag_reason: `Only ${r.brands_touched} brands touched; need 8+ before judging.` };
    const mr = r.meeting_rate || 0, wr = r.win_rate || 0;
    if (r.confirmed === 0 && mr < 0.15 && r.brands_touched >= 25)
      return { flag: "Stop", flag_reason: `${r.brands_touched} brands touched, ${pct(mr)} reached a meeting, 0 confirmed. Below the 15% meeting-rate floor.` };
    if (r.confirmed === 0 && r.opportunities >= 5)
      return { flag: "Fix", flag_reason: `Meetings happen (${pct(mr)}) and ${r.opportunities} opportunities opened, but none confirmed. Fix the proposal / closing step before adding volume.` };
    if (r.confirmed >= 3 && wr >= 0.4 && mr >= 0.5)
      return { flag: "Scale", flag_reason: `${pct(mr)} of brands reach a meeting and ${pct(wr)} of opportunities confirm. Above the 50% / 40% scale bar.` };
    return { flag: "Watch", flag_reason: `Meeting rate ${pct(mr)}, win rate ${pct(wr)}. Between the stop and scale bars.` };
  }
  const pct = (x) => (x == null ? "n/a" : `${Math.round(x * 100)}%`);
  function median(a) { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  // ---------- time series ----------
  function series(asof, interval = "day") {
    const key = "ser" + asof + interval;
    if (cache.has(key)) return cache.get(key);
    const start = Date.parse(`${SEED.meta.history_start}T12:00:00+05:30`), end = cutoff(asof);
    const step = interval === "week" ? 7 : 1;
    const T = tables();
    const out = [];
    for (let d = start; d <= end + 1; d += step * 864e5) {
      const day = dayStr(d), cut = cutoff(day);
      const lat = latestAt(T.opportunity_history, "opportunity_id", cut);
      const confirmed = [...lat.values()].filter((h) => h.stage === "partner_confirmed" && t((T.oppById.get(h.opportunity_id) || {}).created_at) <= cut);
      const q = latestAt(T.qualification_history, "brand_id", cut);
      const tg = targetAt(cut);
      out.push({
        date: day,
        confirmed_partnerships: confirmed.length,
        confirmed_value_inr: sum(confirmed, (h) => h.confirmed_value_inr),
        qualified_brands: [...q.values()].filter((x) => x.qualification_status === "qualified").length,
        cash_collected_inr: sum(T.payments.filter((p) => t(p.received_at) <= cut), (p) => p.amount_inr),
        interactions: T.interactions.filter((i) => { const x = t(i.occurred_at); return x <= cut && x > cut - step * 864e5; }).length,
        partnerships_goal: tg ? tg.confirmed_partnerships_goal : null, qualified_goal: tg ? tg.qualified_brands_goal : null,
      });
    }
    cache.set(key, out);
    return out;
  }

  // ---------- breakdowns ----------
  function breakdown(asof, by) {
    const opps = oppsAt(asof);
    const g = new Map();
    for (const o of opps) {
      const k = o[by] ?? "unknown";
      if (!g.has(k)) g.set(k, { [by]: k, opportunities: 0, confirmed: 0, confirmed_value_inr: 0, open: 0, open_pipeline_value_inr: 0, lost: 0 });
      const r = g.get(k);
      r.opportunities++;
      if (o.stage === "partner_confirmed") { r.confirmed++; r.confirmed_value_inr += o.confirmed_value_inr; }
      if (o.is_open) { r.open++; r.open_pipeline_value_inr += o.proposed_value_inr; }
      if (o.stage === "lost") r.lost++;
    }
    return [...g.values()].sort((a, b) => b.confirmed_value_inr - a.confirmed_value_inr);
  }

  function brandsAt(asof) {
    const T = tables(), cut = cutoff(asof), ints = interactionsAt(asof), qual = qualAt(asof), opps = oppsAt(asof);
    const byB = new Map();
    for (const i of ints) { if (!byB.has(i.brand_id)) byB.set(i.brand_id, []); byB.get(i.brand_id).push(i); }
    return T.brands.filter((b) => t(b.created_at) <= cut).map((b) => {
      const bi = byB.get(b.brand_id) || [], q = qual.get(b.brand_id), bo = opps.filter((o) => o.brand_id === b.brand_id);
      const times = bi.map((i) => i.occurred_at).sort();
      return {
        brand_id: b.brand_id, brand_name: b.brand_name, industry: b.industry, owner_name: b.owner_name,
        qualification_status: q ? q.qualification_status : "not assessed", qualification_reason: q ? q.reason : null,
        qualification_campaign: q ? q.source_campaign_name : null, qualification_since: q ? q.effective_at : null,
        interactions: bi.length, campaigns_touched: uniq(bi.map((i) => i.campaign_name)).join(", "),
        first_touch_at: times[0] || null, last_touch_at: times[times.length - 1] || null,
        responded: bi.some(isResponse), had_meeting: bi.some((i) => i.event_type === "meeting_held"), opted_out: bi.some((i) => i.event_type === "opt_out"),
        opportunities: bo.length, best_stage: bo.length ? bo.map((o) => o.stage).sort((x, y) => STAGES.indexOf(y) - STAGES.indexOf(x))[0] : null,
        confirmed_value_inr: sum(bo, (o) => o.confirmed_value_inr),
      };
    });
  }

  // ---------- "needs attention" rules ----------
  function insights(asof) {
    const s = snapshot(asof), camps = campaignFunnels(asof), opps = oppsAt(asof), T = tables(), cut = cutoff(asof);
    const out = [];
    if (s.confirmed_partnerships_goal != null && s.confirmed_partnerships < s.confirmed_partnerships_goal)
      out.push({ level: "high", text: `${s.confirmed_partnerships_goal - s.confirmed_partnerships} confirmed partnerships short of the ${s.target_version} goal (${s.confirmed_partnerships}/${s.confirmed_partnerships_goal}), ${s.days_to_event > 0 ? s.days_to_event + " days to the fest" : "and the fest has already started"}.` });
    const stuck = opps.filter((o) => ["proposal_sent", "negotiating"].includes(o.stage) && o.days_in_stage >= 14);
    if (stuck.length) out.push({ level: "high", text: `${stuck.length} deals stuck 14+ days in proposal/negotiation, worth ${inr(sum(stuck, (o) => o.proposed_value_inr))}.`, ids: stuck.map((o) => o.opportunity_id) });
    for (const c of camps.filter((c) => c.flag === "Stop" && c.status === "active")) out.push({ level: "med", text: `Stop or rework "${c.campaign_name}": ${c.flag_reason}` });
    for (const c of camps.filter((c) => c.flag === "Fix")) out.push({ level: "med", text: `"${c.campaign_name}": ${c.flag_reason}` });
    for (const c of camps.filter((c) => c.flag === "Scale")) out.push({ level: "good", text: `Scale "${c.campaign_name}": ${c.flag_reason}` });
    if (s.confirmed_cash_value_inr > 0 && s.cash_collected_inr === 0) out.push({ level: "high", text: `${inr(s.confirmed_cash_value_inr)} of cash deals are confirmed but no payment is recorded. Confirmed is not cash in the bank.` });
    else if (s.outstanding_cash_inr > 0) out.push({ level: "med", text: `${inr(s.outstanding_cash_inr)} of confirmed cash still uncollected.` });
    const overdue = T.tasks.filter((k) => k.status !== "done" && k.due_date && cutoff(k.due_date) < cut);
    if (overdue.length) out.push({ level: "med", text: `${overdue.length} task(s) overdue.` });
    if (s.days_to_event > 0 && s.days_to_event <= 21 && s.confirmations_last_14_days === 0) out.push({ level: "high", text: `No new confirmations in the last 14 days with ${s.days_to_event} days left.` });
    return out;
  }

  // ---------- generic query (used by the copilot for unfamiliar questions) ----------
  const VIEWS = {
    opportunities: "One row per opportunity with its latest state at the as-of date.",
    brands: "One row per brand in research by the as-of date, with latest qualification and activity.",
    campaigns: "One row per sponsor campaign with funnel counts, rates, flag, budget and spend.",
    interactions: "Raw outreach events (occurred_at <= as-of). event_type: outreach_sent, delivered, replied, meeting_booked, meeting_held, opt_out, introduction_received, web_inbound.",
    opportunity_history: "Every stage/value version (effective_at <= as-of). Do not sum versions; use opportunities for current state.",
    qualification_history: "Every qualification version (effective_at <= as-of).",
    contacts: "Sponsor contacts (people at brands).",
    payments: "Cash received, recorded in this app (received_at <= as-of).",
    tasks: "Tasks in the plan (app data).",
    decisions: "Decision log (app data).",
    activations: "Links from confirmed sponsor deals to attendee campaigns (association only, not causal).",
    attendee_campaigns: "Attendee campaigns with registrations, unique admitted external visitors and marketing spend (attendee dataset aggregates, whole event).",
    targets: "Dated target versions.",
  };
  function view(name, asof) {
    const T = tables(), cut = cutoff(asof);
    switch (name) {
      case "opportunities": return oppsAt(asof);
      case "brands": return brandsAt(asof);
      case "campaigns": return campaignFunnels(asof).map(({ steps, ...r }) => r);
      case "interactions": return interactionsAt(asof).map((i) => ({ ...stripMeta(i), industry: (T.brandById.get(i.brand_id) || {}).industry, source: i._source }));
      case "opportunity_history": return T.opportunity_history.filter((h) => t(h.effective_at) <= cut).map((h) => ({ ...stripMeta(h), source: h._source }));
      case "qualification_history": return T.qualification_history.filter((h) => t(h.effective_at) <= cut).map((h) => ({ ...stripMeta(h), source: h._source }));
      case "contacts": return T.contacts.filter((c) => t(c.created_at) <= cut).map(stripMeta);
      case "payments": return T.payments.filter((p) => t(p.received_at) <= cut).map(stripMeta);
      case "tasks": return T.tasks.map(stripMeta);
      case "decisions": return T.decisions.map(stripMeta);
      case "activations": return T.activations.filter((a) => t(a.linked_at) <= cut).map(stripMeta);
      case "attendee_campaigns": return T.attendee_campaigns.map(stripMeta);
      case "targets": return SEED.targets;
      default: throw new Error(`Unknown table "${name}". Available: ${Object.keys(VIEWS).join(", ")}`);
    }
  }
  function matches(row, f) {
    const v = row[f.field], x = f.value;
    const num = (a) => (typeof a === "number" ? a : Number.isFinite(Number(a)) && a !== "" && a != null ? Number(a) : a);
    switch (f.op || "eq") {
      case "eq": return String(v).toLowerCase() === String(x).toLowerCase();
      case "neq": return String(v).toLowerCase() !== String(x).toLowerCase();
      case "in": return (Array.isArray(x) ? x : String(x).split(",")).map((y) => String(y).trim().toLowerCase()).includes(String(v).toLowerCase());
      case "contains": return String(v ?? "").toLowerCase().includes(String(x).toLowerCase());
      case "gt": return num(v) > num(x);
      case "gte": return num(v) >= num(x);
      case "lt": return num(v) < num(x);
      case "lte": return num(v) <= num(x);
      case "is_null": return v == null || v === "";
      case "not_null": return !(v == null || v === "");
      default: throw new Error(`Unknown op ${f.op}`);
    }
  }
  function query({ table, as_of, filters = [], group_by, metric = "count", field, sort_by, sort_dir = "desc", limit = 25, fields }) {
    let rows = view(table, as_of);
    for (const f of filters || []) {
      if (rows.length && !(f.field in rows[0]) && !rows.some((r) => f.field in r)) throw new Error(`Field "${f.field}" not in ${table}. Fields: ${Object.keys(rows[0] || {}).join(", ")}`);
      rows = rows.filter((r) => matches(r, f));
    }
    const agg = (rs) => {
      if (metric === "count") return rs.length;
      if (!field) throw new Error(`metric "${metric}" needs a field`);
      if (metric === "count_distinct") return uniq(rs.map((r) => r[field])).length;
      const vals = rs.map((r) => Number(r[field])).filter((x) => Number.isFinite(x));
      if (metric === "sum") return sum(vals);
      if (metric === "avg") return vals.length ? sum(vals) / vals.length : null;
      if (metric === "min") return vals.length ? Math.min(...vals) : null;
      if (metric === "max") return vals.length ? Math.max(...vals) : null;
      if (metric === "median") return median(vals);
      throw new Error(`Unknown metric ${metric}`);
    };
    const allFields = rows.length ? Object.keys(rows[0]) : [];
    if (group_by) {
      const keys = Array.isArray(group_by) ? group_by : [group_by];
      const g = new Map();
      for (const r of rows) { const k = keys.map((x) => r[x]).join(" | "); if (!g.has(k)) g.set(k, { key: Object.fromEntries(keys.map((x) => [x, r[x]])), rows: [] }); g.get(k).rows.push(r); }
      let out = [...g.values()].map((x) => ({ ...x.key, value: agg(x.rows), rows: x.rows.length }));
      out.sort((a, b) => (sort_dir === "asc" ? 1 : -1) * ((a.value ?? -Infinity) - (b.value ?? -Infinity)));
      return { table, as_of, metric, field: field || null, groups: out.slice(0, 60), group_count: out.length, matched_rows: rows.length };
    }
    if (metric !== "list") {
      return { table, as_of, metric, field: field || null, value: agg(rows), matched_rows: rows.length };
    }
    if (sort_by) rows = [...rows].sort((a, b) => { const x = a[sort_by], y = b[sort_by]; const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? "")); return sort_dir === "asc" ? c : -c; });
    const pick = (r) => (fields && fields.length ? Object.fromEntries(fields.map((f) => [f, r[f]])) : r);
    return { table, as_of, matched_rows: rows.length, rows: rows.slice(0, Math.min(limit, 60)).map(pick), fields_available: allFields };
  }

  function entity(asof, q) {
    const T = tables(), s = String(q || "").trim().toLowerCase();
    const opps = oppsAt(asof);
    const brand = T.brands.find((b) => b.brand_id.toLowerCase() === s) || T.brands.find((b) => b.brand_name.toLowerCase() === s) || T.brands.find((b) => b.brand_name.toLowerCase().includes(s));
    const opp = opps.find((o) => o.opportunity_id.toLowerCase() === s);
    const camp = T.campaigns.find((c) => c.sponsor_campaign_id.toLowerCase() === s || (c.campaign_name || "").toLowerCase().includes(s));
    const cut = cutoff(asof);
    if (opp || brand) {
      const bid = opp ? opp.brand_id : brand.brand_id;
      const b = brandsAt(asof).find((x) => x.brand_id === bid);
      return {
        type: "brand", brand: b,
        contacts: T.contacts.filter((c) => c.brand_id === bid).map((c) => ({ contact_id: c.contact_id, contact_name: c.contact_name, job_title: c.job_title })),
        opportunities: opps.filter((o) => o.brand_id === bid),
        opportunity_history: T.opportunity_history.filter((h) => h.brand_id === bid && t(h.effective_at) <= cut).sort((a, b) => t(a.effective_at) - t(b.effective_at)).map((h) => ({ effective_at: h.effective_at, opportunity_id: h.opportunity_id, stage: h.stage, proposed_value_inr: h.proposed_value_inr, confirmed_value_inr: h.confirmed_value_inr, owner_name: h.owner_name, source: h._source })),
        qualification_history: T.qualification_history.filter((h) => h.brand_id === bid && t(h.effective_at) <= cut).sort((a, b) => t(a.effective_at) - t(b.effective_at)).map((h) => ({ effective_at: h.effective_at, status: h.qualification_status, reason: h.reason, campaign: h.source_campaign_name })),
        interactions: interactionsAt(asof).filter((i) => i.brand_id === bid).sort((a, b) => t(a.occurred_at) - t(b.occurred_at)).map((i) => ({ occurred_at: i.occurred_at, contact: i.contact_name, campaign: i.campaign_name, event_type: i.event_type, outcome: i.outcome })),
        payments: T.payments.filter((p) => opps.some((o) => o.brand_id === bid && o.opportunity_id === p.opportunity_id)).map(stripMeta),
        activations: T.activations.filter((a) => a.brand_id === bid).map(stripMeta),
      };
    }
    if (camp) return { type: "campaign", campaign: campaignFunnels(asof).find((c) => c.sponsor_campaign_id === camp.sponsor_campaign_id) };
    return { type: "none", message: `No brand, opportunity or campaign matches "${q}".` };
  }

  function inr(v) {
    if (v == null || !Number.isFinite(Number(v))) return "–";
    v = Number(v);
    const a = Math.abs(v);
    if (a >= 1e7) return `₹${(v / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
    if (a >= 1e5) return `₹${(v / 1e5).toFixed(2).replace(/\.?0+$/, "")}L`;
    return "₹" + Math.round(v).toLocaleString("en-IN");
  }

  return { load, setApp, setIncludeApp, setWeights, meta, tables, snapshot, campaignFunnels, oppsAt, brandsAt, series, breakdown, insights, query, entity, view, VIEWS, STAGES, OPEN, DEFAULT_WEIGHTS, inr, pct, cutoff, dayStr, getWeights: () => WEIGHTS };
})();
if (typeof module !== "undefined") module.exports = Engine;
