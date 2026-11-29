"""Builds slides/RISA_Growth_APM_Shreshtha_Agarwal.pptx (editable PowerPoint).
Needs python-pptx:  pip install python-pptx   then   python slides/build_deck.py
Pass --only N to write a single-slide copy (used for previews)."""
import sys, copy
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from lxml import etree

INK = RGBColor(0x15, 0x15, 0x15); INK2 = RGBColor(0x4A, 0x4A, 0x46); MUTED = RGBColor(0x80, 0x7D, 0x75)
NAVY = RGBColor(0x1D, 0x2B, 0x5C); TINT = RGBColor(0xF6, 0xF5, 0xF2); LINE = RGBColor(0xDD, 0xDA, 0xD2)
BG = RGBColor(0xFF, 0xFF, 0xFF); HEADFILL = RGBColor(0xF2, 0xF0, 0xEB)  # white background, light grey cards
GREEN = RGBColor(0x2F, 0x6F, 0x47); RED = RGBColor(0xB8, 0x41, 0x2C); AMBER = RGBColor(0x8A, 0x5D, 0x00); WHITE = RGBColor(0xFF, 0xFF, 0xFF)
GREEN_T = RGBColor(0xE3, 0xEE, 0xE8); RED_T = RGBColor(0xF5, 0xE4, 0xDD); AMBER_T = RGBColor(0xF4, 0xEC, 0xD6)
HEAD = "Arial Black"; BODY = "Calibri"

only = int(sys.argv[sys.argv.index("--only") + 1]) if "--only" in sys.argv else None
out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "slides/RISA_Growth_APM_Shreshtha_Agarwal.pptx"

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]


def run_fmt(r, size=10.5, bold=False, color=INK, font=BODY, italic=False):
    r.font.size = Pt(size); r.font.bold = bold; r.font.color.rgb = color; r.font.name = font; r.font.italic = italic


def bullet(p, char="•", indent=0.16):
    pPr = p._p.get_or_add_pPr()
    pPr.set("marL", str(Emu(Inches(indent)))); pPr.set("indent", str(-Emu(Inches(indent))))
    for t in ("a:buNone", "a:buChar", "a:buAutoNum"):
        for e in pPr.findall(qn(t)): pPr.remove(e)
    bf = etree.SubElement(pPr, qn("a:buFont")); bf.set("typeface", "Arial")
    bc = etree.SubElement(pPr, qn("a:buChar")); bc.set("char", char)


def text(slide, x, y, w, h, paras, size=10.5, color=INK, font=BODY, anchor=MSO_ANCHOR.TOP, space=3, name=None, fill=None, inset=0.0, align=None):
    """paras: list of paragraphs; each is a str, or list of (text, opts) runs; a dict {'runs':..., 'bullet':True, 'size':..}"""
    if fill is not None:
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
        bg.fill.solid(); bg.fill.fore_color.rgb = fill; bg.shadow.inherit = False
        if fill == TINT: bg.line.color.rgb = LINE; bg.line.width = Pt(0.75)
        else: bg.line.fill.background()
        if name: bg.name = name + " panel"
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    if name: tb.name = name
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    m = Inches(inset); tf.margin_left = tf.margin_right = m; tf.margin_top = tf.margin_bottom = Inches(max(inset * 0.7, 0.02))
    first = True
    for para in paras:
        p = tf.paragraphs[0] if first else tf.add_paragraph(); first = False
        opts = {}
        if isinstance(para, dict): opts = para; para = para["runs"]
        if isinstance(para, str): para = [(para, {})]
        psize = opts.get("size", size)
        for t, o in para:
            r = p.add_run(); r.text = t
            run_fmt(r, size=o.get("size", psize), bold=o.get("bold", False), color=o.get("color", opts.get("color", color)), font=o.get("font", font), italic=o.get("italic", False))
        p.space_after = Pt(opts.get("space", space))
        if opts.get("bullet"): bullet(p)
        if align: p.alignment = align
    return tb


def rect(slide, x, y, w, h, fill, line=None, name=None):
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid(); s.fill.fore_color.rgb = fill
    if line is None: s.line.fill.background()
    else: s.line.color.rgb = line; s.line.width = Pt(1)
    s.shadow.inherit = False
    if name: s.name = name
    return s


def set_borders(cell, bottom="D6D0C3", w=9525, top=None, tw=9525):
    """Only a bottom rule per cell. Border elements must come before the fill inside tcPr."""
    tcPr = cell._tc.get_or_add_tcPr()
    for t in ("a:lnL", "a:lnR", "a:lnT", "a:lnB"):
        for e in tcPr.findall(qn(t)): tcPr.remove(e)
    for i, t in enumerate(("a:lnL", "a:lnR", "a:lnT", "a:lnB")):
        ln = etree.Element(qn(t))
        if t == "a:lnB" or (t == "a:lnT" and top):
            ln.set("w", str(w if t == "a:lnB" else tw)); sf = etree.SubElement(ln, qn("a:solidFill")); c = etree.SubElement(sf, qn("a:srgbClr")); c.set("val", bottom if t == "a:lnB" else top)
        else:
            ln.set("w", "0"); etree.SubElement(ln, qn("a:noFill"))
        tcPr.insert(i, ln)


def table(slide, x, y, w, rows, colw, size=9.5, head_size=8.5, row_h=0.26, num_cols=(), bold_rows=(), fills=None, name=None, wrap_h=None):
    nr, nc = len(rows), len(rows[0])
    gf = slide.shapes.add_table(nr, nc, Inches(x), Inches(y), Inches(w), Inches(row_h * nr))
    if name: gf.name = name
    tbl = gf.table
    tblPr = tbl._tbl.tblPr
    tblPr.set("firstRow", "0"); tblPr.set("bandRow", "0")
    style = tblPr.find(qn("a:tableStyleId"))
    if style is None: style = etree.SubElement(tblPr, qn("a:tableStyleId"))
    style.text = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}"  # "No Style, No Grid"
    tot = sum(colw)
    for i, cw in enumerate(colw): tbl.columns[i].width = Inches(w * cw / tot)
    for ri, row in enumerate(rows):
        tbl.rows[ri].height = Inches(wrap_h[ri] if wrap_h else row_h)
        for ci, val in enumerate(row):
            c = tbl.cell(ri, ci)
            c.margin_left = c.margin_right = Inches(0.05); c.margin_top = Inches(0.03); c.margin_bottom = Inches(0.02)
            c.vertical_anchor = MSO_ANCHOR.MIDDLE if ri == 0 else MSO_ANCHOR.TOP
            c.fill.solid()
            f = (fills or {}).get((ri, ci)) or (fills or {}).get(("row", ri)) or (fills or {}).get(("col", ci))
            c.fill.fore_color.rgb = f if f is not None else (HEADFILL if ri == 0 else WHITE)
            set_borders(c, "151515" if ri == 0 else "D6D0C3", 12700 if ri == 0 else 9525,
                        top=None if ri == 0 else ("151515" if ri == 1 else "D6D0C3"), tw=12700 if ri == 1 else 9525)
            tf = c.text_frame; tf.word_wrap = True
            runs = val if isinstance(val, list) else [(str(val), {})]
            p = tf.paragraphs[0]
            for t, o in runs:
                r = p.add_run(); r.text = t
                run_fmt(r, size=o.get("size", head_size if ri == 0 else size), bold=o.get("bold", ri == 0 or ri in bold_rows), color=o.get("color", INK2 if ri == 0 else INK))
            if ci in num_cols: p.alignment = PP_ALIGN.RIGHT
    return tbl




STORY = ["The opportunity", "How we win it", "How we stay on track"]
# Minimum text size on every slide is 10pt; only the footnote (sources line) is smaller.
CHIPS = {"DATA": (RGBColor(0xE8, 0xE2, 0xD6), RGBColor(0x49, 0x45, 0x3D), 0.62),
         "SOURCE": (RGBColor(0xE3, 0xEE, 0xE8), RGBColor(0x24, 0x5B, 0x45), 0.82),
         "ESTIMATE": (RGBColor(0xE3, 0xE9, 0xFF), RGBColor(0x28, 0x56, 0xE8), 0.95)}
TOP = 1.72   # where slide content starts, under the one-line title and the lead


def new_slide():
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
    return s


def chip(slide, right_x, y, kind):
    """Label at the right end of a section header: DATA (RISA 2025 records), SOURCE (public), ESTIMATE (ours)."""
    fill, col, w = CHIPS[kind]
    sh = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(right_x - w), Inches(y + 0.01), Inches(w), Inches(0.25))
    sh.fill.solid(); sh.fill.fore_color.rgb = fill; sh.line.fill.background(); sh.shadow.inherit = False; sh.name = f"Label {kind}"
    tf = sh.text_frame; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; r = p.add_run(); r.text = kind
    run_fmt(r, size=10, bold=True, color=col)
    r.font._rPr.set("spc", "40")


def section(slide, x, y, w, num, label, kind=None):
    text(slide, x, y, w, 0.28, [[(f"{num}  ", {"font": HEAD, "size": 12, "color": NAVY}), (label.upper(), {"size": 10.5, "bold": True, "color": NAVY})]], name=f"Section {num}", space=0)
    if kind: chip(slide, x + w, y, kind)


def frame(slide, n, title, lead, nxt=None):
    text(slide, 0.45, 0.26, 2.6, 0.32, [[("RISA", {"font": HEAD, "size": 14}), ("   Sponsorship plan", {"size": 10, "color": INK2})]], name="Header")
    runs = []
    for i, label in enumerate(STORY, 1):
        on = i == n
        runs.append((f"{i}  {label}", {"size": 10, "bold": on, "color": NAVY if on else MUTED}))
        if i < 3: runs.append(("     →     ", {"size": 10, "color": MUTED}))
    text(slide, 3.3, 0.28, 6.4, 0.3, [runs], align=PP_ALIGN.CENTER, name="Story bar")
    text(slide, 9.7, 0.28, 3.2, 0.3, [[("Shreshtha Agarwal  ·  IIT Bombay", {"size": 10, "color": INK2, "bold": True})]], align=PP_ALIGN.RIGHT, name="Name")
    text(slide, 0.45, 0.62, 12.45, 0.5, [[(title, {"font": HEAD, "size": 22})]], name="Title", space=0)
    text(slide, 0.45, 1.12, 12.4, 0.52, [[(lead, {"size": 12, "color": INK2})]], name="Lead", space=0)
    foot = [(f"{n} / 3", {"size": 10, "color": MUTED, "bold": True})]
    if nxt: foot = [(f"Next: {nxt}  →    ", {"size": 10, "color": NAVY, "bold": True})] + foot
    text(slide, 9.4, 7.07, 3.5, 0.26, [foot], align=PP_ALIGN.RIGHT, name="Next")


def source(slide, s, w=8.8):
    """Footnote: the only text allowed below 10pt."""
    text(slide, 0.45, 7.05, w, 0.4, [[(s, {"size": 8, "color": MUTED})]], name="Sources", space=0)


def stat(slide, x, y, w, h, big, small, name):
    text(slide, x, y, w, h, [[(big, {"font": HEAD, "size": 19, "color": NAVY})], [(small, {"size": 10})]], fill=TINT, inset=0.1, space=1, name=name)


# ======================= SLIDE 1: THE OPPORTUNITY =======================
def slide1():
    s = new_slide()
    frame(s, 1, "A 50,000-student Mumbai fest can collect ₹1 Cr before the gates open",
          "Last year 24 brands signed, but every deal was small and nobody checked whether the money came in. This year we sell bigger packages and ask for payment early. Target: ₹1 Cr in the bank before the fest, 5× last year. Stretch: ₹1.5 Cr, if we also sign a title sponsor.",
          nxt="how we win it")
    LW, MX, MW, RX, RW = 3.5, 4.1, 2.95, 7.2, 5.68
    # 1. The fest
    section(s, 0.45, TOP, LW, 1, "The fest we are selling")
    text(s, 0.45, TOP + 0.31, LW, 7.0 - TOP - 0.31, [
        [("CampusFest Mumbai: ", {"bold": True}), ("3 days in mid-February 2027, at a campus in central Mumbai.", {})],
        [("Footfall goal: ", {"bold": True}), ("50,000 students from 60+ colleges. Umang (NMIMS, Mumbai) gets 50–80K.", {})],
        [("What brings people in: ", {"bold": True}), ("a pronite (concert night) with a famous artist, comedy, celebrity talks, 30+ competitions, creator meetups, food.", {})],
        [("What a sponsor gets: ", {"bold": True}), ("50,000 students in one place: samples, stalls, creator posts, and being the only brand of its type.", {})],
        {"runs": [("Why Mumbai", {"bold": True})], "space": 1},
        {"runs": [("HUL, P&G, Marico, Godrej, Nykaa and the big media agencies are based here, so we can meet them in person", {})], "bullet": True, "space": 1},
        {"runs": [("Students already fill big fests here: Mood Indigo, Techfest, Umang", {})], "bullet": True, "space": 1},
        {"runs": [("Most firms close their year in March, so February is when unspent budgets get used", {})], "bullet": True, "space": 9},
        [("Second choice: Delhi NCR. ", {"bold": True}), ("It has as many students (Delhi University alone has 90+ colleges), and PepsiCo, Coca-Cola and Nestlé are in Gurugram. "
          "But Delhi's college fests crowd into Feb–March, so brands split their money across many of them, and we know more people in Mumbai who can introduce us to brands.", {})],
    ], size=10, fill=TINT, inset=0.14, name="Fest", space=8)

    # 2. Where we start
    section(s, MX, TOP, 12.88 - MX, 2, "Where we start: last year's fest (RISA's data, as of 20 Apr 2025)", "DATA")
    sw = 1.85
    stats = [("24", "brands signed (the goal was 28)"), ("₹22.4L", "promised: ₹20L in money + ₹2.4L in goods (barter)"),
             ("₹2L", "biggest single deal, so no title sponsor")]
    for i, (b, t) in enumerate(stats):
        stat(s, MX + i * (sw + 0.12), TOP + 0.31, sw, 0.9, b, t, f"Stat {i+1}")
    n = len(stats); tx = MX + n * (sw + 0.12)
    text(s, tx, TOP + 0.31, 12.88 - tx, 0.9, [
        [("What this shows: ", {"bold": True, "color": NAVY}), ("brands will pay to reach our students. What was missing: bigger packages, and checking that the money arrives.", {})]],
        size=10, inset=0.06, name="Stat takeaway")

    # 3. How big can it be
    Y3 = TOP + 1.33
    section(s, MX, Y3, MW, 3, "How big can this be?", "SOURCE")
    bx = [("What big fests raise", "Mood Indigo (IIT Bombay) has reported ₹1 Cr+ from sponsors, Techfest ₹1.58 Cr. Old figures; today's are higher.", 0.86),
          ("What sponsors pay today", "Amity's 2025 price list: ₹50L for title, ₹40L for \"powered by\". Its top five packages add up to ₹1.8 Cr.", 0.86),
          ("Our size", "50,000 students: about a third of Mood Indigo's ~1.45 lakh.", 0.7)]
    y = Y3 + 0.32
    for i, (h, b, hh) in enumerate(bx):
        text(s, MX, y, MW, hh, [[(h, {"bold": True, "size": 10, "color": NAVY})], [(b, {"size": 10})]], fill=TINT, inset=0.09, space=1, name=f"Benchmark {i+1}")
        y += hh + 0.08
    text(s, MX, y + 0.02, MW, 7.0 - y - 0.02, [[("So: ", {"bold": True, "color": NAVY}), ("₹1 Cr, the low end of what big fests raise, fits our size. ₹1.5 Cr, the high end, is our stretch.", {"bold": True})]],
         size=10, name="Sizing conclusion")

    # 4. Bottom-up
    section(s, RX, Y3, RW, 4, "How we reach ₹1 Cr, package by package", "ESTIMATE")
    text(s, RX, Y3 + 0.32, RW, 0.24, [[("Contact", {"bold": True}), (" (we reach out) → ", {}), ("Meet", {"bold": True}), (" → ", {}), ("Offer", {"bold": True}), (" (we send a price) → ", {}), ("Sign", {"bold": True}), (" (they say yes)", {})]],
         size=10, color=INK2, name="Funnel terms", space=0)
    rows = [["Package", "What the sponsor gets", "Price", "Contact", "Meet", "Offer", "Sign", "Value"],
            ["Associate", "\"Powered by\" in fest name", "₹15L", "15", "7", "4", "2", "₹30L"],
            ["Category", "Only brand of its type", "₹5L", "35", "20", "13", "8", "₹40L"],
            ["Event & stage", "Name on an event or stage", "₹2.5L", "40", "30", "20", "12", "₹30L"],
            ["Standard", "Stall, samples or logo", "₹0.9L", "110", "70", "52", "40", "₹36L"],
            ["Total", "", "", "200", "127", "89", "62", "₹1.36 Cr"]]
    table(s, RX, Y3 + 0.6, RW, rows, [0.98, 1.72, 0.52, 0.64, 0.46, 0.5, 0.42, 0.72], size=10, head_size=10, num_cols=(2, 3, 4, 5, 6, 7), bold_rows=(5,), name="Model table",
          wrap_h=[0.27] * 6)
    text(s, RX, 5.42, RW, 7.0 - 5.42, [
        [("₹1.36 Cr signed × 88% paid in money × 85% received before the fest = ", {"bold": True}), ("₹1.02 Cr", {"bold": True, "color": NAVY})],
        [("Stretch: ", {"bold": True}), ("add a ₹40L title sponsor, one more associate and 8 more smaller deals: ₹2.1 Cr signed, ", {}), ("₹1.57 Cr", {"bold": True, "color": NAVY}), (" before the fest.", {})],
        [("No title sponsor is needed for ₹1 Cr. Meeting and signing rates come from last year (slide 2), set lower for bigger brands. 127 meetings for 10 people over 10 weeks is about 1.3 each per week.", {"color": INK2})]],
        size=10, name="Cash bridge", space=3)
    source(s, "Sources: RISA sponsor data (CampusFest 2025). Mood Indigo: DNA India; IIT Bombay news (2018–19). Techfest: Wikipedia. Umang: sponsormyevent.com. Amity UNIFEST 2025 sponsorship page. Labels: DATA = RISA's 2025 records · SOURCE = public figures · ESTIMATE = our assumption (footfall, prices, rates).")
    s.notes_slide.notes_text_frame.text = (
        "This slide is the opportunity.\n"
        "Where we start: last year 24 brands signed for Rs 22.4L. The biggest deal was Rs 2L, and nobody tracked whether the money came in. Brands do pay to reach our students; we sold small deals and did not collect.\n"
        "The fest: 3 days in Mumbai, 50,000 students, with the pronite (the concert night) as the main draw. That is what sponsors pay for.\n"
        "Why Mumbai over Delhi NCR: Delhi has as many students and big brands in Gurugram, but its college fests all fall in February and March, so brands split their budgets. In Mumbai we know more people who can introduce us to brands, and introductions won every deal last year.\n"
        "How big: big fests have reported Rs 1 to 1.6 Cr from sponsors. We are about a third of Mood Indigo's size and have never sold a deal above Rs 2L, so Rs 1 Cr is our target and Rs 1.5 Cr our stretch.\n"
        "Package by package: 62 deals and Rs 1.36 Cr signed, without a title sponsor. 88% is paid in money, and 85% of that arrives before the fest because half is due at signing. That gives Rs 1.02 Cr.\n"
        "Stretch: a Rs 40L title sponsor plus a few more deals takes it to about Rs 1.57 Cr.\n"
        "Next: how we win those 62 sponsors.")
    return s


# ======================= SLIDE 2: HOW WE WIN IT =======================
def slide2():
    s = new_slide()
    frame(s, 2, "We win through people brands trust, bigger packages and early payment",
          "To reach ₹1 Cr we need 62 sponsors and some bigger deals. Last year's data shows which ways of finding brands work. One simple score decides where the team spends its time.",
          nxt="how we stay on track")
    W = 12.43
    # 1. What last year taught us: six channels in one strip
    section(s, 0.45, TOP, W, 1, "What last year taught us, and what we stop", "DATA")
    ch = [("Introductions", "8 brands, 8 met, 8 signed", True), ("Creator referrals", "19 brands, 15 met, 9 signed", True), ("Interest form", "17 brands, 13 met, 7 signed", True),
          ("Mass email", "91 brands, 7 met, 0 signed", False), ("LinkedIn messages", "37 brands, 10 met, 0 signed", False), ("Chasing quiet brands", "20 brands, 7 met, 0 signed", False)]
    bw = (W - 5 * 0.1) / 6
    for i, (h, b, warm) in enumerate(ch):
        text(s, 0.45 + i * (bw + 0.1), TOP + 0.31, bw, 0.5, [[(h, {"bold": True, "color": GREEN if warm else RED})], [(b, {})]],
             size=10, fill=GREEN_T if warm else RED_T, inset=0.08, space=0, name=f"Channel {i+1}")
    text(s, 0.45, TOP + 0.86, W, 0.26, [
        [("Green = warm ", {"bold": True, "color": GREEN}), ("(the brand reaches us through someone it trusts): 44 brands → 24 deals, so we grow these. ", {}),
         ("Red = cold ", {"bold": True, "color": RED}), ("(brands that don't know us): 148 brands → 0 deals, so we stop them, except a 40-brand email test.", {})]],
        size=10, name="2025 takeaway", space=0)

    # 2. Five strategies, full width
    Y2 = TOP + 1.18
    section(s, 0.45, Y2, W, 2, "Five strategies, ranked by score", "ESTIMATE")
    text(s, 0.45, Y2 + 0.3, W, 0.38, [
        [("Score = Value × Confidence ÷ Effort", {"bold": True, "color": NAVY}), (" (higher = start first).  ", {}), ("Value: ", {"bold": True}), ("money in the bank by opening day (barter: costs we no longer pay).  ", {}),
         ("Confidence: ", {"bold": True}), ("0.8 = worked with these brands, 0.6 = worked but now bigger, 0.35 = never tried.  ", {}), ("Effort: ", {"bold": True}), ("weeks of one person's time.", {})]],
        size=10, color=INK2, space=0, name="Formula")
    G, A, B = GREEN, AMBER, NAVY
    M = {"color": INK2}
    nb = " "
    def wk(a, b): return f"weeks{nb}{a}{nb}to{nb}{b}"
    rows = [["#", "What we do", "Why (last year's data)", "Team · cost · weeks", "Value", "Confidence", "Effort", "Score", "Decision"],
            [[("1", {"bold": True})], [("Ask for money early: ", {"bold": True}), ("50% at signing, the rest 10 days before the fest. No logo until paid; 3% off for paying early.", {})],
             "Last year nobody tracked payments. Lifts on-time money from ~60% to 85%.", [(f"1 person, part-time · ₹1.8L · {wk(1, 12)}", M)], "₹29.9L", "0.7", "4", [("5.2", {"bold": True})], [("Start week 1", {"bold": True, "color": G})]],
            [[("2", {"bold": True})], [("Bring back last year's 24 sponsors: ", {"bold": True}), ("early-bird price first; move small ones up to bigger packages.", {})],
             "They said yes before. 14 deals, ₹34.5L signed.", [(f"2 seniors · ₹0.3L · {wk(1, 4)}", M)], "₹25.8L", "0.8", "8", [("2.6", {"bold": True})], [("Main focus", {"bold": True, "color": G})]],
            [[("3", {"bold": True})], [("Barter for things we'd buy anyway: ", {"bold": True}), ("drinks, food, printing, T-shirts, cabs, hotels. Only real costs; money first.", {})],
             "4 brands gave ₹2.4L of goods. Goal: ₹12L, kept apart from the ₹1 Cr.", [(f"1 person, half-time · ₹0.1L · {wk(1, 8)}", M)], "₹12L saved", "0.6", "4", [("1.8", {"bold": True})], [("Start week 1", {"bold": True, "color": G})]],
            [[("4", {"bold": True})], [("Warm introductions: ", {"bold": True}), ("alumni and media agencies reach the people who decide; creators and college clubs get a fee once a brand they bring pays.", {})],
             "Best route: 8 of 8 introduced brands met us; creator referrals, 19 brands → 9 deals. 36 deals, ₹62.5L signed.", [(f"3 people + alumni and creators · ₹2L · {wk(1, 9)}", M)], "₹46.8L", "0.6", "22", [("1.3", {"bold": True})], [("Main focus", {"bold": True, "color": G})]],
            [[("5", {"bold": True})], [("Big packages around the concert night: ", {"bold": True}), ("two ₹15L \"powered by\" deals; ₹40L title for the stretch. Custom offers only once the brand names its budget owner.", {})],
             "Never tried: no deal was above ₹2L. ₹30L in the target, ₹55L more in the stretch.", [(f"2 seniors · ₹0.8L · {wk(1, 5)}", M)], "₹22.4L", "0.35", "10", [("0.8", {"bold": True})], [("Try, capped", {"bold": True, "color": A})]]]
    table(s, 0.45, Y2 + 0.72, W, rows, [0.28, 3.85, 2.85, 1.75, 0.82, 0.88, 0.58, 0.55, 1.0], size=10, head_size=10, num_cols=(4, 5, 6, 7), name="Ranked strategies",
          wrap_h=[0.28] + [0.42] * 5)
    text(s, 0.45, 6.58, W, 0.42, [
        [("The values overlap, so they don't add up: ", {"bold": True}), ("strategy 1 makes 85% of each deal arrive in time; strategies 2 to 5 and the interest form bring the deals (₹1.02 Cr). ", {}),
         ("Total cost: about ₹5L, 5% of the target", {"bold": True}), (", mostly discounts and rewards paid after brands pay. Try, capped = at most 10 weeks of effort, with a stop date.", {})]],
        size=10, color=INK2, space=0, name="Overlap note")
    source(s, "Last year's figures: RISA sponsor data (CampusFest 2025, as of 20 Apr 2025). Value per strategy = its signed value (slide 1) × 88% paid in money × 85% received before the fest. Strategy 1 assumes about 60% would arrive in time without it. Team, cost, confidence and effort are our estimates. The interest form keeps running (17 brands → 7 deals last year).")
    s.notes_slide.notes_text_frame.text = (
        "This slide is how we win the Rs 1 Cr.\n"
        "Last year every deal came from warm routes, where a brand reached us through someone it trusts: an introduction, a creator's referral, or our interest form. 44 brands, 24 deals. Cold outreach (mass email, LinkedIn, chasing quiet brands) reached 148 brands and signed none, so we stop it, apart from a small 40-brand email test.\n"
        "Every strategy gets one score: value before the fest x confidence / effort.\n"
        "Ranking: 1) ask for money early, because it raises how much of every deal arrives in time, for little effort. No logo goes up until a brand pays. 2) bring back last year's sponsors. 3) barter for things we would buy anyway, which saves Rs 12L of costs and is kept separate from the cash target. We only take barter for real costs, and always ask for money first. 4) warm introductions: alumni and media agencies open doors to the people who decide, and creators and college clubs earn a fee once a brand they bring pays. 5) big packages around the concert night: never tried, so capped and given a stop date. It also decides whether we reach the Rs 1.5 Cr stretch.\n"
        "Each strategy has a team, a cost and a time window. The values overlap: strategy 1 is what makes 85% of each deal arrive in time, and strategies 2 to 5 bring the deals. Total cost is about Rs 5L, 5% of the target, and the biggest parts (discounts and referral rewards) are paid only after brands pay.\n"
        "Next: how we know early whether each strategy is working.")
    return s


# ======================= SLIDE 3: HOW WE STAY ON TRACK =======================
def slide3():
    s = new_slide()
    frame(s, 3, "Within five weeks we'll know if ₹1 Cr is on track",
          "Money arrives late, so each strategy gets one early sign that moves in 2–5 weeks and tests its biggest risk. Each sign has a deadline and a clear next step, so we can change course while 6+ of the 12 weeks are left.")
    W = 12.43
    section(s, 0.45, TOP, W, 1, "Early signs, checked every week", "ESTIMATE")
    text(s, 0.45, TOP + 0.3, W, 0.24, [[("How to read: ", {"bold": True}), ("Scale up", {"bold": True, "color": GREEN}), (" = add people or money  ·  ", {}), ("Fix", {"bold": True, "color": AMBER}),
                                    (" = keep going, change the approach  ·  ", {}), ("Stop", {"bold": True, "color": RED}), (" = move the people to a stronger strategy", {})]], size=10, color=INK2, name="How to read", space=0)
    hdr = ["Strategy (slide 2)", "Early sign and deadline", "What could go wrong", "Scale up if", "Fix if", "Stop if"]
    data = [
        ("1  Ask for money early", "Signed brands paying the first 50% within 14 days, by week 4", "Brands sign, then their finance team pays late", "70%+: add automatic reminders", "40–70%: owner calls within 2 days", "Under 40%: no logo until paid; count only paid deals"),
        ("2  Bring back last year's sponsors", "Meetings booked with last year's 24 sponsors, by week 2", "Their marketing head changed and doesn't know us", "15+: offer bigger packages", "8–14: a senior member calls with last year's results", "Under 8 by week 3: move people to introductions"),
        ("3  Barter for costs", "Share of the ₹12L list agreed, by week 4", "Brands offer goods we don't need", "50%+: add more items to the list", "25–50%: ask last year's barter brands", "Under 25% by week 6: buy the items"),
        ("4  Warm introductions", "Introductions and referrals that become meetings, by week 3 (last year: 79–100%)", "Introductions go to junior people, or referred brands don't fit", "50%+: recruit more alumni and creators", "30–50%: give them a short list of brands; raise the reward", "Under 30%: keep only those whose brands meet us"),
        ("5  Big packages", "₹15L+ brands in talks with a named budget owner, by week 5", "No buyer, or weeks lost on custom offers", "3+: pitch the title package to their top bosses", "1–2: offer category packages too", "None by week 6: drop the big packages"),
        ("Test: cold email to 40 brands", "Meetings per 25 emails, by week 2", "Wastes time again, as it did last year", "3+: try 80 brands", "1–2: rewrite the offer", "Under 1: stop for good"),
    ]
    rows = [hdr] + [[[(r[0], {"bold": True})], r[1], r[2], r[3], r[4], r[5]] for r in data]
    fills = {("col", 3): GREEN_T, ("col", 4): AMBER_T, ("col", 5): RED_T, (0, 3): GREEN_T, (0, 4): AMBER_T, (0, 5): RED_T}
    table(s, 0.45, TOP + 0.6, W, rows, [1.95, 2.55, 2.25, 1.85, 1.95, 1.9], size=10, head_size=10, fills=fills, name="Signals table",
          wrap_h=[0.28] + [0.42] * 6)

    # Bottom strip: weekly rhythm, back-test, closing
    YB = 5.42
    w1, w2 = 5.55, 3.32; w3 = W - w1 - w2 - 0.24
    section(s, 0.45, YB, w1, 2, "How we run it every week")
    text(s, 0.45, YB + 0.3, w1, 7.0 - YB - 0.3, [
        {"runs": [("Monday: ", {"bold": True}), ("the Growth Center, our live dashboard on RISA's data, marks each way of finding brands Scale up, Watch, Fix or Stop.", {})], "bullet": True},
        {"runs": [("AI assistant: ", {"bold": True}), ("answers questions like \"which deals are stuck?\" and suggests tasks. If the data can't answer, it says so. A person must click Confirm.", {})], "bullet": True},
        {"runs": [("Thursday: ", {"bold": True}), ("money received vs promised, deal by deal, plus barter. Brands 7+ days late get a call, and their logo waits.", {})], "bullet": True, "space": 0},
    ], size=10, fill=TINT, inset=0.09, space=2, name="Weekly rhythm")
    x2 = 0.45 + w1 + 0.12
    section(s, x2, YB, w2, 3, "Tested on last year's data", "DATA")
    text(s, x2, YB + 0.3, w2, 7.0 - YB - 0.3, [[("A week before that fest, these rules would have stopped mass email, flagged LinkedIn and chasing quiet brands, and found ", {}), ("12 deals worth ₹9.05L", {"bold": True}), (" stuck for 14+ days.", {})]],
         size=10, fill=TINT, inset=0.1, name="Back-test")
    x3 = x2 + w2 + 0.12
    text(s, x3, YB + 0.3, w3, 7.0 - YB - 0.3, [[("₹1 Cr is a plan with checkpoints, not a hope: 62 sponsors, bigger packages, money paid early, barter for real costs, and a weekly check on when to push or change course.", {"bold": True, "color": WHITE, "size": 10})]],
         fill=NAVY, inset=0.12, anchor=MSO_ANCHOR.MIDDLE, name="Closing")
    source(s, "Live dashboard: shreshthhaa.github.io/risa-growth-apm  ·  Data, method and sources: github.com/shreshthhaa/risa-growth-apm. Limits are set from last year's results and reviewed after week 4. Labels: DATA = RISA's 2025 records · ESTIMATE = our assumption.", w=8.8)
    s.notes_slide.notes_text_frame.text = (
        "This slide is how we make sure the plan happens.\n"
        "Money shows up late, so each strategy gets one early sign that moves in weeks 2 to 5, a deadline, and three rules: scale up, fix, or stop. Each sign tests that strategy's biggest risk, for example brands paying late, or introductions going to people who can't decide.\n"
        "Examples: if fewer than 40% of signed brands pay their first half by week 4, no logo goes up until they pay, and we stop counting unpaid deals in the forecast. If less than a quarter of the barter list is agreed by week 6, we buy those items and move people to money deals. If no brand worth Rs 15L+ is in talks by week 6, we drop the big packages and sell category packages instead.\n"
        "We run it every week in the Growth Center, a live dashboard that applies these rules, with an AI assistant that explains the numbers, says so when the data can't answer, and suggests tasks a person must confirm.\n"
        "Tested on last year's data: a week before the fest, these rules would have stopped mass email and found 12 deals worth Rs 9.05L stuck at the same step for two weeks or more.\n"
        "Close: Rs 1 Cr is a plan with checkpoints, not a hope.")
    return s


for i, fn in enumerate((slide1, slide2, slide3), 1):
    if only and i != only: continue
    fn()
prs.save(out)
print("saved", out)
