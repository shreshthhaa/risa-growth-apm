"""Builds data/seed.json from the two source workbooks.
- Exact duplicate rows (same stable ID, same payload) from import retries are dropped.
- All timestamps become ISO 8601 with +05:30 (source times are India time).
Run: python3 -I analysis/build_seed.py <Sponsor Dataset.xlsx> <Attendee Dataset.xlsx>
"""
import json, sys
import pandas as pd

sp, at = sys.argv[1], sys.argv[2]
S = pd.ExcelFile(sp); A = pd.ExcelFile(at)
report = {}

def iso(v):
    if pd.isna(v): return None
    return pd.Timestamp(v).strftime("%Y-%m-%dT%H:%M:%S+05:30")

def rows(df):
    out = []
    for r in df.to_dict("records"):
        o = {}
        for k, v in r.items():
            if isinstance(v, pd.Timestamp): o[k] = iso(v)
            elif isinstance(v, float) and pd.isna(v): o[k] = None
            elif hasattr(v, "item"): o[k] = v.item()
            else: o[k] = v
        out.append(o)
    return out

def dedupe(df, key, name):
    before = len(df)
    exact = df.drop_duplicates()
    if exact[key].duplicated().any():
        raise SystemExit(f"{name}: same {key} with different payloads")
    report[name] = {"source_rows": before, "duplicates_removed": before - len(exact), "rows": len(exact)}
    return exact

T = {}
T["brands"] = dedupe(S.parse("Brands"), "brand_id", "brands")
T["contacts"] = dedupe(S.parse("Sponsor contacts"), "contact_id", "contacts")
T["campaigns"] = dedupe(S.parse("Sponsor campaigns"), "sponsor_campaign_id", "campaigns")
T["interactions"] = dedupe(S.parse("Sponsor interactions"), "interaction_id", "interactions")
T["qualification_history"] = dedupe(S.parse("Brand qualification"), "history_id", "qualification_history")
T["opportunities"] = dedupe(S.parse("Partner opportunities"), "opportunity_id", "opportunities")
T["opportunity_history"] = dedupe(S.parse("Opportunity history"), "history_id", "opportunity_history")
T["activations"] = dedupe(S.parse("Sponsor activations"), "activation_id", "activations")

# Attendee side: only what the sponsor work needs (audience proof + the campaigns sponsors are linked to).
ac = A.parse("Campaigns")
people = A.parse("People").drop_duplicates("person_id")
ext = set(people[people.person_type == "external"].person_id)
ci = A.parse("Check-ins").drop_duplicates("event_id")
adm = ci[(ci.result == "admitted") & (ci.person_id.isin(ext))]
reg = A.parse("Registrations").drop_duplicates("registration_id")
dm = A.parse("Daily Marketing").drop_duplicates("activity_id")
agg = []
for c in ac.to_dict("records"):
    cid = c["campaign_id"]
    agg.append({
        "attendee_campaign_id": cid, "campaign_name": c["campaign_name"], "channel": c["channel"],
        "registrations": int((reg.campaign_id == cid).sum()),
        "unique_admitted_external_visitors": int(adm[adm.campaign_id == cid].person_id.nunique()),
        "marketing_spend_inr": int(dm[dm.campaign_id == cid].marketing_spend_inr.sum()),
    })
audience = {
    "unique_admitted_external_visitors": int(adm.person_id.nunique()),
    "registrations": int(len(reg)),
    "identified_external_people": int(len(ext)),
    "attendee_marketing_spend_inr": int(dm.marketing_spend_inr.sum()),
    "note": "Attendee-side aggregates for sponsor pitching. Association with a sponsor activation is not causal uplift.",
}

ev = S.parse("Event").iloc[0]
seed = {
    "meta": {
        "event_name": ev.event_name, "history_start": str(ev.history_start.date()), "history_end": str(ev.history_end.date()),
        "event_starts_at": iso(ev.event_starts_at), "event_ends_at": iso(ev.event_ends_at), "timezone": "Asia/Kolkata",
        "currency": "INR", "fictional": True, "dedupe_report": report,
    },
    "targets": rows(S.parse("Targets")),
    "tables": {k: rows(v) for k, v in T.items()},
    "attendee_campaigns": agg,
    "audience": audience,
}
seed["tables"]["attendee_campaigns"] = agg
json.dump(seed, open("data/seed.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(json.dumps(report, indent=1)); print(audience)
