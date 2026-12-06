"""Resell OS business simulation: Monte Carlo of two paths over 12 months.
Path A: subscription app for casual sellers ($9.99/mo), the original plan.
Path B: AI-assisted concierge ("we sell it for you", 30% commission) for busy local households.
Every input is a range (an assumption), sampled per run. Outputs: odds of hitting 10 paying
customers, timing, revenue, effective hourly pay. Run: python3 sim.py
"""
import json
import numpy as np

RUNS, MONTHS = 10_000, 12
rng = np.random.default_rng(42)
tri = lambda lo, mode, hi, n=RUNS: rng.triangular(lo, mode, hi, n)

# ---------------- Path A: subscription app ----------------
A = {
    "price": 9.99,
    "reach": (300, 800, 2500),            # people/month who see a pitch (local FB groups, Reels, Reddit, mom's circle)
    "visit": (0.02, 0.05, 0.08),          # reach -> landing page visit
    "signup": (0.08, 0.14, 0.22),         # visit -> free account
    "convert": (0.01, 0.03, 0.06),        # free -> paid per cohort. Low: FB + eBay give photo-to-listing AI free
    "churn": (0.18, 0.28, 0.40),          # monthly paid churn. Casual decluttering is episodic
    "api_cost": (0.15, 0.40, 1.00),       # Claude API $/active paid user/month
}
def path_a():
    reach = tri(*A["reach"]); visit = tri(*A["visit"]); signup = tri(*A["signup"]); conv = tri(*A["convert"]); churn = tri(*A["churn"]); cost = tri(*A["api_cost"])
    paid = np.zeros(RUNS); ever = np.zeros(RUNS); hit = np.full(RUNS, np.nan); mrr = np.zeros((RUNS, MONTHS)); cum_rev = np.zeros(RUNS)
    growth = 1.0
    for m in range(MONTHS):
        r = rng.poisson(reach * growth)
        signups = rng.binomial(rng.binomial(r, visit), signup)
        new_paid = rng.binomial(signups, conv)
        lost = rng.binomial(paid.astype(int), churn)
        paid = paid - lost + new_paid; ever += new_paid
        mrr[:, m] = paid * A["price"]; cum_rev += paid * (A["price"] - cost)
        hit = np.where(np.isnan(hit) & (paid >= 10), m + 1, hit)
        growth *= 1.05  # content compounding a little each month
    return {"hit": hit, "mrr": mrr, "cum_rev": cum_rev, "paid_m12": paid, "ever": ever, "churn": churn}

# ---------------- Path B: AI-assisted concierge ----------------
B = {
    "commission": 0.30,
    "reach": (400, 900, 1800),            # local reach/month: Rancho Santa Fe / Carmel Valley FB groups, Nextdoor, mom's network
    "inquiry": (0.006, 0.013, 0.025),     # reach -> "can you sell my stuff?" inquiry
    "close": (0.30, 0.45, 0.60),          # inquiry -> job
    "items": (12, 25, 45),                # sellable items per job (min value ~$25)
    "sellthrough": (0.45, 0.62, 0.78),    # share sold within ~60 days
    "price_med": (35, 60, 120),           # median sale price per item (affluent area: decor, furniture, designer bags)
    "minutes": (18, 26, 38),              # Mason's minutes per item: photos, AI listing, messages, pickup
    "referral": (0.15, 0.30, 0.45),       # chance a finished client brings another job
    "hours_cap": 60,                      # max hours/month (about 2 hours a day)
}
def path_b():
    reach = tri(*B["reach"]); inq = tri(*B["inquiry"]); close = tri(*B["close"]); items = tri(*B["items"]); st = tri(*B["sellthrough"])
    med = tri(*B["price_med"]); mins = tri(*B["minutes"]); refer = tri(*B["referral"])
    clients = np.zeros(RUNS); hit = np.full(RUNS, np.nan); rev = np.zeros((RUNS, MONTHS)); hours = np.zeros(RUNS); backlog = np.zeros(RUNS)
    for m in range(MONTHS):
        new = rng.binomial(rng.binomial(rng.poisson(reach), inq), close) + rng.binomial(clients.astype(int), refer / 6)
        cap_jobs = np.floor(B["hours_cap"] * 60 / (mins * items))     # how many jobs fit in the hours cap
        take = np.minimum(new + backlog, np.maximum(cap_jobs, 1)); backlog = (new + backlog - take) * 0.5  # half of waiting leads drop off
        n_items = rng.poisson(items * take)
        sold = rng.binomial(n_items.astype(int), st)
        sale_avg = med * np.exp(0.5 * 0.6 ** 2)                       # lognormal mean with sigma 0.6
        rev[:, m] = sold * sale_avg * B["commission"]
        hours += n_items * mins / 60; clients += take
        hit = np.where(np.isnan(hit) & (clients >= 10), m + 1, hit)
    total = rev.sum(1)
    return {"hit": hit, "rev": rev, "total": total, "hourly": total / np.maximum(hours, 1), "clients": clients}

a, b = path_a(), path_b()
pct = lambda x, q: float(np.nanpercentile(x, q))
def odds(hit, by): return float(np.mean(~np.isnan(hit) & (hit <= by)))
res = {
    "A": {
        "p10_by3": odds(a["hit"], 3), "p10_by6": odds(a["hit"], 6), "p10_by12": odds(a["hit"], 12),
        "median_month": pct(a["hit"], 50) if np.any(~np.isnan(a["hit"])) else None,
        "mrr12": [pct(a["mrr"][:, -1], q) for q in (10, 50, 90)],
        "paid12": [pct(a["paid_m12"], q) for q in (10, 50, 90)],
        "profit12": [pct(a["cum_rev"], q) for q in (10, 50, 90)],
        "mrr_by_month": [[pct(a["mrr"][:, m], q) for q in (10, 50, 90)] for m in range(MONTHS)],
        "hist_paid12": np.histogram(a["paid_m12"], bins=range(0, 31))[0].tolist(),
    },
    "B": {
        "p10_by3": odds(b["hit"], 3), "p10_by6": odds(b["hit"], 6), "p10_by12": odds(b["hit"], 12),
        "median_month": pct(b["hit"], 50),
        "rev12": [pct(b["total"], q) for q in (10, 50, 90)],
        "rev3": [pct(b["rev"][:, :3].sum(1), q) for q in (10, 50, 90)],
        "hourly": [pct(b["hourly"], q) for q in (10, 50, 90)],
        "clients12": [pct(b["clients"], q) for q in (10, 50, 90)],
        "rev_by_month": [[pct(b["rev"][:, m], q) for q in (10, 50, 90)] for m in range(MONTHS)],
    },
}
# Sensitivity for A: what free->paid conversion would it take to reach 10 paying in 6 months half the time?
for c in (0.03, 0.06, 0.10, 0.15):
    A["convert"] = (c * 0.8, c, c * 1.2)
    rng = np.random.default_rng(7)
    aa = path_a(); res["A"].setdefault("sens", {})[f"{c:.2f}"] = odds(aa["hit"], 6)
json.dump(res, open("results.json", "w"), indent=1)
print(json.dumps({k: {kk: vv for kk, vv in v.items() if not kk.endswith("by_month") and not kk.startswith("hist")} for k, v in res.items()}, indent=1))

# ---------------- Path B, pessimistic stress test ----------------
B.update({"inquiry": (0.003, 0.008, 0.018), "close": (0.25, 0.38, 0.50), "items": (10, 18, 35), "sellthrough": (0.35, 0.52, 0.70),
          "price_med": (20, 38, 80), "minutes": (25, 36, 55), "referral": (0.08, 0.18, 0.30)})
rng = np.random.default_rng(11)
bc = path_b()
res["Bcons"] = {"p10_by3": odds(bc["hit"], 3), "p10_by6": odds(bc["hit"], 6), "p10_by12": odds(bc["hit"], 12), "median_month": pct(bc["hit"], 50),
    "rev12": [pct(bc["total"], q) for q in (10, 50, 90)], "rev3": [pct(bc["rev"][:, :3].sum(1), q) for q in (10, 50, 90)],
    "hourly": [pct(bc["hourly"], q) for q in (10, 50, 90)], "clients12": [pct(bc["clients"], q) for q in (10, 50, 90)],
    "rev_by_month": [[pct(bc["rev"][:, m], q) for q in (10, 50, 90)] for m in range(MONTHS)]}
json.dump(res, open("results.json", "w"), indent=1)
print('PESSIMISTIC B', json.dumps({k: v for k, v in res["Bcons"].items() if k != 'rev_by_month'}, indent=1))
