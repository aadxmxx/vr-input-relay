# Read a v1 snapshot in C++17

From the repository root, use a C++17 compiler with assertions enabled:

```sh
c++ -std=c++17 -Wall -Wextra -pedantic examples/cpp17/fixture.cpp -o vr-fixture
./vr-fixture
```

Success is silent and exits with status 0. This standalone check needs only the standard library. It reads the [58-byte reference fixture](../../docs/protocol.md#reference-fixture) and checks malformed frames, controls and counter boundaries.

To use the reader, include `v1.hpp` and pass the bytes of one snapshot to `vr::decode(data, size)`. It returns `std::nullopt` for an invalid frame. On success, `frame->poses[0]`, `[1]` and `[2]` hold the head, left hand and right hand respectively. An untracked pose is empty.

The reader assembles little-endian values explicitly. It converts signed millimeters to meters by dividing by 1000. The fixture's head height of 1000 mm becomes 1.0 m. Rotations are normalized in x, y, z, w order.

This example reads one snapshot at a time in the sender's coordinate system. For per-peer sequence filtering and conversion to Unreal coordinates, see the [Unreal example](../unreal/).

Verification covers synthetic frames only. No headset, Unreal Engine or OpenXR runtime was tested.
