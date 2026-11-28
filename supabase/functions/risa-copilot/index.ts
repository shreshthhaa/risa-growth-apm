// RISA Growth Center: server function (Supabase Edge Function, Deno).
// Two jobs, both small:
//  1. Keep the Gemini key secret: the browser sends the chat + tool definitions, this function forwards them to Gemini.
//     The tools themselves run in the browser on the same analytics engine as the dashboard, so numbers always match.
//  2. Store changes people make in the app (new deal stages, payments, tasks, campaign edits) in one table,
//     separately from the original dataset, which never changes. "Reset" deletes a workspace's changes.
// Secrets: GEMINI_API_KEY (required for chat). Optional GEMINI_MODEL. SUPABASE_DB_URL is provided by Supabase.
// The table is created on first use, so there is no SQL to run by hand.

import postgres from "npm:postgres@3.4.5";

const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY") || "";
const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const sql = DB_URL ? postgres(DB_URL, { prepare: false, max: 2, idle_timeout: 20 }) : null;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const TABLES = new Set(["opportunity_history", "opportunities", "payments", "tasks", "campaign_plans", "interactions", "qualification_history", "decisions", "brands", "contacts"]);
const WS = /^[a-z0-9-]{1,40}$/;
const MAX_ROWS_PER_WS = 3000;

let ready = false;
async function ensureTable() {
  if (ready || !sql) return;
  await sql`create table if not exists public.risa_app_rows (
    seq bigserial,
    workspace text not null,
    id text not null,
    table_name text not null,
    data jsonb not null,
    created_at timestamptz not null default now(),
    primary key (workspace, id))`;
  // Only this function reads or writes the table; the public API cannot.
  await sql`alter table public.risa_app_rows enable row level security`;
  ready = true;
}

/* ---------------- Gemini ---------------- */
const FALLBACK = ["gemini-3.6-flash", "gemini-3.8-flash", "gemini-flash-latest", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
let models: string[] | null = null;
async function modelList(): Promise<string[]> {
  if (models) return models;
  let found: string[] = [];
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": GEMINI_KEY }, signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const j = await r.json();
      const ver = (n: string) => Number((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
      found = (j.models || [])
        .filter((m: any) => (m.supportedGenerationMethods || []).includes("generateContent"))
        .map((m: any) => String(m.name || "").replace(/^models\//, ""))
        .filter((n: string) => /^gemini-.*flash/.test(n) && !/image|tts|audio|live|embed|exp|thinking/.test(n))
        .sort((a: string, b: string) => (/lite/.test(a) ? 1 : 0) - (/lite/.test(b) ? 1 : 0) || (/preview/.test(a) ? 1 : 0) - (/preview/.test(b) ? 1 : 0) || ver(b) - ver(a))
        .slice(0, 5);
    }
  } catch { /* use fallback */ }
  const env = Deno.env.get("GEMINI_MODEL");
  models = [...new Set([...(env ? [env] : []), ...found, ...FALLBACK])].slice(0, 7);
  return models;
}

// When the model changes mid-conversation, earlier "thought signatures" from another model are rejected; this strips them.
function stripSignatures(contents: any[]) {
  return contents.map((c) => ({ ...c, parts: (c.parts || []).map((p: any) => {
    const { thoughtSignature, thought_signature, ...rest } = p;
    return rest.functionCall ? { ...rest, thoughtSignature: "skip_thought_signature_validator" } : rest;
  }) }));
}

async function chat(body: any) {
  if (!GEMINI_KEY) return json({ error: "no_key", message: "The AI key is not set up yet (GEMINI_API_KEY secret)." }, 503);
  const contents = Array.isArray(body.contents) ? body.contents.slice(-40) : [];
  if (!contents.length) return json({ error: "bad_request", message: "contents required" }, 400);
  if (JSON.stringify(contents).length > 400_000) return json({ error: "too_large", message: "Conversation too long. Start a new chat." }, 413);
  const list = await modelList();
  const order = body.model && list.includes(body.model) ? [body.model, ...list.filter((m) => m !== body.model)] : list;
  const started = Date.now(), budget = 55000;
  let lastErr = "";
  const tried: any[] = [];
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 1) { if (budget - (Date.now() - started) < 8000) break; await new Promise((r) => setTimeout(r, 1500)); }
    for (const model of pass === 0 ? order : order.slice(0, 1)) {
      const left = budget - (Date.now() - started);
      if (left < 4000) break;
      const send = (low: boolean, cs: any[]) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY },
        body: JSON.stringify({
          systemInstruction: body.system ? { parts: [{ text: String(body.system).slice(0, 30000) }] } : undefined,
          contents: cs,
          tools: body.tools ? [{ functionDeclarations: body.tools }] : undefined,
          toolConfig: body.tools ? { functionCallingConfig: { mode: "AUTO" } } : undefined,
          generationConfig: { temperature: 0.2, maxOutputTokens: 4096, ...(low ? { thinkingConfig: { thinkingLevel: "low" } } : {}) },
        }),
        signal: AbortSignal.timeout(Math.min(25000, left)),
      }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) } as any));
      const t0 = Date.now();
      let r: any = await send(true, contents);
      if (r.status === 400) {
        const txt = await r.text();
        r = /signature/i.test(txt) ? await send(true, stripSignatures(contents)) : await send(false, contents);
        if (r.status === 400) r = await send(false, stripSignatures(contents));
      }
      tried.push({ model, status: r.status, ms: Date.now() - t0 });
      if (!r.ok) {
        lastErr = `${model} ${r.status}: ${(await r.text()).slice(0, 200)}`;
        if ([0, 400, 404, 429, 500, 503].includes(r.status)) continue;
        return json({ error: "gemini", message: lastErr, tried }, 502);
      }
      const data = await r.json();
      const cand = data?.candidates?.[0];
      if (!cand?.content?.parts?.length) { lastErr = "empty answer " + (data?.promptFeedback?.blockReason || cand?.finishReason || ""); continue; }
      return json({ content: cand.content, finishReason: cand.finishReason, model, tried, usage: data.usageMetadata });
    }
  }
  return json({ error: "busy", message: "The AI service is busy right now. Try again in a minute. " + lastErr, tried }, 503);
}

/* ---------------- app rows ---------------- */
async function rows(body: any) {
  if (!sql) return json({ error: "no_db", message: "Database URL missing" }, 500);
  const ws = String(body.ws || "demo");
  if (!WS.test(ws)) return json({ error: "bad_workspace" }, 400);
  await ensureTable();
  if (body.action === "list") {
    const r = await sql`select id, table_name, data, created_at from public.risa_app_rows where workspace = ${ws} order by seq`;
    return json({ rows: r });
  }
  if (body.action === "put") {
    const list = Array.isArray(body.rows) ? body.rows : [];
    if (!list.length || list.length > 50) return json({ error: "bad_request", message: "1-50 rows per call" }, 400);
    for (const x of list) {
      if (!TABLES.has(x.table_name)) return json({ error: "bad_table", message: x.table_name }, 400);
      if (typeof x.id !== "string" || !x.id || x.id.length > 80) return json({ error: "bad_id" }, 400);
      if (JSON.stringify(x.data || {}).length > 8000) return json({ error: "too_large" }, 400);
    }
    const [{ n }] = await sql`select count(*)::int as n from public.risa_app_rows where workspace = ${ws}`;
    if (n + list.length > MAX_ROWS_PER_WS) return json({ error: "full", message: "This workspace is full. Reset it or open a new sandbox." }, 400);
    for (const x of list) {
      await sql`insert into public.risa_app_rows (workspace, id, table_name, data) values (${ws}, ${x.id}, ${x.table_name}, ${sql.json(x.data)})
        on conflict (workspace, id) do update set data = excluded.data, table_name = excluded.table_name`;
    }
    return json({ ok: true, saved: list.length });
  }
  if (body.action === "reset") {
    const r = await sql`delete from public.risa_app_rows where workspace = ${ws}`;
    return json({ ok: true, deleted: r.count });
  }
  return json({ error: "bad_action" }, 400);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method === "GET") return json({ ok: true, ai: !!GEMINI_KEY, db: !!sql, service: "risa-copilot" });
    const body = await req.json().catch(() => ({}));
    if (body.action === "chat") return await chat(body);
    if (body.action === "health") {
      let db = false; try { await ensureTable(); db = true; } catch (e) { return json({ ok: false, ai: !!GEMINI_KEY, db, message: String(e).slice(0, 200) }); }
      return json({ ok: true, ai: !!GEMINI_KEY, db });
    }
    return await rows(body);
  } catch (e) {
    return json({ error: "server", message: String((e as Error)?.message || e).slice(0, 300) }, 500);
  }
});
