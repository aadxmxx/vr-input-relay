# Unreal receive-side example

This is a preview C++ example, not an Unreal Engine plugin. The dependency-free reader, sequence receiver and coordinate conversion compile as C++17 independently of Unreal.

Copy `RelayFrame.hpp` and `UnrealRelayAvatar.h` into your UE5 C++ module. Keep one FVRRelayAvatar instance per authenticated remote player. Pass the complete binary packet and three separate child scene components (head/left/right) through your own networking layer on the game thread:

```cpp
FVRRelayAvatar RemoteAvatar;
// Called on game thread when a validated remote stream supplies a snapshot:
RemoteAvatar.Receive(PacketBytes, HeadComponent, LeftComponent, RightComponent);
// On reconnect/disconnect:
RemoteAvatar.ResetStream(HeadComponent, LeftComponent, RightComponent);
```

The receiver maps WebXR right-handed +X right/+Y up/-Z forward meters to Unreal left-handed +X forward/+Y right/+Z up centimeters, including the reflected quaternion. Place the components under a consistently aligned avatar root. If your wire producer uses a different coordinate basis, convert at the producer or adapt the receiver, but do not double-convert.

Run the independent v1 fixture:

```sh
g++ -std=c++17 -Wall -Wextra -Werror -pedantic examples/unreal/Fixture.cpp -o /tmp/vr-fixture
/tmp/vr-fixture
```

The Unreal Engine-specific header has not yet been compiled in Unreal or tested on hardware. This example does not authorize movement, replicate gameplay, perform native OpenXR capture or supply a network transport. The contributor's proposed standalone C++ reader in issue #3 is independent and remains welcome.
