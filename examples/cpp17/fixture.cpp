#include "v1.hpp"
#include <cassert>

int main() {
    // docs/protocol.md, including the 34 trailing zero bytes.
    std::array<std::uint8_t, 58> p{
        0x56, 0x52, 1, 1, 1, 0, 0xe8, 3, 0, 0,
        0, 0, 0xe8, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0x7f
    };
    auto read = [&] { return vr::decode(p.data(), p.size()); };
    auto first = read();
    assert(first && first->sequence == 1 && first->timestamp == 1000);
    assert(first->poses[0] && !first->poses[1] && !first->poses[2]);
    assert((first->poses[0]->meters == std::array<double, 3>{0, 1, 0}));
    assert((first->poses[0]->xyzw == std::array<double, 4>{0, 0, 0, 1}));
    assert((first->buttons == 0 && first->analog == std::array<double, 4>{}));
    assert(!vr::decode(nullptr, p.size()));
    assert(!vr::decode(p.data(), 57) && !vr::decode(p.data(), 59));
    for (auto i : {0, 2, 3}) {
        p[i] ^= 0x80;
        assert(!read());
        p[i] ^= 0x80;
    }
    p[10] = 0x18;
    p[11] = 0xfc; // -1000 mm
    auto negative = read();
    assert(negative && negative->poses[0] && negative->poses[0]->meters[0] == -1);
    p[10] = 0;
    p[11] = 0x80;
    assert(!read()); // -32768 is outside the v1 range
    p[11] = p[22] = p[23] = 0;
    assert(!read()); // tracked with a zero quaternion
    p[3] = 0;
    p[52] = 255;
    p[55] = 51;
    p[56] = 0x34;
    p[57] = 0x12;
    auto controls = read();
    assert(controls && !controls->poses[0]); // untracked slots are ignored
    assert(controls->buttons == 0x1234);
    assert((controls->analog == std::array<double, 4>{1, 0, 0, 0.2}));
    for (auto value : {0xff, 0}) {
        for (int i = 4; i < 10; ++i) p[i] = std::uint8_t(value);
        auto f = read();
        assert(f && f->sequence == (value ? 65535 : 0));
        assert(f->timestamp == (value ? 0xffffffffu : 0u));
    }
}
