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
NAVY = RGBColor(0x1D, 0x2B, 0x5C); TINT = RGBColor(0xF0, 0xF2, 0xF7); LINE = RGBColor(0xD5, 0xD9, 0xE3)
GREEN = RGBColor(0x2F, 0x6F, 0x47); RED = RGBColor(0xB8, 0x41, 0x2C); AMBER = RGBColor(0x8A, 0x5D, 0x00); WHITE = RGBColor(0xFF, 0xFF, 0xFF)
GREEN_T = RGBColor(0xE4, 0xF0, 0xE7); RED_T = RGBColor(0xF7, 0xE6, 0xE2); AMBER_T = RGBColor(0xF6, 0xEE, 0xD6)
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
        bg.fill.solid(); bg.fill.fore_color.rgb = fill; bg.line.fill.background(); bg.shadow.inherit = False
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


def set_borders(cell, bottom="D5D9E3", w=9525, top=None, tw=9525):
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
            c.fill.fore_color.rgb = f if f is not None else (TINT if ri == 0 else WHITE)
            set_borders(c, "151515" if ri == 0 else "D5D9E3", 12700 if ri == 0 else 9525,
                        top=None if ri == 0 else ("151515" if ri == 1 else "D5D9E3"), tw=12700 if ri == 1 else 9525)
            tf = c.text_frame; tf.word_wrap = True
            runs = val if isinstance(val, list) else [(str(val), {})]
            p = tf.paragraphs[0]
            for t, o in runs:
                r = p.add_run(); r.text = t
                run_fmt(r, size=o.get("size", head_size if ri == 0 else size), bold=o.get("bold", ri == 0 or ri in bold_rows), color=o.get("color", INK2 if ri == 0 else INK))
            if ci in num_cols: p.alignment = PP_ALIGN.RIGHT
    return tbl




STORY = ["The opportunity", "How we win it", "How we stay on track"]


def frame(slide, n, title, lead, nxt=None):
    text(slide, 0.45, 0.26, 2.6, 0.32, [[("RISA", {"font": HEAD, "size": 14}), ("   Sponsorship plan", {"size": 10, "color": INK2})]], name="Header")
    runs = []
    for i, label in enumerate(STORY, 1):
        on = i == n
        runs.append((f"{i}  {label}", {"size": 10, "bold": on, "color": NAVY if on else MUTED}))
        if i < 3: runs.append(("     →     ", {"size": 10, "color": MUTED}))
    text(slide, 3.3, 0.28, 6.4, 0.3, [runs], align=PP_ALIGN.CENTER, name="Story bar")
    text(slide, 9.7, 0.28, 3.2, 0.3, [[("Shreshtha Agarwal  ·  IIT Bombay", {"size": 10, "color": INK2, "bold": True})]], align=PP_ALIGN.RIGHT, name="Name")
    text(slide, 0.45, 0.66, 12.45, 0.92, [[(title, {"font": HEAD, "size": 22})]], name="Title", space=0)
    text(slide, 0.45, 1.56, 12.4, 0.66, [[(lead, {"size": 12, "color": INK2})]], name="Lead", space=0)
    foot = [(f"{n} / 3", {"size": 9, "color": MUTED, "bold": True})]
    if nxt: foot = [(f"Next: {nxt}  →    ", {"size": 9.5, "color": NAVY, "bold": True})] + foot
    text(slide, 9.4, 7.08, 3.5, 0.25, [foot], align=PP_ALIGN.RIGHT, name="Next")


def section(slide, x, y, w, num, label):
    text(slide, x, y, w, 0.28, [[(f"{num}  ", {"font": HEAD, "size": 12, "color": NAVY}), (label.upper(), {"size": 10.5, "bold": True, "color": NAVY})]], name=f"Section {num}", space=0)


def source(slide, s, w=8.8):
    text(slide, 0.45, 7.05, w, 0.4, [[(s, {"size": 8, "color": MUTED})]], name="Sources", space=0)


def stat(slide, x, y, w, h, big, small, name):
    text(slide, x, y, w, h, [[(big, {"font": HEAD, "size": 19, "color": NAVY})], [(small, {"size": 9})]], fill=TINT, inset=0.1, space=1, name=name)


# ======================= SLIDE 1: THE OPPORTUNITY =======================
def slide1():
    s = prs.slides.add_slide(BLANK)
    frame(s, 1, "A 50,000-student Mumbai fest can bank ₹1.5 Cr of sponsorship before opening day",
          "Last year brands paid to be at our fest, but we sold only small deals and never tracked whether the money arrived. With bigger packages and payment terms that bring cash in early, the same kind of team can raise about 7× more, in the bank before the gates open. Stretch goal: ₹2.1 Cr.",
          nxt="how we win it")
    # 1. The fest
    section(s, 0.45, 2.32, 3.45, 1, "The fest we are selling")
    text(s, 0.45, 2.64, 3.45, 4.36, [
        [("CampusFest Mumbai: ", {"bold": True}), ("3 days in mid-Feb 2027 at a central Mumbai campus.", {})],
        [("Footfall target ", {"bold": True}), ("(people through the gates): ", {"color": INK2}), ("50,000 from 60+ colleges. Umang (NMIMS, Mumbai) draws 50–80K.", {})],
        {"runs": [("What draws the crowd", {"bold": True})], "space": 1},
        {"runs": [("Pronite: ", {"bold": True}), ("the headline-artist concert night", {})], "bullet": True, "space": 1},
        {"runs": [("Comedy night and celebrity talks", {})], "bullet": True, "space": 1},
        {"runs": [("30+ competitions: dance, music, fashion, debate, esports, hackathon", {})], "bullet": True, "space": 1},
        {"runs": [("Creator meetups, workshops, food and flea market", {})], "bullet": True, "space": 4},
        [("What a sponsor gets: ", {"bold": True}), ("50,000 students in one place, product sampling, branded zones, being the only brand of its kind at the fest, and posts by creators.", {})],
        {"runs": [("Why Mumbai", {"bold": True})], "space": 1},
        {"runs": [("HUL, P&G, Marico, Godrej and Nykaa head offices: we pitch face to face", {})], "bullet": True, "space": 1},
        {"runs": [("Proven campus market: Mood Indigo, Techfest, Umang", {})], "bullet": True, "space": 1},
        {"runs": [("Feb fest = Jan–Mar, when brands spend what is left of the year's budget", {})], "bullet": True, "space": 1},
        {"runs": [("Media agencies (firms that buy events for many brands) are based here", {})], "bullet": True, "space": 3},
        [("Runner-up: Delhi NCR. ", {"bold": True, "color": INK2}), ("Mumbai wins because our network of people who can introduce us is deepest here.", {"color": INK2})],
    ], size=9.5, fill=TINT, inset=0.13, name="Fest", space=4)

    # 2. Where we start
    section(s, 4.05, 2.32, 8.83, 2, "Where we start: CampusFest 2025, last year's edition (RISA's data)")
    sw = 1.62
    stats = [("24", "sponsors signed (the goal was 28)"), ("₹22.4L", "committed: ₹20L cash + ₹2.4L in-kind*"),
             ("₹2L", "biggest single deal, so no main sponsor for the fest"), ("₹0", "recorded as actually received")]
    for i, (b, t) in enumerate(stats):
        stat(s, 4.05 + i * (sw + 0.12), 2.64, sw, 0.86, b, t, f"Stat {i+1}")
    text(s, 4.05 + 4 * (sw + 0.12), 2.64, 8.83 - 4 * (sw + 0.12), 0.86, [
        [("What it tells us: ", {"bold": True, "color": NAVY}), ("brands do pay to reach our students. What was missing: big packages, and making sure the money arrives.", {"size": 9})], [("*In-kind: goods or services instead of money.", {"size": 8.5, "color": INK2})]],
        size=9.5, inset=0.08, name="Stat takeaway")

    # 3. How big can it be
    section(s, 4.05, 3.68, 3.1, 3, "How big can this be?")
    text(s, 4.05, 3.96, 3.1, 0.25, [[("Public benchmarks only", {"size": 9, "color": INK2, "italic": True})]], name="Bench note", space=0)
    bx = [("What big fests raise", "Mood Indigo (IIT Bombay) has reported over ₹1 Cr and Techfest ₹1.58 Cr in sponsorship. Both figures are years old; today's are higher."),
          ("What sponsors pay today", "Amity's UNIFEST 2025 rate card: title ₹50L, \"powered by\" ₹40L. Its top five packages add up to ₹1.8 Cr."),
          ("Our reach", "50,000 footfall is about a third of Mood Indigo's ~1.45 lakh (IIT Bombay).")]
    y = 4.22
    for i, (h, b) in enumerate(bx):
        hh = 0.72 if i < 2 else 0.55
        text(s, 4.05, y, 3.1, hh, [[(h, {"bold": True, "size": 9.5, "color": NAVY})], [(b, {"size": 9})]], fill=TINT, inset=0.09, space=1, name=f"Benchmark {i+1}")
        y += hh + 0.08
    text(s, 4.05, y + 0.02, 3.1, 0.75, [[("So: ", {"bold": True, "color": NAVY}), ("a ₹1.5 Cr base, in line with what big fests report, with our packages priced about 20% below Amity's card. ₹2.1 Cr stretch.", {"bold": True})]],
         size=9.5, name="Sizing conclusion")

    # 4. Bottom-up
    section(s, 7.3, 3.68, 5.58, 4, "₹1.5 Cr, built from the bottom up")
    text(s, 7.3, 3.96, 5.58, 0.25, [[("Prospects", {"bold": True}), (" brands we approach → ", {}), ("Meetings", {"bold": True}), (" brands that meet us → ", {}), ("Proposals", {"bold": True}), (" priced offers → ", {}), ("Signed", {"bold": True}), (" deal agreed", {})]],
         size=8.5, color=INK2, name="Funnel terms", space=0)
    rows = [["Package", "What the sponsor gets", "Price", "Prospects", "Meetings", "Proposals", "Signed", "Value"],
            ["Title", "Fest carries their name", "₹40L", "10", "6", "4", "1", "₹40L"],
            ["Associate", "\"Powered by\" billing", "₹15L", "20", "9", "5", "3", "₹45L"],
            ["Category", "Only brand of its kind", "₹5L", "45", "28", "19", "10", "₹50L"],
            ["Event & stage", "Owns one event or stage", "₹2.5L", "40", "30", "20", "12", "₹30L"],
            ["Standard", "Stall, sampling or listing", "₹0.9L", "120", "75", "55", "42", "₹37.8L"],
            ["Total", "", "", "235", "148", "103", "68", "₹2.03 Cr"]]
    table(s, 7.3, 4.24, 5.58, rows, [0.85, 1.62, 0.46, 0.58, 0.55, 0.6, 0.45, 0.67], size=8.5, head_size=7.5, num_cols=(2, 3, 4, 5, 6, 7), bold_rows=(6,), name="Model table",
          wrap_h=[0.26] + [0.26] * 6)
    text(s, 7.3, 6.3, 5.58, 0.7, [
        [("₹2.03 Cr signed × 88% paid in cash × 85% received before the fest = ", {"bold": True}), ("₹1.52 Cr", {"bold": True, "color": NAVY})],
        [("Meeting and closing rates come from 2025's results (slide 2), trimmed for bigger brands. 148 meetings ÷ a team of 10 ÷ 10 weeks ≈ 1.5 each a week.", {"size": 8.5, "color": INK2})]],
        size=10, name="Cash bridge", space=1)
    source(s, "Sources: RISA sponsor dataset (CampusFest 2025). Mood Indigo: DNA India; IIT Bombay news (2018–19). Techfest: Wikipedia. Umang: sponsormyevent.com. Amity UNIFEST'25 sponsorship page. Footfall, prices, package mix, cash share and collection rate are assumptions (see README).")
    s.notes_slide.notes_text_frame.text = (
        "Story so far: this is the opportunity.\n"
        "Start with where we are: last year 24 brands signed for Rs 22.4L, the biggest deal was Rs 2L, and none of the money was recorded as received. Brands clearly pay to reach our students; we just sold small and didn't collect.\n"
        "The fest: 3 days in Mumbai, 50,000 people, with a pronite (the concert night) as the main draw. That's what sponsors buy.\n"
        "How big: big fests have publicly reported Rs 1-1.6 Cr in sponsorship (years ago), and Amity's 2025 rate card asks Rs 25-50L per top package. So Rs 1.5 Cr is realistic for a 50K fest.\n"
        "Bottom-up check: five packages, each run through a funnel with last year's conversion rates. 68 deals, Rs 2.03 Cr signed. 88% is cash, and 85% of that arrives before the fest because half is due at signing: Rs 1.52 Cr.\n"
        "Next slide: how we win those 68 sponsors.")
    return s


# ======================= SLIDE 2: HOW WE WIN IT =======================
def slide2():
    s = prs.slides.add_slide(BLANK)
    frame(s, 2, "We win it the way 2025's deals were actually won: through people who vouch for us, with bigger packages, paid upfront",
          "Slide 1's ₹1.5 Cr needs 68 sponsors and bigger deals. Last year's data shows which doors open; one scoring rule decides where the team spends its time.",
          nxt="how we stay on track")
    section(s, 0.45, 2.32, 3.75, 1, "What 2025 taught us")
    text(s, 0.45, 2.62, 3.75, 1.02, [
        [("Warm channel: ", {"bold": True, "color": GREEN}), ("the brand reaches us through someone it trusts: an introduction from an alumnus or partner, a creator's referral, or the brand filling in our interest form.", {})],
        [("Cold channel: ", {"bold": True, "color": RED}), ("we contact a brand with no prior link: mass email, LinkedIn messages, or chasing brands that went quiet.", {})]],
        size=9, fill=TINT, inset=0.09, space=2, name="Warm vs cold")
    rows = [["Channel (2025)", "Type", "Brands", "Met us", "Signed"],
            ["Introductions", "Warm", "8", "8", "8"], ["Creator referrals", "Warm", "19", "15", "9"], ["Interest form", "Warm", "17", "13", "7"],
            ["Mass email", "Cold", "91", "7", "0"], ["LinkedIn messages", "Cold", "37", "10", "0"], ["Chasing quiet brands", "Cold", "20", "7", "0"]]
    fills = {("row", 1): GREEN_T, ("row", 2): GREEN_T, ("row", 3): GREEN_T, ("row", 4): RED_T, ("row", 5): RED_T, ("row", 6): RED_T}
    table(s, 0.45, 3.74, 3.75, rows, [1.45, 0.55, 0.55, 0.6, 0.6], size=9, head_size=8, row_h=0.24, num_cols=(2, 3, 4), fills=fills, name="2025 channels")
    text(s, 0.45, 5.5, 3.75, 0.62, [
        [("Warm: 44 brands → 24 deals. ", {"bold": True, "color": GREEN}), ("Cold: 148 brands → 0 deals, ", {"bold": True, "color": RED}), ("with ₹14.4L of offers never signed. No deal was above ₹2L.", {})]],
        size=9.5, name="2025 takeaway")
    section(s, 0.45, 6.1, 3.75, 2, "How we choose")
    text(s, 0.45, 6.38, 3.75, 0.64, [
        [("Score = Pre-fest cash × Confidence ÷ Effort", {"bold": True, "size": 10.5, "color": NAVY})],
        [("Higher score = do it first. Each term is defined below the ranking.", {"size": 8.5, "color": INK2})]],
        fill=TINT, inset=0.09, space=1, name="Formula")

    section(s, 4.45, 2.32, 8.45, 3, "Five strategies, ranked by score")
    G, A, B = GREEN, AMBER, NAVY
    rows = [["#", "Strategy: what we do", "Why (evidence)", "Pre-fest cash", "Confidence", "Effort", "Score", "Call"],
            [[("1", {"bold": True})], [("Cash-first terms: ", {"bold": True}), ("every contract asks 50% at signing and the rest 10 days before the fest; same-day invoices; 3% off for paying early; one person owns collections", {})],
             "The goal is cash, and 2025 recorded ₹0 received. Raises the share collected before the fest from ~60% to 85% on all ₹1.79 Cr of cash deals", "₹44.6L", "0.70", "4", [("7.8", {"bold": True})], [("Do first", {"bold": True, "color": G})]],
            [[("2", {"bold": True})], [("Renew & upgrade 2025's 24 sponsors: ", {"bold": True}), ("go back to them first with an early-bird price; move small sponsors up to event or category packages", {})],
             "They have said yes before: the fastest route to cash. 14 deals, ₹38.6L signed", "₹28.9L", "0.80", "8", [("2.9", {"bold": True})], [("Double down", {"bold": True, "color": G})]],
            [[("3", {"bold": True})], [("Alumni & agency introductions: ", {"bold": True}), ("alumni in brand-marketing jobs and media agencies introduce us to decision-makers", {})],
             "2025's best channel: 8 of 8 introduced brands met us, 8 of 9 deals signed. 20 deals, ₹49L signed", "₹36.7L", "0.60", "14", [("1.6", {"bold": True})], [("Double down", {"bold": True, "color": G})]],
            [[("4", {"bold": True})], [("Title & associate packages around the pronite: ", {"bold": True}), ("one title (₹40L) and three associates (₹15L), with the concert night as the centrepiece", {})],
             "Untested (nothing above ₹2L in 2025), but 42% of the plan's value. Amity charges ₹50L for its title", "₹63.6L", "0.35", "16", [("1.4", {"bold": True})], [("Calculated bet", {"bold": True, "color": A})]],
            [[("5", {"bold": True})], [("Referral bounty: ", {"bold": True}), ("pay creators and college clubs a fixed fee when a brand they bring in pays its advance", {})],
             "Creator referrals: 19 brands → 9 deals in 2025. 18 deals, ₹19.4L signed", "₹14.5L", "0.60", "8", [("1.1", {"bold": True})], [("Scale", {"bold": True, "color": B})]]]
    table(s, 4.45, 2.62, 8.45, rows, [0.22, 3.05, 2.6, 0.62, 0.7, 0.48, 0.45, 0.95], size=8.5, head_size=7.5, num_cols=(3, 4, 5, 6), name="Ranked strategies",
          wrap_h=[0.27, 0.56, 0.42, 0.42, 0.42, 0.42])
    text(s, 4.45, 5.43, 8.45, 0.68, [
        [("Pre-fest cash: ", {"bold": True}), ("money received before opening day, from slide 1's model.  ", {}), ("Confidence (0–1): ", {"bold": True}), ("how strongly 2025 data backs it: 0.8 proven with these brands, 0.6 proven channel at a bigger scale, 0.35 untested.  ", {}),
         ("Effort: ", {"bold": True}), ("person-weeks (one person working for one week), the team's scarcest resource.", {})],
        [("Calls: ", {"bold": True}), ("Do first = start in week 1 · Double down = most of the team works here · Scale = grow step by step · Calculated bet = big upside, low certainty, so capped at 16 person-weeks with a stop date (slide 3).", {})]],
        size=8.5, color=INK2, space=2, name="Definitions")
    section(s, 4.45, 6.1, 8.45, 4, "What we stop, and why")
    cw = (8.45 - 2 * 0.12) / 3
    boxes = [("Mass email & LinkedIn", "128 brands, 23 offers, 0 signed in 2025. Cut to a 40-brand test that must earn its place back."),
             ("Chasing brands that went quiet", "20 brands, 10 offers, 0 signed. Silence was already their answer."),
             ("Counting barter toward the target", "In-kind deals inflate the headline but don't pay vendors. Taken only to replace a real cost.")]
    for i, (h, b) in enumerate(boxes):
        text(s, 4.45 + i * (cw + 0.12), 6.38, cw, 0.64, [[(h, {"bold": True, "color": RED, "size": 9.5})], [(b, {"size": 8.5})]], fill=RED_T, inset=0.08, space=1, name=f"Stop {i+1}")
    source(s, "2025 figures: RISA sponsor dataset. Cash per strategy = its signed value from slide 1 × 88% cash × 85% received before the fest. #1 assumes ~60% would arrive in time without these terms. Confidence and effort are judgement calls, shown so they can be challenged. The interest form keeps running (17 brands → 7 deals in 2025).")
    s.notes_slide.notes_text_frame.text = (
        "Story so far: slide 1 showed a Rs 1.5 Cr opportunity. This slide is how we win it.\n"
        "Evidence: in 2025 every deal came from warm channels, where a brand reached us through someone it trusts (an introduction, a creator referral, or our own interest form). 44 brands, 24 deals. Cold outreach (mass email, LinkedIn, chasing quiet brands) reached 148 brands and signed none.\n"
        "Method: every option gets one score = cash before the fest x confidence / effort.\n"
        "Ranking: 1) cash-first payment terms, because they raise how much of every deal arrives in time, for little effort. 2) renew last year's sponsors. 3) alumni and agency introductions, the proven channel, scaled up. 4) the title package built around the concert night: the explicit bet, big but untested, so capped and given a stop date. 5) a referral bounty for creators and clubs.\n"
        "We stop mass cold outreach and chasing quiet brands, and we don't count barter toward the cash target.\n"
        "Next slide: how we know early whether each strategy is working.")
    return s


# ======================= SLIDE 3: HOW WE STAY ON TRACK =======================
def slide3():
    s = prs.slides.add_slide(BLANK)
    frame(s, 3, "We'll know within five weeks if ₹1.5 Cr is on track: every strategy has an early signal, a deadline and a rule for what to do",
          "Money arrives late, so waiting for it is too slow. Each of slide 2's five strategies gets one early signal (a number that moves weeks before cash does) with a deadline. If it misses the bar, we change course while there is still time to recover.")
    section(s, 0.45, 2.32, 8.6, 1, "Early signals and rules, checked every week")
    text(s, 0.45, 2.6, 8.6, 0.26, [[("How to read the rules: ", {"bold": True}), ("Scale up", {"bold": True, "color": GREEN}), (" = add people or budget · ", {}), ("Change", {"bold": True, "color": AMBER}),
                                    (" = keep going but fix the approach · ", {}), ("Stop", {"bold": True, "color": RED}), (" = move the effort to a stronger strategy", {})]], size=9, color=INK2, name="How to read", space=0)
    hdr = ["Strategy (slide 2)", "Early signal and deadline", "Why it matters", "Scale up if", "Change if", "Stop if"]
    data = [
        ("1  Cash-first terms", "Share of signed deals paying the 50% advance within 14 days, by week 4", "Slide 1 assumes 85% of cash arrives before the fest", "≥70%: keep; add automatic reminders", "40–70%: collections owner calls within 48 h", "<40%: forecast only paid deals; escalate"),
        ("2  Renew & upgrade", "Renewal meetings booked out of 24, by week 2", "Fastest cash: 14 of the 68 deals", "≥15: offer upgrade packages", "8–14: senior team member calls, with last year's results", "<8 by week 3: move those people to introductions"),
        ("3  Alumni & agency introductions", "Share of introductions that become meetings, by week 3 (2025: 100%)", "Feeds ₹49L of category and event deals", "≥50%: recruit a second group of alumni", "30–50%: give alumni a shortlist of brands that fit", "<30%: shift effort to agencies and referrals"),
        ("4  Title & associate packages", "Brands worth ₹15L+ in negotiation, by week 5", "42% of the plan's value", "≥3: pitch their senior leaders with a pronite preview", "1–2: also sell category packages", "0 by week 6: drop the title package"),
        ("5  Referral bounty", "Referred brands per week that reach a meeting, by week 3", "Fills the standard and event packages", "≥8 a week: raise the cap", "3–8 a week: simpler form, bigger bounty", "<3 a week by week 4: end the bounty"),
        ("Guardrail: 40-brand cold test", "Meetings per 25 emails, by week 2", "Checks cheaply whether cold outreach can work", "≥3: widen to 80 brands", "1–2: rewrite the offer", "<1: stop for good"),
    ]
    rows = [hdr] + [[[(r[0], {"bold": True})], r[1], r[2], r[3], r[4], r[5]] for r in data]
    fills = {("col", 3): GREEN_T, ("col", 4): AMBER_T, ("col", 5): RED_T, (0, 3): GREEN_T, (0, 4): AMBER_T, (0, 5): RED_T}
    table(s, 0.45, 2.92, 8.6, rows, [1.35, 1.75, 1.45, 1.35, 1.4, 1.3], size=8.5, head_size=8, fills=fills, name="Signals table",
          wrap_h=[0.27] + [0.53] * 6)
    text(s, 0.45, 6.5, 8.6, 0.5, [[("Why these five: ", {"bold": True}), ("each is a point where the plan can break (brands won't pay upfront, sponsors don't return, introductions don't turn into meetings, no big brand engages, referrals don't flow). All five move within 2–5 weeks, leaving 6+ weeks of the 12-week drive to re-route.", {})]],
         size=9, name="Why these")

    section(s, 9.3, 2.32, 3.6, 2, "How we run it every week")
    text(s, 9.3, 2.62, 3.6, 2.55, [
        [("Growth Center: ", {"bold": True}), ("our live dashboard on RISA's sponsor data (link below).", {})],
        {"runs": [("Monday: ", {"bold": True}), ("it re-scores every campaign (one outreach channel, e.g. introductions) as Scale, Watch (between the bars), Fix (meetings happen but deals don't sign) or Stop, using these rules.", {})], "bullet": True},
        {"runs": [("AI copilot: ", {"bold": True}), ("an assistant inside the dashboard that answers questions such as \"which deals are stuck?\" from the same live data, and suggests tasks that only happen after a person clicks Confirm.", {})], "bullet": True},
        {"runs": [("Thursday: ", {"bold": True}), ("cash review: money received vs promised, deal by deal.", {})], "bullet": True},
    ], size=9, fill=TINT, inset=0.11, space=3, name="Weekly rhythm")
    section(s, 9.3, 5.27, 3.6, 3, "Proof on 2025 data")
    text(s, 9.3, 5.55, 3.6, 0.78, [[("A week before that fest, these rules would have stopped mass email, flagged LinkedIn and chasing quiet brands for fixing, and found ", {}), ("12 deals worth ₹9.05L", {"bold": True}), (" stuck at the same stage for 14+ days.", {})]],
         size=9, fill=TINT, inset=0.11, name="Back-test")
    text(s, 9.3, 6.4, 3.6, 0.62, [[("₹1.5 Cr is a plan with checkpoints, not a hope: 68 sponsors, bigger packages, cash upfront, and a weekly signal that says when to push or pivot.", {"bold": True, "color": WHITE, "size": 9.5})]],
         fill=NAVY, inset=0.11, anchor=MSO_ANCHOR.MIDDLE, name="Closing")
    source(s, "Live Growth Center: shreshthhaa.github.io/risa-growth-apm  ·  Code, data, assumptions and sources: github.com/shreshthhaa/risa-growth-apm (README). Thresholds are set from 2025 results and re-tuned after week 4.", w=8.8)
    s.notes_slide.notes_text_frame.text = (
        "Story so far: slide 1 showed the Rs 1.5 Cr opportunity, slide 2 how we win it. This slide shows how we make sure it happens.\n"
        "Cash shows up late, so each strategy gets one early signal that moves in weeks 2-5, a deadline, and three rules: scale up, change, or stop.\n"
        "Examples: if fewer than 40% of signed deals pay their advance by week 4, we stop counting unpaid deals in the forecast. If no brand worth Rs 15L+ is negotiating by week 6, we drop the title package and sell category packages instead.\n"
        "We run it weekly in the Growth Center, a live dashboard that applies these rules automatically, with an AI assistant that explains the numbers and proposes tasks a person must confirm.\n"
        "Proof: on last year's data, a week before the fest, these rules would have stopped mass email and found 12 deals worth Rs 9.05L stuck at the same stage for two weeks or more.\n"
        "Close: Rs 1.5 Cr is a plan with checkpoints, not a hope.")
    return s


for i, fn in enumerate((slide1, slide2, slide3), 1):
    if only and i != only: continue
    fn()
prs.save(out)
print("saved", out)
