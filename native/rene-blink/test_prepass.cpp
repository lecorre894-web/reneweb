#include "rene_style_prepass.h"
#include <cassert>
#include <cstdint>
#include <string>
#include <string_view>
using namespace rene_blink;
int main() {
  auto scan = [](std::string_view s) {
    return Scan(s.size(), [&](std::size_t i) { return s[i]; });
  };
  // Match Blink's 32-bit String::size_type on 64-bit Windows.
  struct BlinkString {
    std::string_view data;
    std::uint32_t length() const { return static_cast<std::uint32_t>(data.size()); }
    char operator[](std::uint32_t i) const { return data[i]; }
  };
  BlinkString input_source{"<STYLE>"};
  assert(Scan(input_source.length(), [&](std::size_t i) {
    return input_source[static_cast<decltype(input_source.length())>(i)];
  }) == kStyleTag);
  assert(scan("<STYLE>") == kStyleTag);
  assert(scan("<link rel='stylesheet'><p STYLE='x'>") == (kStylesheet | kInlineStyle));
  assert(scan("<p>bonjour</p>") == 0);
  assert(scan("<sty") == 0);
  assert(scan("") == 0);
  std::string long_input(4096, 'x');
  long_input += "<style>";
  std::size_t reads = 0;
  assert(Scan(long_input.size(), [&](std::size_t i) {
    assert(i < kScanBudget); ++reads; return long_input[i];
  }) == 0);
  assert(reads == 4096);
  std::u16string s = u"é<STYLE>";
  assert(Scan(s.size(), [&](std::size_t i) { return s[i]; }) == kStyleTag);
  assert(TokenHints(true,true,true) == (kInlineStyle | kClass | kId));
  assert(TokenHints(false,false,false) == 0);
}
