#!/usr/bin/env python3
"""Generate advisory native patches for pinned Gecko/WebKit sources."""
import argparse, difflib, json, pathlib, subprocess, sys
HERE=pathlib.Path(__file__).resolve().parent
PINS=json.loads((HERE/'versions.json').read_text())
HEADER='rene_style_policy.h'
GSTREAM='parser/html/nsHtml5StreamParser.cpp'
GTREE='parser/html/nsHtml5TreeBuilderCppSupplement.h'
GGC='js/src/gc/Scheduling.h'
WPARSER='Source/WebCore/html/parser/HTMLDocumentParser.cpp'
WGC='Source/JavaScriptCore/runtime/OptionsList.h'

def once(s,a,b):
    if s.count(a)!=1:
        raise ValueError(f'Expected unique anchor: {a}')
    return s.replace(a,b,1)

def plan(root,family):
    root=pathlib.Path(root)
    changes=[]
    def edit(path, replacements):
        p=root/path
        old=p.read_text(encoding='utf-8')
        new=old
        for a,b in replacements: new=once(new,a,b)
        if old==new: raise ValueError('Empty change')
        changes.append((path,old,new))
    if family=='gecko':
        inc='#include "nsHtml5StreamParser.h"'
        anchor='      mLastWasCR = mTokenizer->tokenizeBuffer(mFirstBuffer);'
        edit(GSTREAM,[(inc,inc+'\n#include "rene_style_policy.h"'),(anchor,
            '''      // René Style I: advisory scan of decoded input before tokenization.
      const auto* reneData = mFirstBuffer->getBuffer() + mFirstBuffer->getStart();
      rene_style::recordScan(rene_style::scan(mFirstBuffer->getLength(),
          [&](std::size_t i) { return reneData[i]; }));
'''+anchor)])
        inc='#include "nsHtml5HtmlAttributes.h"'
        anchor='  MOZ_ASSERT(aAttributes, "Got null attributes.");\n  MOZ_ASSERT(aName, "Got null name.");'
        edit(GTREE,[(inc,inc+'\n#include "rene_style_policy.h"'),(anchor,anchor+'''
  // René Style II: real attributes before native element creation.
  rene_style::recordToken(rene_style::token(
      aAttributes->getIndex(nsHtml5AttributeName::ATTR_STYLE) >= 0,
      aAttributes->getIndex(nsHtml5AttributeName::ATTR_CLASS) >= 0,
      aAttributes->getIndex(nsHtml5AttributeName::ATTR_ID) >= 0));''')])
        edit(GGC,[('    NoCheck, 27 * 1024 * 1024)','    NoCheck, 32 * 1024 * 1024)')])
        target='parser/html/'+HEADER
    elif family=='webkit':
        inc='#include "HTMLDocumentParser.h"'
        start='    String source { WTF::move(inputSource) };'
        tree='    m_treeBuilder->constructTree(WTF::move(token));'
        edit(WPARSER,[(inc,inc+'\n#include "rene_style_policy.h"'),
            (start,start+'''
    // René Style I: advisory scan before the normal tokenizer.
    rene_style::recordScan(rene_style::scan(source.length(),
        [&](std::size_t i) { return source[i]; }));'''),
            (tree,'''    // René Style II: real token attributes before DOM construction.
    if (token.type() == HTMLToken::Type::StartTag) {
        const auto& attrs = token.attributes();
        rene_style::recordToken(rene_style::token(
            findAttribute(attrs, HTMLNames::styleAttr) != nullptr,
            findAttribute(attrs, HTMLNames::classAttr) != nullptr,
            findAttribute(attrs, HTMLNames::idAttr) != nullptr));
    }
'''+tree)])
        edit(WGC,[('v(Unsigned, smallHeapSize, 1 * 1024 * 1024, Normal, nullptr)',
                   'v(Unsigned, smallHeapSize, 2 * 1024 * 1024, Normal, nullptr)')])
        target='Source/WebCore/html/parser/'+HEADER
    else: raise ValueError('Unknown family')
    if (root/target).exists(): raise ValueError('Already patched')
    changes.append((target,None,(HERE/HEADER).read_text(encoding='utf-8')))
    return changes

def apply(root,changes):
    written=[]
    try:
        for path,old,new in changes:
            p=root/path
            written.append((p,old))
            p.write_text(new,encoding='utf-8')
    except OSError:
        for p,old in reversed(written):
            if old is None: p.unlink(missing_ok=True)
            else: p.write_text(old,encoding='utf-8')
        raise

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('family',choices=PINS)
    p.add_argument('root',type=pathlib.Path)
    p.add_argument('--apply',action='store_true')
    a=p.parse_args()
    root=a.root.resolve()
    try:
        rev=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
        if rev!=PINS[a.family]['commit']: raise ValueError('Wrong source revision')
        if subprocess.check_output(['git','-C',str(root),'status','--porcelain'],text=True).strip():
            raise ValueError('Use a clean dedicated checkout')
        changes=plan(root,a.family)
        for path,old,new in changes:
            print(''.join(difflib.unified_diff((old or '').splitlines(True),new.splitlines(True),
                fromfile='a/'+path if old is not None else '/dev/null',tofile='b/'+path)),end='')
        if a.apply: apply(root,changes)
    except (OSError,ValueError,subprocess.CalledProcessError) as e:
        print('REFUSED:',e,file=sys.stderr);return 2
    return 0
if __name__=='__main__': sys.exit(main())
