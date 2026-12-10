import contextlib, sys
from perfetto.trace_processor import TraceProcessor
with contextlib.redirect_stdout(sys.stderr):
    with TraceProcessor(trace=sys.argv[1]) as tp:
        row=next(iter(tp.query("SELECT COUNT(*) AS n FROM slice WHERE name='ReneVideoFrameReady'")))
print(int(row.n))
