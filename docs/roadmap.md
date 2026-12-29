# Roadmap

## Available
- Compact, versioned multiplayer snapshots with tracking flags.
- Sequence wraparound and stale-packet rejection.
- Pose interpolation for remote visuals.
- WebXR input adapter with synthetic tests.
- Cross-language v1 wire-format fixture.
- Local UDP transport example.

## Seeking contributions
- Physical testing on Quest and other WebXR-capable headsets, including controller loss/reconnect and non-standard controllers.
- Small independent C# and C++ decoders validated against the same protocol fixture.
- An engine-neutral jitter-buffer design with measured latency and dropout behavior.

## Future
- Evaluate thumbstick and hand-joint data without breaking v1 compatibility.
- Consider a package registry release after real downstream use and a stable API review.

Dates and engine compatibility are not promised. We welcome practical feedback, measured results and focused PRs.
