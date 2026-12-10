#include "rene_style_policy.h"
#include <cassert>
#include <string>
#include <thread>
int main(){
 using namespace rene_style;
 std::u16string input=u"<STYLE>x</STYLE><link rel='stylesheet'><p style='x'>";
 auto bits=scan(input.size(),[&](std::size_t i){return input[i];});
 assert(bits==(StyleTag|Stylesheet|InlineStyle));
 recordScan(bits);recordToken(token(true,true,true));
 assert(scanned==1&&hinted==1&&prepared==1);
 std::string longInput(kBudget+20,'x');
 std::size_t reads=0;
 assert(scan(longInput.size(),[&](std::size_t i){assert(i<kBudget);++reads;return longInput[i];})==0);
 assert(reads==kBudget);
 auto work=[](){for(int i=0;i<1000;++i){recordScan(0);recordToken(Class);}};
 std::thread a(work),b(work);a.join();b.join();
 assert(scanned==2001&&prepared==2001&&hinted==1);
}
