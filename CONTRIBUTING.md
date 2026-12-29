# Contributing

We welcome real-world headset tests, bug reports, engine integration examples and small protocol improvements.

1. Fork the repository and create a focused branch.
2. Run `npm test`, `npm run demo`, and `npm run demo:udp` before submitting a pull request.
3. Add regression tests for any behavior or protocol change. Describe the compatibility and bandwidth implications of wire-format changes.
4. In a bug report, include runtime, engine version, tracking-loss conditions and a minimal synthetic reproduction. Do not include private tracking recordings, credentials or personal information.

Keep the core dependency-free and transport-independent. Proposed next steps: C# and C++ interoperability implementations using the reference fixture, and physical WebXR headset testing. See [the roadmap](docs/roadmap.md). We do not claim support for engines until tested. By contributing, you agree that your contribution is licensed under the project's MIT license.
