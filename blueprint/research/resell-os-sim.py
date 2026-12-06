"""Resell OS (original model): AI reselling app, free tier + paid plan, goal 10 paying subscribers.
Monte Carlo by wedge and launch channel. Every input is an assumed range. Run: python3 sim2.py
"""
import json
import numpy as np

RUNS, MONTHS, PRICE = 10_000, 12, 9.99
tri = lambda rng, a: rng.triangular(a[0], a[1], a[2], RUNS)

CHANNELS = {
    # warm intro: Mom's circle and her reseller friends, mostly months 1-2
    "warm":   {"people": (8, 20, 40), "signup": (0.35, 0.55, 0.75)},
    # posts in FB reseller groups, r/Flipping, r/Mercari, Discords: monthly reach
    "groups": {"reach": (400, 1500, 4000), "click": (0.02, 0.035, 0.06), "signup": (0.15, 0.25, 0.35)},
    # Mason's short-form videos (Reels/TikTok) showing the app, monthly views that ramp up
    "video":  {"views": (1500, 8000, 40000), "click": (0.003, 0.006, 0.012), "signup": (0.15, 0.25, 0.35)},
}
WEDGES = {  # monthly free->paid conversion of active free users, and monthly paid churn (assumptions)
    "Backlog to Listed (photo dump -> daily 5 listings -> sold tracker)": {"conv": (0.008, 0.016, 0.032), "churn": (0.08, 0.13, 0.20)},
    "Sourcing scanner (in-store profit check)":                        {"conv": (0.006, 0.011, 0.022), "churn": (0.10, 0.16, 0.25)},
    "Both modes (sourcing + listing)":                                 {"conv": (0.009, 0.018, 0.035), "churn": (0.08, 0.12, 0.18), "delay": 1},
    "Crosslister for casual sellers":                                  {"conv": (0.004, 0.008, 0.016), "churn": (0.10, 0.15, 0.22)},
}

def run(wedge, seed):
    rng = np.random.default_rng(seed); w = WEDGES[wedge]
    conv, churn = tri(rng, w["conv"]), tri(rng, w["churn"])
    warm = rng.binomial(rng.poisson(tri(rng, CHANNELS["warm"]["people"])).astype(int), tri(rng, CHANNELS["warm"]["signup"]))
    g, v = CHANNELS["groups"], CHANNELS["video"]
    g_reach, g_click, g_sign = tri(rng, g["reach"]), tri(rng, g["click"]), tri(rng, g["signup"])
    v_views, v_click, v_sign = tri(rng, v["views"]), tri(rng, v["click"]), tri(rng, v["signup"])
    free = np.zeros(RUNS); paid = np.zeros(RUNS); hit = np.full(RUNS, np.nan); paid_m = np.zeros((RUNS, MONTHS)); signups_total = np.zeros(RUNS)
    delay = w.get("delay", 0)
    for m in range(MONTHS):
        if m < delay: paid_m[:, m] = 0; continue
        m0 = m - delay
        ramp = min(1.0, 0.3 + 0.15 * m0)  # video audience grows over the first ~5 months
        new = (warm * (0.6 if m0 == 0 else 0.4 if m0 == 1 else 0)).round()
        new += rng.binomial(rng.binomial(rng.poisson(g_reach), g_click), g_sign)
        new += rng.binomial(rng.binomial(rng.poisson(v_views * ramp), v_click), v_sign)
        signups_total += new
        free += new
        up = rng.binomial(free.astype(int), conv); free -= up; free *= 0.60   # 40% of free users go inactive each month
        lost = rng.binomial(paid.astype(int), churn); paid += up - lost
        paid_m[:, m] = paid
        hit = np.where(np.isnan(hit) & (paid >= 10), m + 1, hit)
    odds = lambda by: float(np.mean(~np.isnan(hit) & (hit <= by)))
    q = lambda x: [float(np.percentile(x, p)) for p in (10, 50, 90)]
    return {"p10_by6": odds(6), "p10_by12": odds(12), "paid12": q(paid_m[:, -1]), "mrr12": [x * PRICE for x in q(paid_m[:, -1])],
            "signups12": q(signups_total), "median_month": float(np.nanmedian(hit)) if np.any(~np.isnan(hit)) else None}

res = {w: run(w, i) for i, w in enumerate(WEDGES)}
for w, a in WEDGES.items(): c = a["conv"][1]; res[w]["lifetime_conv"] = round(c / (c + 0.4 * (1 - c)), 3)
# What reach would the recommended wedge need? Scale video views.
base = tuple(CHANNELS["video"]["views"])
sens = {}
for mult in (1, 2, 4, 8):
    CHANNELS["video"]["views"] = tuple(x * mult for x in base)
    sens[f"video x{mult} (median {int(base[1]*mult):,} views/mo)"] = [run("Both modes (sourcing + listing)", 99)[k] for k in ("p10_by6","p10_by12")]
CHANNELS["video"]["views"] = base
res["video_sensitivity_backlog_p10_by6"] = sens
json.dump(res, open("results2.json", "w"), indent=1)
print(json.dumps(res, indent=1))
