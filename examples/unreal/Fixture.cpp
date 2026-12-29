#include "RelayFrame.hpp"
#include <cassert>
#include <iostream>
int main(){
    using namespace vr_relay;
    std::array<std::uint8_t,58> p{0x56,0x52,1,1,1,0,0xe8,3,0,0,0,0,0xe8,3,0,0,0,0,0,0,0,0,0xff,0x7f};
    auto f=Decode(p.data(),p.size());
    assert(f && f->sequence==1 && f->timestamp==1000 && f->poses[0] && !f->poses[1]);
    assert(f->poses[0]->y==1 && f->poses[0]->qw==1);
    auto t=UnrealTransform({1,2,-3,.5,.5,.5,.5});
    assert(t.x==300 && t.y==100 && t.z==200 && t.qx==.5 && t.qy==-.5 && t.qz==-.5);
    Receiver r;
    p[4]=p[5]=255; assert(r.Accept(p.data(),p.size()));
    p[4]=p[5]=0; assert(r.Accept(p.data(),p.size()) && !r.Accept(p.data(),p.size()));
    p[4]=1; p[22]=p[23]=0; assert(!r.Accept(p.data(),p.size()));
    p[3]=0; assert(r.Accept(p.data(),p.size()));
    p[3]=128; assert(!Decode(p.data(),p.size()));
    assert(!Decode(p.data(),57) && !Decode(nullptr,58));
    r.Reset(); p[3]=0; assert(r.Accept(p.data(),p.size()));
    std::cout<<"C++ fixture, wraparound, rejection, conversion passed.\n";
}
