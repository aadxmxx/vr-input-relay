# Protocol compatibility

Version 1 is an exactly 58-byte binary snapshot. See the README for the field table. All integers are little-endian, with signed 16-bit pose coordinates and rotation components. Timestamp and sequence wrap modulo 2^32 and 2^16 respectively. A tracking bit set to zero means the corresponding pose is absent. Reserved mask bits must be zero.

### Reference fixture

For sequence 1, timestamp 1000, head position (0, 1, 0), rotation (0, 0, 0, 1), both controllers untracked, button mask 0 and neutral analog controls:

| Bytes | Meaning |
|---|---|
| 56 52 01 01 | magic, version, head tracked |
| 01 00 | sequence |
| e8 03 00 00 | timestamp |
| 00 00 e8 03 00 00 | position (millimeters) |
| 00 00 00 00 00 00 ff 7f | rotation |
| followed by 34 zero bytes | untracked hands, analog values, button mask |

Implementations in other languages should check exactly this fixture, then add malformed-packet and wraparound tests. Any future wire-format changes require a new version or compatible extension design; keep v1 decoding stable.

The decoder rejects malformed length, magic, version, tracking mask and invalid tracked quaternions. It is not a cryptographic integrity check, replay prevention across sessions, player authorization or rate limiting.
