#pragma once
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <optional>

namespace vr {
struct Pose {
    std::array<double, 3> meters;
    std::array<double, 4> xyzw;
};

struct Frame {
    std::uint16_t sequence, buttons;
    std::uint32_t timestamp;
    std::array<std::optional<Pose>, 3> poses; // head, left, right
    std::array<double, 4> analog; // left trigger/grip, right trigger/grip
};

inline std::optional<Frame> decode(const std::uint8_t* p, std::size_t size) {
    if (!p || size != 58 || p[0] != 0x56 || p[1] != 0x52 ||
        p[2] != 1 || (p[3] & 0xf8)) return std::nullopt;

    auto u16 = [p](std::size_t i) -> std::uint16_t {
        return std::uint16_t(p[i] | (std::uint16_t(p[i + 1]) << 8));
    };
    auto i16 = [u16](std::size_t i) {
        const std::int32_t v = u16(i);
        return v < 32768 ? v : v - 65536;
    };

    Frame f{};
    f.sequence = u16(4);
    f.timestamp = u16(6) | (std::uint32_t(u16(8)) << 16);
    for (std::size_t i = 0; i < 3; ++i) {
        if (!(p[3] & (1u << i))) continue;
        const auto offset = 10 + 14 * i;
        Pose pose{};
        for (std::size_t j = 0; j < 3; ++j) {
            auto mm = i16(offset + 2 * j);
            if (mm == -32768) return std::nullopt;
            pose.meters[j] = mm / 1000.0;
        }
        double norm2 = 0;
        for (std::size_t j = 0; j < 4; ++j) {
            auto raw = i16(offset + 6 + 2 * j);
            if (raw == -32768) return std::nullopt;
            double q = raw / 32767.0;
            pose.xyzw[j] = q;
            norm2 += q * q;
        }
        double norm = std::sqrt(norm2);
        if (std::abs(norm - 1.0) > 0.0001) return std::nullopt;
        for (auto& q : pose.xyzw) q /= norm;
        f.poses[i] = pose;
    }
    for (std::size_t i = 0; i < 4; ++i) f.analog[i] = p[52 + i] / 255.0;
    f.buttons = u16(56);
    return f;
}
} // namespace vr
