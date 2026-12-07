"""Finds the latest WOKB pairs on PotatoSwap and UniV2 (X Layer) and the block each was created in."""

import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

RPC = "https://rpc.xlayer.tech"
WOKB = "0xe538905cf8410324e03a5a23c1c177a474d59b2b"
FACTORIES = {
    "potato": "0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF",
    "univ2": "0xDf38F24fE153761634Be942F9d859f3DBA857E95",
}
PER_FACTORY = int(sys.argv[1]) if len(sys.argv) > 1 else 300


def rpc(method, params):
    for _ in range(5):
        try:
            req = urllib.request.Request(
                RPC,
                json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode(),
                {"Content-Type": "application/json"},
            )
            res = json.load(urllib.request.urlopen(req, timeout=20))
            if "result" in res:
                return res["result"]
        except Exception:
            pass
    raise RuntimeError(f"{method} failed")


def call(to, data, block="latest"):
    return rpc("eth_call", [{"to": to, "data": data}, block if block == "latest" else hex(block)])


def word(n):
    return hex(n)[2:].rjust(64, "0")


def addr(ret):
    return "0x" + ret[-40:]


def length(f, block="latest"):
    ret = call(f, "0x574f2ba3", block)
    return int(ret, 16) if ret != "0x" else 0


def created_at(f, i, head):
    lo, hi = 0, head
    while lo < hi:
        mid = (lo + hi) // 2
        if length(f, mid) > i:
            hi = mid
        else:
            lo = mid + 1
    return lo


def pair_info(f, i, head):
    pair = addr(call(f, "0x1e3dd18b" + word(i)))
    t0 = addr(call(pair, "0x0dfe1681"))
    t1 = addr(call(pair, "0xd21220a7"))
    if WOKB not in (t0, t1):
        return None
    token = t1 if t0 == WOKB else t0
    return {"index": i, "pair": pair, "token": token, "block": created_at(f, i, head)}


head = int(rpc("eth_blockNumber", []), 16)
out = []
for name, f in FACTORIES.items():
    n = length(f)
    with ThreadPoolExecutor(16) as ex:
        rows = ex.map(lambda i: pair_info(f, i, head), range(n - PER_FACTORY, n))
    found = [dict(r, dex=name) for r in rows if r]
    print(name, "pairs", PER_FACTORY, "with WOKB", len(found), file=sys.stderr)
    out += found
json.dump({"head": head, "pairs": out}, open(sys.argv[2] if len(sys.argv) > 2 else "census/pairs.json", "w"), indent=1)
