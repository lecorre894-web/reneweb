#!/usr/bin/env python3
"""Compare matched native/reference runs. Never publish or invent results."""
import json, math, statistics, sys
from pathlib import Path
KEYS=("ms","navMs","rendererKiB")
def summarize(reference,native):
    assert len(reference)==len(native)>=2
    for mode,runs in (("reference",reference),("native",native)):
        for run in runs:
            assert run["mode"]==mode and run["patched"]==(mode=="native")
            assert run["versions"]==reference[0]["versions"]
            assert len(run["samples"])==7
            for sample in run["samples"]:
                assert sample["style"]=="rgb(17, 34, 51)"
                assert sample["nodes"]==reference[0]["samples"][0]["nodes"]
                assert sample["sum"]==reference[0]["samples"][0]["sum"]
                for key in KEYS:
                    assert math.isfinite(sample[key]) and sample[key]>0
    report={}
    for key in KEYS:
        a=statistics.median(s[key] for r in reference for s in r["samples"])
        b=statistics.median(s[key] for r in native for s in r["samples"])
        report[key]={"reference":a,"native":b,"change_percent":round(100*(b-a)/a,3)}
    return {"runs_per_engine":len(reference),"metrics":report,"screening_pass":all(x["change_percent"]<=10 for x in report.values()),"publication":"NOT_AUTHORIZED","limitations":"Synthetic local workload only; no proof of live YouTube, HLS, Oilpan-specific memory or overall speed."}
def main(root):
    root=Path(root)
    load=lambda mode:[json.loads(p.read_text(encoding="utf-8-sig")) for p in sorted(root.glob(mode+"-*.json"))]
    result=summarize(load("reference"),load("native"))
    (root/"comparison.json").write_text(json.dumps(result,indent=2),encoding="utf-8")
    print(json.dumps(result,indent=2))
    return 0 if result["screening_pass"] else 3
if __name__=="__main__":
    sys.exit(main(sys.argv[1]))
