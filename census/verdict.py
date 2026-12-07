"""Runs Krisis's circuits (C1 buckets, C2 detector, C4 verdict) on the backtest rows, labels what
happened to each token since, and prints the census. Mirrors packages/sdk/src/layout.ts and
packages/circuits/src/c4.ts, which are tested gate-for-gate against the taped-out netlists.

  forge test --mc Census -vv | python3 census/verdict.py > census/results.json"""

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
NET = json.load(open(ROOT / "ml/weights.json"))
RUGGED_LEFT = 0.05  # WOKB left in the pool vs at launch


def forward(x):
    for layer in NET["layers"]:
        x = [
            int(sum(w != 0 and (w == 1) == (x[i] == 1) for i, w in enumerate(ws)) >= t)
            for ws, t in zip(layer["weights"], layer["thresholds"])
        ]
    return x


def verdict(r):
    size = min(r["codeSize"], 0xFFFF)
    x = [(r["bits"] >> i) & 1 for i in range(18)] + [int(size >= m) for m in (4096, 8192, 16384)]
    model_risky, model_scam = forward(x)
    pool = not r["noPool"]
    buy, sell = min(r["buyTax"], 0x3FFF), min(r["sellTax"], 0x3FFF)
    trapped = pool and r["bought"] and not r["sold"]
    extreme = pool and (buy >= 5000 or sell >= 5000)
    scam = bool(model_scam or trapped or extreme)
    risky = bool(scam or model_risky or (pool and (buy >= 1500 or sell >= 1500)) or (pool and not r["bought"]))
    return {"modelRisky": model_risky, "modelScam": model_scam, "risky": risky, "scam": scam}


def parse(line):
    tag, token, bits, size, no_pool, bought, sold, buy, sell, wokb = line.strip().split(",")
    return tag, token.lower(), {
        "bits": int(bits), "codeSize": int(size), "noPool": no_pool == "1", "bought": bought == "1",
        "sold": sold == "1", "buyTax": int(buy), "sellTax": int(sell), "wokb": int(wokb),
    }


def outcome(then, now):
    if now["bought"] and not now["sold"] or now["sellTax"] >= 5000:
        return "honeypot"
    if then["wokb"] > 0 and now["wokb"] < then["wokb"] * RUGGED_LEFT:
        return "rugged"
    if then["noPool"]:
        return "no-liquidity"
    return "alive"


rows = {}
for line in sys.stdin:
    line = line.strip()
    if line.startswith(("THEN,", "NOW,")):
        tag, token, r = parse(line)
        rows.setdefault(token, {})[tag] = r

results = []
for token, r in rows.items():
    if "THEN" in r and "NOW" in r:
        results.append({"token": token, "then": r["THEN"], "now": r["NOW"], **verdict(r["THEN"]), "outcome": outcome(r["THEN"], r["NOW"])})

judged = [x for x in results if x["outcome"] != "no-liquidity"]
bad = [x for x in judged if x["outcome"] in ("honeypot", "rugged")]
good = [x for x in judged if x["outcome"] == "alive"]
flag, caution = [x for x in judged if x["scam"]], [x for x in judged if x["risky"]]
summary = {
    "tokens": len(results),
    "judged": len(judged),
    "badLater": len(bad),
    "aliveToday": len(good),
    "scamFlags": len(flag),
    "scamFlagsThatWentBad": sum(x in bad for x in flag),
    "badCaughtByScam": sum(x["scam"] for x in bad),
    "badCaughtByCaution": sum(x["risky"] for x in bad),
    "aliveWronglyScam": sum(x["scam"] for x in good),
    "aliveWronglyCaution": sum(x["risky"] for x in good),
}
print(json.dumps({"summary": summary, "results": results}, indent=1))
print(json.dumps(summary, indent=1), file=sys.stderr)
