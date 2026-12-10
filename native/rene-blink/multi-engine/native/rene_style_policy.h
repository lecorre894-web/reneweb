// René multi-engine experimental policy. No changes to HTML/CSS semantics.
#ifndef RENE_STYLE_POLICY_H
#define RENE_STYLE_POLICY_H
#include <atomic>
#include <cstddef>
namespace rene_style {
inline constexpr std::size_t kBudget = 4096;
enum Hint : unsigned { StyleTag=1, Stylesheet=2, InlineStyle=4, Class=8, Id=16 };
constexpr unsigned lower(unsigned c) { return c>='A'&&c<='Z'?c+32:c; }
template<class At> unsigned scan(std::size_t size, At at) {
 const auto n=size<kBudget?size:kBudget;
 auto match=[&](std::size_t i,const char* s) {
  for(;*s;++i,++s) if(i>=n||lower(static_cast<unsigned>(at(i)))!=static_cast<unsigned>(*s))return false;
  return true;
 };
 unsigned bits=0;
 for(std::size_t i=0;i<n;++i) {
  auto c=lower(static_cast<unsigned>(at(i)));
  if(c=='<'&&match(i,"<style"))bits|=StyleTag;
  if(c=='s'&&match(i,"stylesheet"))bits|=Stylesheet;
  if(c=='s'&&match(i,"style="))bits|=InlineStyle;
 }
 return bits;
}
constexpr unsigned token(bool style,bool klass,bool id) {
 return (style?unsigned(InlineStyle):0u)|(klass?unsigned(Class):0u)|(id?unsigned(Id):0u);
}
// Diagnostic counters only. No document data, cross-process memory or network.
inline std::atomic<unsigned long long> scanned{0}, hinted{0}, prepared{0};
inline void recordScan(unsigned hints) {
 scanned.fetch_add(1,std::memory_order_relaxed);
 if(hints)hinted.fetch_add(1,std::memory_order_relaxed);
}
inline void recordToken(unsigned hints) {
 if(hints)prepared.fetch_add(1,std::memory_order_relaxed);
}
} // namespace rene_style
#endif
