"""Target model for the next edition (Mumbai, 3-day fest, Feb 2027).

Method: SCALE from public benchmarks, CONVERSION from our own 2025 data.
  1. Size the prize from public figures only:
     - Large fests have publicly reported crore-plus sponsorship for years: Mood Indigo (IIT Bombay) "over Rs 1 Cr"
       from 50+ corporates (DNA India) and Techfest Rs 1.58 Cr in one edition (Wikipedia). Those figures are a decade or
       more old, so today's levels are higher.
     - Current prices: Amity UNIFEST'25 publishes title Rs 50L, powered-by Rs 40L, platinum 35L, gold 30L, silver 25L;
       its top five packages alone add up to Rs 1.8 Cr.
     - Our reach: 50K footfall target, about a third of Mood Indigo's ~1.45 lakh (IIT Bombay, 2018-19).
     => Target Rs 1 Cr cash before the fest (bottom of that range: we are a third of Mood Indigo's size and have never
        sold a deal above Rs 2L); stretch Rs 1.5 Cr (top of the range, needs a title sponsor).
     The base case has NO title sponsor, so the target does not depend on a deal size we have never sold.
  2. Build the number bottom-up from sponsorship packages priced ~20% below Amity's card.
  3. Push each package through a funnel (prospects -> meetings -> proposals -> signed) using 2025 conversion rates.
  4. Convert signed value to cash collected before the fest (cash share x pre-fest collection rate).
Run: python3 -I analysis/model.py
"""
import json

TARGET = {"base": 10_000_000, "stretch": 15_000_000}   # Rs 1 Cr / 1.5 Cr cash before the fest
AMITY_TOP5 = 18_000_000                                # public: Amity UNIFEST'25 top five packages

# tier: (price, prospects, meetings, proposals, signed)
TIERS = {
 "base": {   # no title sponsor in the base case
  "Associate ('powered by')": (1_500_000,  15,  7,  4,  2),
  "Category partners":        (  500_000,  35, 20, 13,  8),
  "Event & stage partners":   (  250_000,  40, 30, 20, 12),
  "Standard partners":        (   90_000, 110, 70, 52, 40),
 },
 "stretch": {   # base + a title sponsor, one more associate and a few more deals
  "Title sponsor":            (4_000_000,  10,  6,  4,  1),
  "Associate ('powered by')": (1_500_000,  22, 10,  6,  3),
  "Category partners":        (  500_000,  42, 25, 17, 10),
  "Event & stage partners":   (  250_000,  46, 34, 23, 14),
  "Standard partners":        (   90_000, 120, 77, 58, 44),
 },
}
CASH_SHARE = {"base": 0.88, "stretch": 0.88}   # 2025: 89% of confirmed value was cash
COLLECT = {"base": 0.85, "stretch": 0.85}      # with 50% on signing + 50% ten days before: all advances + 70% of balances

# Where the base-case deals come from (strategy -> deals by tier). Used for slide 2.
SOURCES = {
 "Renew & upgrade 2025 partners":      {"Category partners": 3, "Event & stage partners": 6, "Standard partners": 5},
 "Warm introductions (alumni, agencies, creators, clubs)": {"Category partners": 5, "Event & stage partners": 6, "Standard partners": 25},
 "Big packages around the pronite":    {"Associate ('powered by')": 2},
 "Inbound partner page (keep running)": {"Standard partners": 9},
 "Cold account-based test":             {"Standard partners": 1},
}
# Barter (in-kind) is NOT counted in the cash target. It is tracked as fest costs we no longer have to pay.
# 2025: 4 in-kind deals worth Rs 2.4L, all from warm channels. Next edition: cover Rs 12L of the cost list.
BARTER_COSTS_COVERED = 1_200_000

def run(case):
    rows, tot = [], dict(prospects=0, meetings=0, proposals=0, signed=0, value=0)
    for name, (price, p, m, pr, s) in TIERS[case].items():
        v = price * s
        rows.append(dict(tier=name, price=price, prospects=p, meetings=m, proposals=pr, signed=s, value=v,
                         meeting_rate=round(m / p, 2), close_rate=round(s / pr, 2)))
        for k, x in zip(tot, (p, m, pr, s, v)): tot[k] += x
    cash = tot["value"] * CASH_SHARE[case]
    col = cash * COLLECT[case]
    return dict(tiers=rows, totals=tot, cash_signed=round(cash), cash_collected=round(col),
                target=TARGET[case], vs_amity_top5=round(TARGET[case] / AMITY_TOP5, 2))

out = {c: run(c) for c in ("base", "stretch")}
price = {k: v[0] for k, v in TIERS["base"].items()}
src = []
for name, mix in SOURCES.items():
    deals = sum(mix.values()); val = sum(price[t] * n for t, n in mix.items())
    src.append(dict(strategy=name, deals=deals, signed_value=val, cash_prefest=round(val * CASH_SHARE["base"] * COLLECT["base"])))
out["sources"] = src
# Strategy 1 (cash-first terms) adds the difference between 85% and an assumed 60% collection without terms.
out["cash_terms_uplift"] = round((COLLECT["base"] - 0.60) * out["base"]["cash_signed"])
out["barter_costs_covered"] = BARTER_COSTS_COVERED

for c in ("base", "stretch"):
    r = out[c]
    print(f"\n== {c.upper()} (target Rs {r['target']/1e7:.2f} Cr = {r['vs_amity_top5']:.0%} of Amity's top-5 card) ==")
    for t in r["tiers"]:
        print(f"{t['tier']:28} {t['price']/1e5:6.1f}L  {t['prospects']:4} {t['meetings']:4} {t['proposals']:4} {t['signed']:4}  = {t['value']/1e5:6.1f}L  (meet {t['meeting_rate']:.0%}, close {t['close_rate']:.0%})")
    T = r["totals"]
    print(f"{'TOTAL':28} {'':7} {T['prospects']:4} {T['meetings']:4} {T['proposals']:4} {T['signed']:4}  = {T['value']/1e5:6.1f}L")
    print(f"cash signed {r['cash_signed']/1e5:.1f}L -> collected pre-fest {r['cash_collected']/1e5:.1f}L")
print("\nSources of base deals:")
for s in src: print(f"  {s['strategy']:56} {s['deals']:3} deals  {s['signed_value']/1e5:6.1f}L signed  {s['cash_prefest']/1e5:5.1f}L cash pre-fest")
print(f"Cash-first terms uplift: {out['cash_terms_uplift']/1e5:.1f}L")
json.dump(out, open("analysis/model_output.json", "w"), indent=1)
