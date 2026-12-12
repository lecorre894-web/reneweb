"""Verify the native trace marker strings in the packaged executable."""
import pathlib
import sys

MARKERS = (b"ReneStylePreDOM", b"ReneRendererFramePrepare")

def verify(path):
    data = pathlib.Path(path).read_bytes()
    missing = [m.decode("ascii") for m in MARKERS if m not in data]
    if missing:
        raise ValueError("Native marker missing: " + ", ".join(missing))
    print("PACKAGED_NATIVE_MARKERS=PASS")

if __name__ == "__main__":
    verify(sys.argv[1])
