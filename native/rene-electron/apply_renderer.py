#!/usr/bin/env python3
"""René Renderer Turbo: lifecycle measurements and equivalent preload fast path."""
import argparse, pathlib, subprocess, difflib
PIN='5be310e6f2e0fe786f6496fb7cfbf113f99c8139'
FILE=pathlib.Path('shell/renderer/renderer_client_base.cc')
STAGES={
 'void RendererClientBase::RenderThreadStarted() {':'ReneRendererAnticipation',
 'void RendererClientBase::RenderFrameCreated(\n    content::RenderFrame* render_frame) {':'ReneRendererFramePrepare',
 'void RendererClientBase::DidClearWindowObject(\n    content::RenderFrame* render_frame) {':'ReneRendererContextPrepare',
 'void RendererClientBase::DidCreateScriptContext(\n    v8::Isolate* isolate,\n    v8::Local<v8::Context> context,\n    content::RenderFrame* render_frame) {':'ReneRendererContextReady',
 'void RendererClientBase::RunScriptsAtDocumentStart(\n    content::RenderFrame* render_frame) {':'ReneRendererDocumentStart',
 'void RendererClientBase::RunScriptsAtDocumentEnd(\n    content::RenderFrame* render_frame) {':'ReneRendererDocumentEnd',
 'void RendererClientBase::RunScriptsAtDocumentIdle(\n    content::RenderFrame* render_frame) {':'ReneRendererDocumentIdle',
}
def once(src,a,b):
    if src.count(a)!=1: raise ValueError('Missing or ambiguous source anchor: '+a)
    return src.replace(a,b,1)
OLD_PRELOAD = "  auto prefs = render_frame->GetBlinkPreferences();\n  bool is_main_frame = render_frame->IsMainFrame();\n  bool is_devtools =\n      IsDevTools(render_frame) || IsDevToolsExtension(render_frame);\n  bool allow_node_in_sub_frames = prefs.node_integration_in_sub_frames;\n\n  return (is_main_frame || is_devtools || allow_node_in_sub_frames) &&\n         !IsWebViewFrame(isolate, context, render_frame);"
NEW_PRELOAD = "  const bool allow_node_in_sub_frames =\n      render_frame->GetBlinkPreferences().node_integration_in_sub_frames;\n\n  // Avoid copying WebPreferences and inspecting DevTools URLs when the\n  // frame or its explicit preference already satisfies the eligibility rule.\n  return (render_frame->IsMainFrame() || allow_node_in_sub_frames ||\n          IsDevTools(render_frame) || IsDevToolsExtension(render_frame)) &&\n         !IsWebViewFrame(isolate, context, render_frame);"
def trace_only(old):
    inc='#include "base/strings/string_split.h"'
    new=once(old,inc,inc+'\n#include "base/trace_event/trace_event.h"')
    for a,name in STAGES.items():
        new=once(new,a,a+'\n  TRACE_EVENT("renderer", "'+name+'");')
    return new
def transform(old):
    return once(trace_only(old), OLD_PRELOAD, NEW_PRELOAD)
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('electron',type=pathlib.Path)
    parser.add_argument('--apply',action='store_true')
    a=parser.parse_args()
    root=a.electron.resolve()
    try:
        rev=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
        if rev!=PIN: raise ValueError('Unexpected Electron revision')
        path=root/FILE
        original=subprocess.check_output(['git','-C',str(root),'show','HEAD:'+FILE.as_posix()]).decode('utf-8').replace('\r\n','\n')
        new=transform(original)
        current=path.read_text(encoding='utf-8')
        if current==new:
            print('RENE_RENDERER_ALREADY_APPLIED');return
        if current not in (original,trace_only(original)): raise ValueError('Unknown local edit; refusing')
        print(''.join(difflib.unified_diff(original.splitlines(True),new.splitlines(True),fromfile='a/'+FILE.as_posix(),tofile='b/'+FILE.as_posix())),end='')
        if a.apply:
            saved=path.read_bytes()
            try: path.write_text(new,encoding='utf-8')
            except OSError:
                path.write_bytes(saved);raise
            print('RENE_RENDERER_PATCH_APPLIED; compile and validate separately')
    except (OSError,ValueError,subprocess.CalledProcessError) as e:
        parser.exit(2,'REFUSED: '+str(e)+'\n')
if __name__=='__main__': main()
