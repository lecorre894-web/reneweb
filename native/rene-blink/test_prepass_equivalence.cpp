// Compare optimized code against the exact earlier implementation.
#include "rene_style_prepass.h"
#undef THIRD_PARTY_BLINK_RENDERER_CORE_HTML_PARSER_RENE_STYLE_PREPASS_H_
#define rene_blink baseline
#include "legacy_style_prepass.h"
#undef rene_blink
#include <cassert>
#include <iostream>
#include <random>
#include <string>
#include <vector>
template<class S> void compare(const S& s) {
  auto at=[&](std::size_t i) { assert(i<s.size() && i<4096); return s[i]; };
  assert(rene_blink::Scan(s.size(),at)==baseline::Scan(s.size(),at));
}
int main() {
  std::mt19937 gen(2026);
  const std::vector<std::string> tokens={"<STYLE>","stylesheet","style=","STYLESHEET","s","<","style","x","tyle=","\xff"};
  for(int j=0;j<10000;j++) {
    std::string s;
    std::size_t n=gen()%5000;
    while(s.size()<n) s+=tokens[gen()%tokens.size()];
    s.resize(n);
    compare(s);
    compare(std::u16string(s.begin(),s.end()));
  }
  const std::vector<std::string> samples={
    "<STYLE><link rel=stylesheet><p style=x>"+std::string(4096,'x'),
    std::string(4096,'x'),std::string(4096,'s'),
    std::string(4050,'x')+"<STYLE>stylesheet style=x",
    std::string(4096,'x')+"<style>"};
  for(std::size_t k=0;k<samples.size();k++){
    const auto& s=samples[k]; compare(s);
    std::size_t a=0,b=0;
    baseline::Scan(s.size(),[&](std::size_t i){++a;return s[i];});
    rene_blink::Scan(s.size(),[&](std::size_t i){++b;return s[i];});
    assert(b<=a);
    if(k==0) assert(a==4150 && b==67);
    std::cout<<"case "<<k<<" reads "<<a<<" -> "<<b<<"\n";
  }
  std::cout<<"PASS 20000 deterministic equivalence comparisons plus boundary cases\n";
}
