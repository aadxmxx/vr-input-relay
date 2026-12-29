# Unity receive-side example

This is an integration preview, not a Unity package or a complete networking solution. The standalone C# decoder and coordinate conversion are exercised without a Unity installation.

1. Copy only `VrInputFrame.cs` and `RelayAvatar.cs` into a Unity project's Assets folder.
2. Add RelayAvatar to a remote avatar root; assign three separate child GameObjects for headset and hands (do not assign the root itself).
3. Deliver each authenticated peer's binary v1 packet to its own avatar's `Receive(byte[])` on the main thread. Reset the stream on reconnect and hide devices when a peer disconnects.
4. Interpret analog controls as normalized 0–1 values and buttons as an agreed mapping; use a separate reliable, authorized channel for discrete events.
5. Align each avatar's parent to your game's agreed shared origin. The conversion maps WebXR meters, +X right/+Y up/-Z forward, to Unity +Z forward, retaining meters. If your sender already uses Unity coordinates, convert it to the agreed WebXR basis before encoding or remove the receiver conversion consistently on both ends.

To verify the engine-neutral decoder locally:

```sh
dotnet run --project examples/unity/Fixture.csproj
```

No physical headsets, Unity Editor, scene scripting or production network transport were validated by this fixture. Visual transforms are not authority for physics or gameplay.
