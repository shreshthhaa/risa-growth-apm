/* AI copilot. Gemini picks tools; the tools run here, on the same engine and data as the dashboard
   (including changes made in the app). Anything that changes data is only proposed: it happens when the user clicks Confirm. */
const Copilot = (() => {
  let history = [];        // Gemini contents
  let pendingNotes = [];   // confirmations to tell the model about on the next turn
  let model = null;
  let busy = false;
  const proposals = new Map();

  const S = { OBJECT: "OBJECT", STRING: "STRING", NUMBER: "NUMBER", INTEGER: "INTEGER", ARRAY: "ARRAY" };
  const asOfP = { type: S.STRING, description: "Snapshot date YYYY-MM-DD (end of day IST). Omit to use the date selected in the dashboard." };
  const TOOLS = [
    { name: "get_overview", description: "Headline numbers at a date: confirmed partners vs goal, qualified brands vs goal, confirmed value (cash vs in-kind), cash collected (recorded payments), open and weighted pipeline, stage counts, funnel counts, days to the fest, plus the automatic 'needs attention' list.", parameters: { type: S.OBJECT, properties: { as_of: asOfP } } },
    { name: "get_campaigns", description: "Per sponsor-campaign funnel at a date: brands touched, responded, meetings, qualified, opportunities, confirmed, value, open pipeline, rates, step conversions, bottleneck, budget/spend if entered, and the Scale/Watch/Fix/Stop flag with its reason.", parameters: { type: S.OBJECT, properties: { as_of: asOfP } } },
    { name: "query_data", description: "Flexible query for questions the other tools don't cover. Tables: " + Object.entries(Engine.VIEWS).map(([k, v]) => `${k} (${v})`).join("; ") + ". Use metric 'list' to get rows; otherwise count/count_distinct/sum/avg/min/max/median, optionally with group_by. If you are unsure of field names, call with metric 'list' and limit 1 first: the result includes fields_available.",
      parameters: { type: S.OBJECT, properties: {
        table: { type: S.STRING }, as_of: asOfP,
        filters: { type: S.ARRAY, items: { type: S.OBJECT, properties: { field: { type: S.STRING }, op: { type: S.STRING, description: "eq, neq, in (comma list), contains, gt, gte, lt, lte, is_null, not_null" }, value: { type: S.STRING } }, required: ["field"] } },
        group_by: { type: S.STRING, description: "Field to group by (optional)" }, metric: { type: S.STRING, description: "list | count | count_distinct | sum | avg | min | max | median" },
        field: { type: S.STRING, description: "Field the metric applies to" }, sort_by: { type: S.STRING }, sort_dir: { type: S.STRING, description: "asc or desc" },
        limit: { type: S.INTEGER }, fields: { type: S.ARRAY, items: { type: S.STRING }, description: "Columns to return for list" } }, required: ["table"] } },
    { name: "get_entity", description: "Full detail for one brand (by name or brand_id), opportunity (opportunity_id) or campaign (name or SC id): contacts, opportunities, stage history, qualification history, interactions timeline, payments, activations.", parameters: { type: S.OBJECT, properties: { name_or_id: { type: S.STRING }, as_of: asOfP }, required: ["name_or_id"] } },
    { name: "get_trend", description: "Time series from 15 Jan 2025 up to as_of for: confirmed_partnerships, confirmed_value_inr, qualified_brands, cash_collected_inr, interactions (per interval), with goals.", parameters: { type: S.OBJECT, properties: { interval: { type: S.STRING, description: "day or week" }, as_of: asOfP, from: { type: S.STRING, description: "Start date YYYY-MM-DD (optional)" } } } },
    { name: "compare_dates", description: "Compare headline numbers between two dates (what changed).", parameters: { type: S.OBJECT, properties: { date_a: { type: S.STRING }, date_b: { type: S.STRING } }, required: ["date_a", "date_b"] } },
    { name: "get_plan", description: "The next-edition growth plan from the deck: city (Mumbai), cash target model (base and stretch funnel per channel), assumptions, ranking framework, five ranked bets (including barter), each with team, cost and weeks, with leading signals and scale/change/stop thresholds, and what is deprioritized.", parameters: { type: S.OBJECT, properties: {} } },
    { name: "calculate", description: "Evaluate an arithmetic expression exactly (+ - * / ( ) and numbers). Use it for any sum, ratio or projection instead of doing maths in your head.", parameters: { type: S.OBJECT, properties: { expression: { type: S.STRING } }, required: ["expression"] } },
    { name: "propose_task", description: "Propose a task for the plan. The task is NOT created until the user clicks Confirm on the card. Give a specific title, an owner from the data when possible, a due date and the reason.",
      parameters: { type: S.OBJECT, properties: { title: { type: S.STRING }, owner_name: { type: S.STRING }, due_date: { type: S.STRING, description: "YYYY-MM-DD" }, sponsor_campaign_id: { type: S.STRING }, opportunity_id: { type: S.STRING }, reason: { type: S.STRING } }, required: ["title", "reason"] } },
    { name: "propose_change", description: "Propose a data change. Nothing changes until the user clicks Confirm. kind: 'opportunity_stage' (needs opportunity_id, stage, optional value_inr), 'payment' (opportunity_id, amount_inr), 'campaign_status' (sponsor_campaign_id, status: active/paused/stopped/planned), 'campaign_budget' (sponsor_campaign_id, budget_inr and/or spend_inr). date is the effective date (defaults to the dashboard date).",
      parameters: { type: S.OBJECT, properties: { kind: { type: S.STRING }, opportunity_id: { type: S.STRING }, stage: { type: S.STRING }, value_inr: { type: S.NUMBER }, amount_inr: { type: S.NUMBER }, sponsor_campaign_id: { type: S.STRING }, status: { type: S.STRING }, budget_inr: { type: S.NUMBER }, spend_inr: { type: S.NUMBER }, date: { type: S.STRING }, reason: { type: S.STRING } }, required: ["kind", "reason"] } },
  ];

  function system() {
    const s = Engine.snapshot(App.asof);
    return `You are the copilot inside RISA's Sponsorship Growth Center. Users are a festival sponsorship team and reviewers testing you.
Data: CampusFest 2025 (fictional), sponsor records 15 Jan to 20 Apr 2025, fest 12–13 Apr 2025, plus any changes users made in the app (stages, payments, tasks, campaign budgets). The dashboard date is ${App.asof}${Engine.snapshot(App.asof).data_includes_app_changes ? "" : " (app changes are switched OFF: original data only)"}. Today the user sees: ${s.confirmed_partnerships}/${s.confirmed_partnerships_goal ?? "–"} confirmed partners, ${Engine.inr(s.confirmed_value_inr)} confirmed value, ${Engine.inr(s.cash_collected_inr)} cash recorded.

How to answer:
- Every number must come from a tool call made in this conversation. Never guess or reuse numbers from memory. Data can change between messages, so call tools again for new questions.
- Use the dashboard date unless the user names another date. Say the as-of date when it matters. Never use information dated after the as-of date.
- Diagnose, then recommend: explain why (which funnel step leaks, which deals are stuck and for how long, what differs between channels), then give 2–4 concrete actions with owners and dates where the data supports it.
- Keep it short: lead with the answer in 1–2 sentences, then bullets or a small table. Use ₹ with lakh (L) formatting, for example ₹7.85L. Use calculate for arithmetic.
- To create tasks or change data, use propose_task / propose_change. They only create a confirmation card. Never say something was created or changed unless the user confirmed it (you'll get a note when they do).
- Be honest about limits. Say clearly when the data cannot answer, and what data would be needed. Key limits: there are no bank receipts (confirmed value is not cash collected; cash is only what was recorded as payments in the app); there is no sponsor-campaign budget or spend unless entered in the app; campaign attribution is observational; sponsor activations linked to attendee campaigns are associations, not proof of extra visitors; there are no loss reasons, no brand budgets, and nothing about real companies. Never invent data for these.
- Qualification (brand fit) and opportunity stage are different records. A positive reply is not a qualification or a deal.
- Definitions: "responded" means a positive or neutral reply, an introduction, or a web form. Confirmed partners counts opportunities at partner_confirmed (a brand can have more than one).
- Dates for actions must be after the dashboard date. If the fest is already over on the dashboard date, say so and frame actions as lessons for the next fest, not tasks for dates that have passed.
- If a question is ambiguous, make the most reasonable reading, say which one you used, and answer.
- Plain language, no hype words.`;
  }

  /* ---------- tool execution ---------- */
  const ao = (a) => (a && /^\d{4}-\d{2}-\d{2}$/.test(a.as_of || "") ? a.as_of : App.asof);
  function calc(expr) {
    const e = String(expr || "").replace(/,/g, "").replace(/₹/g, "");
    if (!/^[\d\s.+\-*/()%]+$/.test(e)) throw new Error("Only numbers and + - * / ( ) % are allowed");
    const v = Function(`"use strict"; return (${e.replace(/%/g, "/100")});`)();
    if (!Number.isFinite(v)) throw new Error("Result is not a number");
    return { expression: expr, result: Math.round(v * 1e6) / 1e6 };
  }
  function run(name, a = {}) {
    switch (name) {
      case "get_overview": return { ...Engine.snapshot(ao(a)), needs_attention: Engine.insights(ao(a)).map((i) => i.text) };
      case "get_campaigns": return { as_of: ao(a), campaigns: Engine.campaignFunnels(ao(a)) };
      case "query_data": return Engine.query({ ...a, as_of: ao(a), metric: a.metric || (a.group_by ? "count" : "list") });
      case "get_entity": return Engine.entity(ao(a), a.name_or_id);
      case "get_trend": { let r = Engine.series(ao(a), a.interval === "day" ? "day" : "week"); if (a.from) r = r.filter((x) => x.date >= a.from); if (r.length > 60) r = r.filter((_, i) => i % Math.ceil(r.length / 60) === 0 || i === r.length - 1); return { as_of: ao(a), interval: a.interval || "week", points: r }; }
      case "compare_dates": {
        const A = Engine.snapshot(a.date_a), B = Engine.snapshot(a.date_b), keys = ["confirmed_partnerships", "qualified_brands", "confirmed_value_inr", "cash_collected_inr", "open_opportunities", "open_pipeline_value_inr", "weighted_pipeline_inr", "lost_opportunities", "brands_touched", "brands_responded", "brands_with_meeting", "outreach_attempts"];
        return { date_a: a.date_a, date_b: a.date_b, changes: Object.fromEntries(keys.map((k) => [k, { a: A[k], b: B[k], change: (B[k] || 0) - (A[k] || 0) }])), stage_counts_a: A.stage_counts, stage_counts_b: B.stage_counts, targets: { a: A.target_version, b: B.target_version } };
      }
      case "get_plan": return PLAN;
      case "calculate": return calc(a.expression);
      case "propose_task": return propose("task", a);
      case "propose_change": return propose("change", a);
      default: throw new Error(`Unknown tool ${name}`);
    }
  }

  function propose(type, a) {
    const id = "P" + (proposals.size + 1);
    let summary, exec;
    if (type === "task") {
      if (!a.title) throw new Error("title required");
      summary = `<b>New task:</b> ${esc(a.title)}<br><span class="small">Owner: ${esc(a.owner_name || "unassigned")} · due ${esc(a.due_date || "no date")}${a.sponsor_campaign_id ? " · " + esc(a.sponsor_campaign_id) : ""}${a.opportunity_id ? " · " + esc(a.opportunity_id) : ""}</span>`;
      exec = () => Actions.saveTask({ title: a.title, owner_name: a.owner_name, due_date: a.due_date, status: "todo", sponsor_campaign_id: a.sponsor_campaign_id, opportunity_id: a.opportunity_id, notes: a.reason, created_by: "copilot (confirmed)" });
    } else {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(a.date || "") ? a.date : App.asof;
      if (a.kind === "opportunity_stage") {
        const o = Engine.oppsAt(date).find((x) => x.opportunity_id === a.opportunity_id);
        if (!o) throw new Error(`No opportunity ${a.opportunity_id} on ${date}`);
        if (!Engine.STAGES.includes(a.stage)) throw new Error(`stage must be one of ${Engine.STAGES.join(", ")}`);
        summary = `<b>Change stage:</b> ${esc(o.brand_name)} (${esc(o.opportunity_id)}) ${esc(o.stage)} → <b>${esc(a.stage)}</b>${a.value_inr ? " at " + Engine.inr(a.value_inr) : ""}, effective ${esc(date)}`;
        exec = () => Actions.updateOpportunity({ opportunity_id: o.opportunity_id, stage: a.stage, proposed_value_inr: a.value_inr || o.proposed_value_inr, confirmed_value_inr: a.value_inr || o.proposed_value_inr, effective_date: date });
      } else if (a.kind === "payment") {
        const o = Engine.oppsAt(date).find((x) => x.opportunity_id === a.opportunity_id);
        if (!o) throw new Error(`No opportunity ${a.opportunity_id} on ${date}`);
        if (!(a.amount_inr > 0)) throw new Error("amount_inr must be > 0");
        summary = `<b>Record payment:</b> ${Engine.inr(a.amount_inr)} from ${esc(o.brand_name)} (${esc(o.opportunity_id)}) on ${esc(date)}`;
        exec = () => Actions.recordPayment({ opportunity_id: o.opportunity_id, amount_inr: a.amount_inr, received_date: date, note: "via copilot" });
      } else if (a.kind === "campaign_status" || a.kind === "campaign_budget") {
        const c = Engine.campaignFunnels(App.asof).find((x) => x.sponsor_campaign_id === a.sponsor_campaign_id);
        if (!c) throw new Error(`No campaign ${a.sponsor_campaign_id}`);
        const next = { ...c, status: a.status || c.status, budget_inr: a.budget_inr ?? c.budget_inr, spend_inr: a.spend_inr ?? c.spend_inr };
        summary = `<b>Update campaign:</b> ${esc(c.campaign_name)}: status ${esc(next.status)}, budget ${Engine.inr(next.budget_inr)}, spend ${Engine.inr(next.spend_inr)}`;
        exec = () => Actions.saveCampaign({ sponsor_campaign_id: c.sponsor_campaign_id, campaign_name: c.campaign_name, channel: c.channel, owner_name: c.owner_name, objective: c.objective, notes: c.notes, status: next.status, budget_inr: next.budget_inr ?? "", spend_inr: next.spend_inr ?? "" });
      } else throw new Error("kind must be opportunity_stage, payment, campaign_status or campaign_budget");
    }
    proposals.set(id, { id, summary, reason: a.reason, exec, state: "pending" });
    return { status: "pending_user_confirmation", proposal_id: id, note: "A confirmation card is shown to the user. Do not claim it is done." };
  }

  /* ---------- chat loop ---------- */
  async function send(text) {
    if (busy || !text.trim()) return;
    if (!Store.hasServer || (Store.mode === "cloud" && !Store.status.ai)) {
      addMsg("user", text);
      addMsg("bot", Store.hasServer ? "The AI key isn't set up on the server yet (GEMINI_API_KEY), so I can't answer. The dashboard still works." : "The copilot needs the server function, which isn't configured on this copy. The dashboard still works.");
      return;
    }
    busy = true; $("#cpSend").disabled = true;
    addMsg("user", text);
    const note = pendingNotes.length ? `[Note: ${pendingNotes.join(" ")}]\n` : "";
    pendingNotes = [];
    history.push({ role: "user", parts: [{ text: note + text }] });
    const typing = addMsg("bot", `<span class="typing">Looking at the data…</span>`, true);
    const trace = [];
    try {
      for (let step = 0; step < 8; step++) {
        const r = await Store.chat({ system: system(), tools: TOOLS, contents: history, model });
        model = r.model || model;
        $("#cpModel").textContent = model ? ` · ${model}` : "";
        const content = r.content || { role: "model", parts: [] };
        content.role = "model";
        history.push(content);
        const calls = content.parts.filter((p) => p.functionCall);
        if (!calls.length) {
          const out = content.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("\n").trim();
          typing.remove();
          addMsg("bot", md(out || "I couldn't produce an answer. Try rephrasing."), true, trace);
          renderProposals();
          break;
        }
        const responses = [];
        for (const c of calls) {
          const { name, args } = c.functionCall;
          let result;
          try { result = run(name, args || {}); } catch (e) { result = { error: String(e.message || e) }; }
          trace.push({ name, args, result });
          let s = JSON.stringify(result);
          if (s.length > 14000) s = JSON.stringify({ truncated: true, note: "Result too large; narrow the query (filters, group_by, fields, limit).", preview: s.slice(0, 12000) });
          responses.push({ functionResponse: { name, response: { result: JSON.parse(s.startsWith("{") || s.startsWith("[") ? s : JSON.stringify(s)) } } });
        }
        typing.querySelector(".b").innerHTML = `<span class="typing">Checked: ${trace.map((t) => t.name).join(", ")}…</span>`;
        history.push({ role: "user", parts: responses });
        if (step === 7) { typing.remove(); addMsg("bot", "I needed too many steps for that. Try a narrower question.", true, trace); }
      }
    } catch (e) {
      typing.remove();
      history.pop();
      addMsg("bot", esc(e.message || "Something went wrong.") + "<br><span class='small muted'>Your data is unaffected.</span>", true);
    } finally { busy = false; $("#cpSend").disabled = false; }
  }

  function renderProposals() {
    for (const p of proposals.values()) {
      if (p.state !== "pending" || p.shown) continue;
      p.shown = true;
      const el = document.createElement("div");
      el.className = "proposal";
      el.innerHTML = `<div class="t">Proposed by the copilot. Needs your OK</div><div>${p.summary}</div>${p.reason ? `<div class="small muted">Why: ${esc(p.reason)}</div>` : ""}<div class="row"><button class="btn ink small">Confirm</button><button class="btn small">Dismiss</button></div>`;
      const [ok, no] = el.querySelectorAll("button");
      ok.onclick = async () => {
        ok.disabled = no.disabled = true;
        try { const err = await p.exec(); if (err) throw new Error(err); p.state = "done"; el.querySelector(".row").innerHTML = `<span class="small"><b>Done.</b> Saved and analytics updated.</span>`; pendingNotes.push(`User CONFIRMED ${p.id} and it was saved.`); }
        catch (e) { el.querySelector(".row").innerHTML = `<span class="small">Couldn't save: ${esc(e.message)}</span>`; pendingNotes.push(`${p.id} failed: ${e.message}.`); }
      };
      no.onclick = () => { p.state = "dismissed"; el.querySelector(".row").innerHTML = `<span class="small muted">Dismissed. Nothing changed.</span>`; pendingNotes.push(`User DISMISSED ${p.id}; nothing was changed.`); };
      $("#cpMsgs").appendChild(el);
      el.scrollIntoView({ block: "end" });
    }
  }

  function addMsg(who, html, raw = false, trace) {
    const el = document.createElement("div");
    el.className = `msg ${who}`;
    el.innerHTML = `<div class="b">${raw ? html : esc(html)}</div>${trace && trace.length ? `<details class="tools"><summary>Based on ${trace.length} data look-up${trace.length > 1 ? "s" : ""}: ${[...new Set(trace.map((t) => t.name))].join(", ")}</summary><pre>${esc(trace.map((t) => `${t.name}(${JSON.stringify(t.args || {})})\n→ ${JSON.stringify(t.result).slice(0, 600)}`).join("\n\n"))}</pre></details>` : ""}`;
    $("#cpMsgs").appendChild(el);
    el.scrollIntoView({ block: "end" });
    return el;
  }

  // Minimal markdown: paragraphs, bullets, numbered lists, bold, italics, code, tables.
  function md(s) {
    const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<i>$2</i>").replace(/`(.+?)`/g, "<code>$1</code>");
    const lines = s.split("\n"); let out = "", list = null, table = [];
    const flushList = () => { if (list) { out += `</${list}>`; list = null; } };
    const flushTable = () => {
      if (!table.length) return;
      const rows = table.filter((r) => !/^\s*\|?\s*:?-{2,}/.test(r)).map((r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      out += `<div class="tablewrap"><table><thead><tr>${rows[0].map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      table = [];
    };
    for (const l of lines) {
      if (/^\s*\|.*\|\s*$/.test(l)) { flushList(); table.push(l); continue; } else flushTable();
      let m;
      if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { flushList(); out += "<ul>"; list = "ul"; } out += `<li>${inline(m[1])}</li>`; }
      else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== "ol") { flushList(); out += "<ol>"; list = "ol"; } out += `<li>${inline(m[1])}</li>`; }
      else if ((m = l.match(/^#{1,4}\s+(.*)/))) { flushList(); out += `<p><b>${inline(m[1])}</b></p>`; }
      else if (l.trim()) { flushList(); out += `<p>${inline(l)}</p>`; }
      else flushList();
    }
    flushList(); flushTable();
    return out;
  }

  const CHIPS = ["Why did we miss the partner target?", "Which campaigns should we scale or stop?", "Which open deals should we chase this week?", "How much cash have we actually collected?", "What changed between 1 Mar and 1 Apr?", "Did the Beardo activation bring visitors?"];
  function init() {
    $("#openCopilot").onclick = () => (document.body.classList.contains("cp-open") ? document.body.classList.remove("cp-open") : open());
    $("#mAsk").onclick = () => open();
    $("#cpClose").onclick = () => document.body.classList.remove("cp-open");
    $("#cpNew").onclick = () => { history = []; pendingNotes = []; proposals.clear(); $("#cpMsgs").innerHTML = ""; hello(); };
    $("#cpForm").onsubmit = (e) => { e.preventDefault(); const v = $("#cpInput").value; $("#cpInput").value = ""; send(v); };
    $("#cpInput").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#cpForm").requestSubmit(); } });
    $("#cpChips").innerHTML = CHIPS.map((c) => `<button type="button">${esc(c)}</button>`).join("");
    $$("#cpChips button").forEach((b) => (b.onclick = () => send(b.textContent)));
    hello();
    if (window.innerWidth > 1300) document.body.classList.add("cp-open");
  }
  function hello() { addMsg("bot", `<p>Ask me about the sponsor pipeline, campaigns, cash or a specific brand. I read the same live data as the dashboard (as of the date you pick, including changes made in the app), and I'll tell you when the data can't answer something.</p><p class="small muted">I can propose tasks and changes, but nothing is saved until you click Confirm.</p>`, true); }
  function open() { document.body.classList.add("cp-open"); if (window.innerWidth > 760) $("#cpInput").focus(); }
  function ask(q) { document.body.classList.add("cp-open"); send(q); }
  return { init, open, ask, send, run, md, _history: () => history };
})();
window.Copilot = Copilot;
