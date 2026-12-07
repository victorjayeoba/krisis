"""Runs the backtest in 10-token chunks spread over several archive RPCs, retrying a failed chunk
on another RPC. Writes census/chunks/<k>.log; verdict.py reads them all.

  python3 census/run.py && cat census/chunks/*.log | python3 census/verdict.py > census/results.json"""

import json
import os
import pathlib
import subprocess
import threading
from queue import Queue

ROOT = pathlib.Path(__file__).resolve().parent
RPCS = ["https://xlayerrpc.okx.com", "https://xlayer.drpc.org", "https://196.rpc.thirdweb.com", "https://rpc.xlayer.tech"]
WORKERS_PER_RPC = 2
CHUNK = 10
TRIES = 4

data = json.load(open(ROOT / "pairs.json"))
out = ROOT / "chunks"
out.mkdir(exist_ok=True)
jobs = Queue()
for k in range(0, len(data["pairs"]), CHUNK):
    f = out / f"{k // CHUNK:03}.json"
    json.dump({"head": data["head"], "pairs": data["pairs"][k : k + CHUNK]}, open(f, "w"))
    if not (out / f"{k // CHUNK:03}.log").exists():
        jobs.put((f, 0))
lock = threading.Lock()


def worker(i):
    while True:
        try:
            f, tries = jobs.get_nowait()
        except Exception:
            return
        rpc = RPCS[(i + tries) % len(RPCS)]
        env = {**os.environ, "CENSUS_FILE": str(f), "CENSUS_RPC": rpc}
        r = subprocess.run(
            ["forge", "test", "--mc", "CensusTest", "-vv"], cwd=ROOT.parent / "contracts", env=env,
            capture_output=True, text=True,
        )
        ok = r.stdout.count("THEN,") == len(json.load(open(f))["pairs"])
        with lock:
            print(f.stem, "ok" if ok else "fail", rpc.split("//")[1], flush=True)
        if ok:
            f.with_suffix(".log").write_text(r.stdout)
        elif tries + 1 < TRIES:
            jobs.put((f, tries + 1))


threads = [threading.Thread(target=worker, args=(i,)) for i in range(len(RPCS) * WORKERS_PER_RPC)]
for t in threads:
    t.start()
for t in threads:
    t.join()
print("done", len(list(out.glob("*.log"))), "of", len(list(out.glob("*.json"))), "chunks")
