#!/usr/bin/env python3
"""Generate inspectable V2 native trace patches against the local validated source.
No source writes, no compiler launch. The trace is instrumentation, not a measured gain."""
import argparse,difflib,hashlib,json,subprocess
from pathlib import Path
CHANGES={
 "services/network/url_loader.cc":[
 ("void URLLoader::OnResponseStarted(net::URLRequest* url_request, int net_error) {",
  '\n  TRACE_EVENT_INSTANT("loading", "ReneNetworkResponse", "error", net_error);'),
 ("void URLLoader::NotifyCompleted(int error_code) {",
  '\n  TRACE_EVENT_INSTANT("loading", "ReneNetworkComplete", "error", error_code);')],
 "media/renderers/video_renderer_impl.cc":[
 ("void VideoRendererImpl::OnBufferingStateChange(BufferingState buffering_state) {",
  '\n  TRACE_EVENT_INSTANT("media", "ReneMediaBufferState", "state", static_cast<int>(buffering_state));')],
 "third_party/blink/renderer/core/html/parser/html_document_parser.cc":[
 ("  const SegmentedString source(input_source);\n\n  ScanInBackground(input_source);",
  '\n  TRACE_EVENT_INSTANT("blink", "ReneStylePrepassScan", "hints", rene_style_hints);')]
}
def transform(rel,s):
    if rel.endswith("html_document_parser.cc") and "rene_style_hints" not in s:raise ValueError("Existing Rene Blink patch missing")
    for anchor,extra in CHANGES[rel]:
        if s.count(anchor)!=1 or extra.strip() in s:raise ValueError("Unknown or already extended source: "+rel)
        s=s.replace(anchor,anchor+extra,1)
    return s
def main():
    p=argparse.ArgumentParser();p.add_argument("src",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    src=a.src.resolve()
    if src.name!="src" or src.parent.name!="electron-45.7.0":raise ValueError("Unexpected source")
    state=json.loads((src.parent/"sync.json").read_text(encoding="utf-8"))
    head=subprocess.check_output(["git","-C",str(src),"rev-parse","HEAD"],text=True).strip()
    if head!=state["heads"]["chromium"]:raise ValueError("Chromium checkpoint differs")
    diffs=[];proof={}
    for rel in CHANGES:
        f=src/rel;before=f.read_text(encoding="utf-8");after=transform(rel,before)
        diffs.extend(difflib.unified_diff(before.splitlines(True),after.splitlines(True),fromfile="a/"+rel,tofile="b/"+rel))
        proof[rel]={"beforeSha256":hashlib.sha256(f.read_bytes()).hexdigest(),"afterTextSha256":hashlib.sha256(after.encode()).hexdigest()}
    a.output.mkdir(parents=True,exist_ok=True)
    (a.output/"native-v2.patch").write_text("".join(diffs),encoding="utf-8")
    (a.output/"native-v2.json").write_text(json.dumps({"head":head,"files":proof,"state":"PATCH_PREPARED_NOT_COMPILED"},indent=2),encoding="utf-8")
    print("NATIVE_V2_PATCH=PREPARED; NO_SOURCE_MODIFICATION")
if __name__=="__main__":main()
