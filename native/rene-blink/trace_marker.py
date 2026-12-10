"""Read the actual Perfetto protobuf trace using its official processor."""
import contextlib, json, sys
from perfetto.trace_processor import TraceProcessor
def inspect(path):
    with TraceProcessor(trace=path) as tp:
        row=next(iter(tp.query("SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN name='ReneStylePreDOM' THEN 1 ELSE 0 END),0) AS marker FROM slice")))
        return {"total":int(row.total),"marker":int(row.marker)}
if __name__=="__main__":
    # Perfetto may print its first-run download progress to stdout.
    with contextlib.redirect_stdout(sys.stderr):
        result=inspect(sys.argv[1])
    print(json.dumps(result))
