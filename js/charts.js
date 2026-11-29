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
  // points: [{label, x, y, r, color}] with x and y as shares 0..1; guides draw threshold lines
  function scatter(points, { height = 280, xLabel = "", yLabel = "", xGuides = [], yGuides = [] } = {}) {
    const W = 760, H = height, L = 46, R = 16, T = 22, B = 34;
    if (!points.length) return `<p class="muted">No data yet for this date.</p>`;
    const x = (v) => L + v * (W - L - R), y = (v) => T + (1 - v) * (H - T - B);
    let g = "";
    for (let i = 0; i <= 4; i++) {
      const v = i / 4;
      g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#E4DFD3"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${v * 100}%</text>`;
      g += `<text x="${x(v)}" y="${H - 18}" text-anchor="middle">${v * 100}%</text>`;
    }
    for (const q of xGuides) g += `<line x1="${x(q.v)}" x2="${x(q.v)}" y1="${T}" y2="${H - B}" stroke="#11110F" stroke-dasharray="3 4" opacity=".45"/><text x="${x(q.v) + 4}" y="${T + 10}">${esc(q.label)}</text>`;
    for (const q of yGuides) g += `<line x1="${L}" x2="${W - R}" y1="${y(q.v)}" y2="${y(q.v)}" stroke="#11110F" stroke-dasharray="3 4" opacity=".45"/><text x="${W - R - 4}" y="${y(q.v) - 5}" text-anchor="end">${esc(q.label)}</text>`;
    g += `<text x="${(L + W - R) / 2}" y="${H - 3}" text-anchor="middle" style="font-weight:600">${esc(xLabel)}</text>`;
    g += `<text transform="translate(11 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" style="font-weight:600">${esc(yLabel)}</text>`;
    // place labels top to bottom, nudging a label down when it would overlap one already placed
    const placed = [];
    const items = points.map((p) => {
      const cx = x(Math.min(1, p.x || 0)), cy = y(Math.min(1, p.y || 0)), r = p.r || 7;
      return { p, cx, cy, r, right: cx < W - 190, w: String(p.label).length * 6.4 };
    }).sort((a, b) => a.cy - b.cy || a.cx - b.cx);
    for (const it of items) {
      const lx = it.right ? it.cx + it.r + 5 : it.cx - it.r - 5 - it.w;
      let ly = it.cy + 3.5;
      while (placed.some((q) => Math.abs(q.y - ly) < 13 && lx < q.x + q.w && q.x < lx + it.w)) ly += 13;
      placed.push({ x: lx, y: ly, w: it.w });
      it.ly = ly;
    }
    const pts = [...items].sort((a, b) => b.r - a.r).map(({ p, cx, cy, r, right, ly }) =>
      `<g><title>${esc(p.title || p.label)}</title><circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.color}" fill-opacity=".85" stroke="#fff" stroke-width="1.5"/><text x="${right ? cx + r + 5 : cx - r - 5}" y="${ly}" text-anchor="${right ? "start" : "end"}" style="fill:var(--ink);font-size:11px;font-weight:600">${esc(p.label)}</text></g>`).join("");
    return `<div class="chart-x"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" style="min-width:${Math.round(W * 0.78)}px">${g}${pts}</svg></div>`;
  }
  return { line, funnel, bars, scatter, esc };
})();
