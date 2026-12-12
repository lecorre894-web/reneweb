// René Blink experimental style anticipation. No semantic CSS decisions.
#ifndef THIRD_PARTY_BLINK_RENDERER_CORE_HTML_PARSER_RENE_STYLE_PREPASS_H_
#define THIRD_PARTY_BLINK_RENDERER_CORE_HTML_PARSER_RENE_STYLE_PREPASS_H_
#include <cstddef>
#include <string_view>
namespace rene_blink {
inline constexpr std::size_t kScanBudget = 4096;
enum Hint : unsigned { kStyleTag = 1, kStylesheet = 2, kInlineStyle = 4,
                       kClass = 8, kId = 16 };
constexpr unsigned Lower(unsigned c) {
  return c >= 'A' && c <= 'Z' ? c + ('a' - 'A') : c;
}
// Accepts a character accessor, including Blink UTF-16 strings. No copies,
// allocations, URLs, network actions, or decisions about actual CSS semantics.
template <class At>
unsigned Scan(std::size_t size, At at) {
  const auto n = size < kScanBudget ? size : kScanBudget;
  auto match = [&](std::size_t i, std::string_view word) {
    for (char expected : word) {
      if (i >= n || Lower(static_cast<unsigned>(at(i))) !=
                        static_cast<unsigned>(expected))
        return false;
      ++i;
    }
    return true;
  };
  constexpr unsigned all = kStyleTag | kStylesheet | kInlineStyle;
  unsigned flags = 0;
  for (std::size_t i = 0; i < n; ++i) {
    const auto c = Lower(static_cast<unsigned>(at(i)));
    if (c == '<' && !(flags & kStyleTag) && match(i + 1, "style")) {
      flags |= kStyleTag;
      if (flags == all) break;
    }
    if (c == 's') {
      if (!(flags & kStylesheet) && match(i + 1, "tylesheet")) {
        flags |= kStylesheet;
        if (flags == all) break;
      }
      if (!(flags & kInlineStyle) && match(i + 1, "tyle=")) {
        flags |= kInlineStyle;
        if (flags == all) break;
      }
    }
  }
  return flags;
}
constexpr unsigned TokenHints(bool style, bool klass, bool id) {
  return (style ? unsigned(kInlineStyle) : 0u) |
         (klass ? unsigned(kClass) : 0u) |
         (id ? unsigned(kId) : 0u);
}
}  // namespace rene_blink
#endif
