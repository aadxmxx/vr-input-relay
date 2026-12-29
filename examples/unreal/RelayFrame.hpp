#pragma once
// Engine-neutral C++17 receiver for the Unreal adapter. Does not require UE headers.
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <optional>
namespace vr_relay {
struct Transform { double x,y,z,qx,qy,qz,qw; };
struct Frame {
    std::uint16_t sequence, buttons;
    std::uint32_t timestamp;
    std::array<std::optional<Transform>,3> poses;
    std::array<double,4> analog;
};
// WebXR meters, RH -Z forward -> UE centimeters, LH X forward, Y right, Z up.
// Quaternion vector is an axial vector under a handedness reflection.
inline Transform UnrealTransform(Transform t) {
    return {-100*t.z,100*t.x,100*t.y,t.qz,-t.qx,-t.qy,t.qw};
}
inline std::optional<Frame> Decode(const std::uint8_t* p, std::size_t n) {
    if (!p || n!=58 || p[0]!=0x56 || p[1]!=0x52 || p[2]!=1 || (p[3]&0xf8)) return {};
    auto read16=[&](std::size_t i){return std::uint16_t(p[i]|(std::uint16_t(p[i+1])<<8));};
    auto signed16=[&](std::size_t i){auto v=std::int32_t(read16(i));return v>=32768?v-65536:v;};
    Frame f{};
    f.sequence=read16(4); f.timestamp=std::uint32_t(read16(6))|(std::uint32_t(read16(8))<<16);
    f.buttons=read16(56);
    for (std::size_t i=0;i<3;++i) {
        if (!(p[3]&(1u<<i))) continue;
        std::array<int,7> v{};
        for (std::size_t j=0;j<v.size();++j) {
            v[j]=signed16(10+14*i+2*j); if(v[j]==-32768) return {};
        }
        double x=v[3]/32767.0,y=v[4]/32767.0,z=v[5]/32767.0,w=v[6]/32767.0;
        double norm=std::sqrt(x*x+y*y+z*z+w*w);
        if (std::abs(norm-1)>0.0001) return {};
        f.poses[i]=Transform{v[0]/1000.0,v[1]/1000.0,v[2]/1000.0,x/norm,y/norm,z/norm,w/norm};
    }
    for (std::size_t i=0;i<4;++i) f.analog[i]=p[52+i]/255.0;
    return f;
}
class Receiver {
    std::optional<std::uint16_t> last;
public:
    std::optional<Frame> Accept(const std::uint8_t* p,std::size_t n) {
        auto f=Decode(p,n); if(!f) return {};
        if (last) {
            auto delta=(std::uint32_t(f->sequence)+65536-*last)%65536;
            if(!delta || delta>=32768) return {};
        }
        last=f->sequence; return f;
    }
    void Reset(){last.reset();}
};
}
