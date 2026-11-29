/* Small hand-made SVG charts (no library). */
const Charts = (() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // lines: [{key, color, dash, label, step}] over rows [{date, ...}]
  function line(rows, lines, { height = 220, width = 760, yLabel = "", fmt = (v) => v, marker } = {}) {
    const W = width, H = height, L = 44, R = 12, T = 12, B = 26;
    if (!rows.length) return `<p class="muted">No data yet for this date.</p>`;
    const vals = rows.flatMap((r) => lines.map((l) => r[l.key]).filter((v) => v != null));
    const max = Math.max(1, ...vals) * 1.1;
    const x = (i) => L + (i / Math.max(1, rows.length - 1)) * (W - L - R);
    const y = (v) => T + (1 - v / max) * (H - T - B);
    const ticks = 4;
    let g = "";
    for (let i = 0; i <= ticks; i++) {
      const v = (max / ticks) * i;
      g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#D8D2C4" stroke-width="1"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${esc(fmt(Math.round(v)))}</text>`;
    }
    const every = Math.ceil(rows.length / 8);
    rows.forEach((r, i) => { if ((i % every === 0 && rows.length - 1 - i >= every * 0.75) || i === rows.length - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === rows.length - 1 ? "end" : i === 0 ? "start" : "middle"}">${esc(r.date.slice(5))}</text>`; });
    let paths = "";
    for (const l of lines) {
      let d = "", prev = null;
      rows.forEach((r, i) => {
        const v = r[l.key];
        if (v == null) { prev = null; return; }
        if (prev == null) d += `M${x(i)},${y(v)}`;
        else d += l.step ? `H${x(i)}V${y(v)}` : `L${x(i)},${y(v)}`;
        prev = v;
      });
      paths += `<path d="${d}" fill="none" stroke="${l.color}" stroke-width="${l.width || 2.2}" ${l.dash ? `stroke-dasharray="${l.dash}"` : ""} stroke-linejoin="round"/>`;
      const lastI = rows.map((r) => r[l.key]).reduce((m, v, i) => (v != null ? i : m), -1);
      if (lastI >= 0 && l.endLabel) paths += `<text x="${x(lastI) - 4}" y="${y(rows[lastI][l.key]) - 6}" text-anchor="end" style="fill:${l.color};font-weight:600">${esc(fmt(rows[lastI][l.key]))}</text>`;
    }
    if (marker != null) { const i = rows.findIndex((r) => r.date >= marker); if (i >= 0) { const nearEnd = x(i) > W - 70; paths += `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}" stroke="#11110F" stroke-dasharray="2 3"/><text x="${nearEnd ? x(i) - 4 : x(i) + 4}" y="${H - B - 5}" text-anchor="${nearEnd ? "end" : "start"}">fest</text>`; } }
    const legend = `<div class="legend">${lines.map((l) => `<span><i style="background:${l.color}"></i>${esc(l.label)}</span>`).join("")}${yLabel ? `<span class="muted">${esc(yLabel)}</span>` : ""}</div>`;
    return `<div class="chart-x"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" style="min-width:${Math.round(W * 0.78)}px">${g}${paths}</svg></div>${legend}`;
  }

  // steps: [{label, value}] as horizontal step cards with step-to-step conversion
  function funnel(steps) {
    return `<div class="funnel-h">${steps.map((s, i) => {
      const prev = i ? steps[i - 1].value : null;
      const conv = prev ? `${Math.round((s.value / prev) * 100)}% of previous` : "starting pool";
      return `<div class="funnel-step"><div class="l">${esc(s.label)}</div><div class="n">${s.value ?? "–"}</div><div class="r">${conv}</div></div>`;
    }).join("")}</div>`;
  }

  // rows: [{label, value}]
  function bars(rows, fmt = (v) => v, color = "var(--accent)") {
    const max = Math.max(1, ...rows.map((r) => r.value || 0));
    return `<div class="bars">${rows.map((r) => `<div class="step"><span>${esc(r.label)}</span><div class="track"><i style="width:${(100 * (r.value || 0)) / max}%;background:${color}"></i></div><span class="num">${esc(fmt(r.value))}</span></div>`).join("")}</div>`;
  }
  // rows: [{label, tag, color, rates: [{name, v, marks: [{v, label}]}]}], rates are shares 0..1
  function rates(rows) {
    const p = (v) => `${Math.round((v || 0) * 100)}%`;
    return `<div class="rates">${rows.map((r) => `<div class="rate-row">
      <div class="rate-name"><b>${esc(r.label)}</b>${r.tag || ""}</div>
      ${r.rates.map((x) => `<div class="rate-bar"><span class="rl">${esc(x.name)}</span>
        <div class="rtrack"><i style="width:${Math.min(100, (x.v || 0) * 100)}%;background:${r.color}"></i>${(x.marks || []).map((m) => `<s style="left:${m.v * 100}%" title="${esc(m.label)}"></s>`).join("")}</div>
        <span class="num">${p(x.v)}</span></div>`).join("")}
    </div>`).join("")}</div>`;
  }
  return { line, funnel, bars, rates, esc };
})();
