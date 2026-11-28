/* Where app changes live. The original dataset (data/seed.json) is never modified.
   Cloud mode: rows go to the Supabase function (shared per workspace). Local mode: this browser only. */
const Store = (() => {
  const cfg = window.RISA_CONFIG || {};
  const params = new URLSearchParams(location.search);
  let ws = (params.get("ws") || localStorage.getItem("risa_ws") || "demo").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "demo";
  let mode = cfg.functionUrl ? "cloud" : "local";
  let rows = [];
  let status = { ai: false, db: false, message: "" };

  const localKey = () => `risa_rows_${ws}`;
  async function call(body, timeout = 20000) {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(cfg.functionUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ws, ...body }), signal: ctl.signal });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(j.message || j.error || `HTTP ${r.status}`), { code: j.error, status: r.status });
      return j;
    } finally { clearTimeout(tm); }
  }

  async function init() {
    if (mode === "cloud") {
      try {
        const h = await call({ action: "health" }, 15000);
        status = { ai: !!h.ai, db: !!h.db, message: h.message || "" };
        if (!h.db) throw new Error(h.message || "database unavailable");
        const j = await call({ action: "list" });
        rows = (j.rows || []).map((r) => ({ ...r, data: typeof r.data === "string" ? JSON.parse(r.data) : r.data }));
        return rows;
      } catch (e) {
        console.warn("Cloud store unavailable, using this browser only:", e);
        status.message = "Server unreachable, so changes are saved in this browser only.";
        mode = "local";
      }
    }
    rows = JSON.parse(localStorage.getItem(localKey()) || "[]");
    return rows;
  }

  async function put(newRows) {
    const stamped = newRows.map((r) => ({ ...r, created_at: r.created_at || new Date().toISOString() }));
    if (mode === "cloud") {
      for (let i = 0; i < stamped.length; i += 50) await call({ action: "put", rows: stamped.slice(i, i + 50).map(({ id, table_name, data }) => ({ id, table_name, data })) });
    }
    for (const r of stamped) { const i = rows.findIndex((x) => x.id === r.id); if (i >= 0) rows[i] = r; else rows.push(r); }
    if (mode === "local") localStorage.setItem(localKey(), JSON.stringify(rows));
    return rows;
  }

  async function reset() {
    if (mode === "cloud") await call({ action: "reset" });
    rows = [];
    localStorage.removeItem(localKey());
    return rows;
  }

  async function refresh() { if (mode === "cloud") { const j = await call({ action: "list" }); rows = (j.rows || []).map((r) => ({ ...r, data: typeof r.data === "string" ? JSON.parse(r.data) : r.data })); } return rows; }

  function setWorkspace(name) {
    const clean = String(name).toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "demo";
    localStorage.setItem("risa_ws", clean);
    const u = new URL(location.href); u.searchParams.set("ws", clean); location.href = u.toString();
  }

  async function chat(payload) {
    if (!cfg.functionUrl) throw Object.assign(new Error("The AI copilot needs the server function. It isn't configured on this copy."), { code: "no_server" });
    return call({ action: "chat", ...payload }, 60000);
  }

  const newId = (p) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return { init, put, reset, refresh, chat, setWorkspace, newId, get rows() { return rows; }, get mode() { return mode; }, get ws() { return ws; }, get status() { return status; }, get hasServer() { return !!cfg.functionUrl; } };
})();
