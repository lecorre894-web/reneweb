#!/usr/bin/env python3
"""Compile exact old/new function bodies with instrumented fake frame accessors."""
import pathlib, subprocess, tempfile, urllib.request
import apply_renderer as p
PIN_CHROMIUM='1a2e4e6fe632976b81792a677a258fff32de7c05'
def read(url):
    with urllib.request.urlopen(url,timeout=60) as r: return r.read().decode()
def main():
    source=read('https://raw.githubusercontent.com/electron/electron/'+p.PIN+'/'+p.FILE.as_posix())
    prefs=read('https://raw.githubusercontent.com/chromium/chromium/'+PIN_CHROMIUM+'/content/public/renderer/render_frame.h')
    assert 'const blink::web_pref::WebPreferences& GetBlinkPreferences()' in prefs
    assert source.count(p.OLD_PRELOAD)==1
    assert p.transform(source).count(p.NEW_PRELOAD)==1
    cpp=r'''
#include <cassert>
#include <iostream>
struct Counts { unsigned copy=0, dev=0, ext=0, web=0; };
struct Prefs {
  bool node_integration_in_sub_frames;
  Counts* c;
  Prefs(bool v, Counts* counters):node_integration_in_sub_frames(v),c(counters){}
  Prefs(const Prefs& p):node_integration_in_sub_frames(p.node_integration_in_sub_frames),c(p.c){++c->copy;}
};
struct Frame {
  Counts c; Prefs prefs; bool main,dev,ext,web;
  Frame(unsigned mask):prefs(mask&2,&c),main(mask&1),dev(mask&4),ext(mask&8),web(mask&16){}
  const Prefs& GetBlinkPreferences(){return prefs;}
  bool IsMainFrame(){return main;}
};
bool IsDevTools(Frame* f){++f->c.dev;return f->dev;}
bool IsDevToolsExtension(Frame* f){++f->c.ext;return f->ext;}
bool IsWebViewFrame(int,int,Frame* f){++f->c.web;return f->web;}
bool baseline(Frame* render_frame,int isolate=0,int context=0){
'''+p.OLD_PRELOAD+r'''
}
bool turbo(Frame* render_frame,int isolate=0,int context=0){
'''+p.NEW_PRELOAD+r'''
}
int main(){
  unsigned copies_old=0,copies_new=0,dev_old=0,dev_new=0,ext_old=0,ext_new=0;
  for(unsigned i=0;i<32;++i){
    Frame a(i),b(i);
    const bool expected=(a.main||a.dev||a.ext||a.prefs.node_integration_in_sub_frames)&&!a.web;
    assert(baseline(&a)==expected);
    assert(turbo(&b)==expected);
    assert(a.c.web==b.c.web);
    assert(a.c.copy==1 && b.c.copy==0);
    assert(b.c.dev<=a.c.dev && b.c.ext<=a.c.ext);
    copies_old+=a.c.copy;copies_new+=b.c.copy;
    dev_old+=a.c.dev;dev_new+=b.c.dev;
    ext_old+=a.c.ext;ext_new+=b.c.ext;
  }
  std::cout<<"32/32 decisions equivalent; WebView guard identical\n"
    <<"WebPreferences copies: "<<copies_old<<" -> "<<copies_new<<"\n"
    <<"DevTools checks: "<<dev_old<<" -> "<<dev_new<<"\n"
    <<"DevTools extension checks: "<<ext_old<<" -> "<<ext_new<<"\n";
}
'''
    with tempfile.TemporaryDirectory() as d:
        path=pathlib.Path(d)
        (path/'test.cpp').write_text(cpp)
        subprocess.run(['c++','-std=c++17','-O2','-Wall','-Wextra','-Werror',str(path/'test.cpp'),'-o',str(path/'test')],check=True)
        subprocess.run([str(path/'test')],check=True)
if __name__=='__main__': main()
