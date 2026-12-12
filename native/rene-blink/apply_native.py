#!/usr/bin/env python3
"""Generate or apply narrowly scoped source modifications in a Chromium checkout."""
from pathlib import Path
import argparse
import difflib
import sys

HERE = Path(__file__).resolve().parent
PARSER = Path("third_party/blink/renderer/core/html/parser/html_document_parser.cc")
HEADER = PARSER.with_name("rene_style_prepass.h")
HEAP = Path("v8/src/heap/cppgc-js/cpp-heap.cc")
INCLUDE = '#include "third_party/blink/renderer/core/html/parser/html_document_parser.h"'
SOURCE = "  const SegmentedString source(input_source);\n\n  ScanInBackground(input_source);"
CONDITION = "      (IsPaused() || !task_runner_state_->SeenFirstByte())) {"
TREE = "  tree_builder_->ConstructTree(&atomic_token);"
FLOOR = "size_t initial_heap_size_ = 1 * cppgc::internal::kMB;"
PREVIOUS_ACCESSOR = "      input_source.length(), [&](std::size_t i) { return input_source[i]; });"
CURRENT_ACCESSOR = "      input_source.length(), [&](std::size_t i) {\n        // Scan only calls at() with i < input_source.length() and i < 4096.\n        return input_source[static_cast<decltype(input_source.length())>(i)];\n      });"

def once(src, before, after):
    if src.count(before) != 1:
        raise ValueError(f"Expected one anchor: {before!r}")
    return src.replace(before, after, 1)

def plan(root, mib):
    parser = (root / PARSER).read_text(encoding="utf-8")
    heap = (root / HEAP).read_text(encoding="utf-8")
    if (root / HEADER).exists() or "rene_style_prepass.h" in parser:
        raise ValueError("Already patched; use a clean source revision.")
    if "class MinorGCHeapGrowing" not in heap:
        raise ValueError("MinorGCHeapGrowing not found; audit this V8 revision.")
    updated = once(parser, INCLUDE, INCLUDE + '\n#include "third_party/blink/renderer/core/html/parser/rene_style_prepass.h"')
    updated = once(updated, SOURCE, """  // René Style I: advisory character scan before the normal tokenizer.
  const unsigned rene_style_hints = rene_blink::Scan(
      input_source.length(), [&](std::size_t i) {
        // Scan only calls at() with i < input_source.length() and i < 4096.
        return input_source[static_cast<decltype(input_source.length())>(i)];
      });
""" + SOURCE)
    updated = once(updated, CONDITION, """      (IsPaused() || !task_runner_state_->SeenFirstByte() ||
       rene_style_hints != 0)) {""")
    updated = once(updated, TREE, """  // René Style II: classify real token attributes before DOM insertion.
  // This is preparation/trace only: native CSS cascade remains authoritative.
  if (atomic_token.GetType() == HTMLToken::kStartTag) {
    const unsigned hints = rene_blink::TokenHints(
        atomic_token.GetAttributeItem(html_names::kStyleAttr) != nullptr,
        atomic_token.GetAttributeItem(html_names::kClassAttr) != nullptr,
        atomic_token.GetAttributeItem(html_names::kIdAttr) != nullptr);
    if (hints)
      TRACE_EVENT_INSTANT("blink", "ReneStylePreDOM", "hints", hints);
  }
""" + TREE)
    updated_heap = once(heap, FLOOR, f"size_t initial_heap_size_ = {mib} * cppgc::internal::kMB;")
    return [(PARSER, parser, updated), (HEADER, None, (HERE / HEADER.name).read_text(encoding="utf-8")), (HEAP, heap, updated_heap)]

def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("chromium", type=Path, help="Chromium src directory containing third_party/ and v8/")
    cli.add_argument("--oilpan-minor-mib", type=int, choices=range(1,17), default=8, metavar="1..16")
    cli.add_argument("--apply", action="store_true", help="Modify source files; otherwise print diff only")
    args = cli.parse_args()
    root = args.chromium.resolve()
    try:
        changes = plan(root, args.oilpan_minor_mib)
    except (OSError, ValueError) as e:
        print("REFUSED: " + str(e), file=sys.stderr)
        return 2
    for path, old, new in changes:
        if old == new:
            continue
        print("".join(difflib.unified_diff((old or "").splitlines(True), new.splitlines(True),
            fromfile=("a/"+str(path) if old is not None else "/dev/null"), tofile="b/"+str(path))), end="")
    if args.apply:
        # All anchors have been checked before any write. Restore originals on write failure.
        attempted = []
        try:
            for path, old, new in changes:
                if old == new:
                    continue
                attempted.append((path, old))
                (root / path).write_text(new, encoding="utf-8")
        except OSError:
            for path, old in reversed(attempted):
                if old is None:
                    (root / path).unlink(missing_ok=True)
                else:
                    (root / path).write_text(old, encoding="utf-8")
            raise
        print("Source changes applied; native build and validation still required.", file=sys.stderr)
    return 0

if __name__ == "__main__":
    sys.exit(main())
