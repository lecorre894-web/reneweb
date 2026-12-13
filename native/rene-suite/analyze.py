#!/usr/bin/env python3
"""Compare bounded local aggregates. No uploads; no automatic protocol switch."""
import argparse,json,statistics,math
from pathlib import Path
def load(path):
    rows=[]
    for line in path.read_text(encoding="utf-8-sig",errors="replace").splitlines():
        try:
            x=json.loads(line)
            if isinstance(x,dict) and x.get("networkProfile") in ("standard","compatibility","http1") and isinstance(x.get("media"),dict):rows.append(x)
        except (ValueError,TypeError):pass
    return rows
def stats(rows):
    active=[r for r in rows if r["media"].get("active",0)>0]
    return {"samples":len(rows),"activeSamples":len(active),
       "lowBufferSampleRatio":sum(r["media"].get("bufferLow",0)>0 for r in active)/len(active) if active else None,
       "navigationFailures":sum(r.get("navigationFailures",0) for r in rows),
       "rendererCrashes":sum(r.get("rendererCrashes",0) for r in rows),
       "medianFreeMiB":round(statistics.median(r["freeBytes"] for r in rows)/1048576,1) if rows else None}
def main():
    a=argparse.ArgumentParser();a.add_argument("logs",nargs="+",type=Path);args=a.parse_args()
    rows=[r for p in args.logs for r in load(p)]
    out={m:stats([r for r in rows if r["networkProfile"]==m]) for m in ("standard","compatibility","http1")}
    print(json.dumps({"profiles":out,"decision":"NO_AUTOMATIC_SWITCH","caveat":"Uncontrolled observation; compare identical workload and duration before conclusions. Low buffer is not measured stall duration."},indent=2))
if __name__=="__main__":main()
