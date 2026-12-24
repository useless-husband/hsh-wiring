# Design

## Goal

An HSH guitar wiring with as many musically distinct pickup combinations as possible, using only passive parts
that fit in a guitar body and can be soldered by hand. Every combination must be safe: no position may short
the output while a pickup is on, and no coil may be left half-connected.

## Topology

### Pickup elements

Each pickup is reduced to a two-terminal element (X, Y):

- Single coil: X = hot lead, Y = ground lead.
- Humbucker (four-conductor): black is hard-wired to X, green to Y. A 2-pole rotary moves only red and white.

| Mode | Pole A (common = white) | Pole B (common = red) | Result |
|---|---|---|---|
| 1 series | → red | — | X–north–(red = white)–south–Y |
| 2 parallel | → X | → Y | both coils between X and Y |
| 3 north only | → Y | → Y | south coil has both ends on Y (shorted) |
| 4 south only | → X | → X | north coil has both ends on X (shorted) |

Shorting the unused coil instead of opening it keeps the wiring to two poles and matches common split wiring.

### Phase and on/off

A DPDT wired as a reverser maps (X, Y) to (u, w) or (w, u). A second DPDT does two things:

- pole 1 connects u to the element's top terminal `a` when on and opens it when off;
- pole 2 bridges the element's two chain nodes when off.

### Series/parallel skeleton

```
series:    HOT ─ a_N [N] b_N ─ J1 ─ a_M [M] b_M ─ J2 ─ a_B [B] b_B ─ GND
parallel:  HOT ─ a_N/a_M/a_B     b_N/b_M/b_B ─ GND
```

`a_N` is always HOT and `b_B` always GND. One 4PDT switches the four inner terminals: b_N (J1 | GND),
a_M (J1 | HOT), b_M (J2 | GND), a_B (J2 | HOT).

The difficult part is "off". In series mode an off pickup must be bypassed (shorted); in parallel mode it must be
disconnected, because a short across it would short HOT to GND. The bypass poles are therefore wired between the
**chain nodes** (HOT–J1, J1–J2, J2–GND), not across the element's own terminals. In parallel mode J1 and J2 are not
connected to anything except the bypass poles, so a bypass there does nothing. The only state that joins HOT to
GND is all three bypasses closed, i.e. every pickup off, which is the intended kill switch. `verify.mjs` checks
this for all 2,048 states.

## Verification model

`hsh.js` holds the netlist as data: coils, switches (contact lists per position), passive parts and soldered nets.
For a given state:

1. Nets and closed contacts are merged with union-find.
2. Every coil is an EMF in series with R + jωL, stamped as a Norton source. Parts are R, C or R + L admittances.
   Pots are two resistors from an audio-taper curve. The amplifier input is 1 MΩ ∥ 600 pF of cable.
3. The complex nodal matrix is solved by Gaussian elimination with partial pivoting. A 1 TΩ leak on every node
   keeps floating islands (switched-off pickups) from making the matrix singular.

An early version used a 1 GΩ leak; the solver then reported a few µV from coils that were electrically floating,
and the verifier flagged 832 false errors. The leak was reduced to 1 TΩ, and transfers below 1 µ are treated as zero.

Distinct sounds are counted by a key made of the per-coil transfer at 1 kHz and 5 kHz (rounded to 10⁻³, sign
normalised) and the output impedance (3 significant figures). Rounding at 5 significant figures split identical
states that sat on a rounding boundary (8800.0 vs 8800.1 Ω); 10⁻³ absolute on the transfers removed that while
still separating every real configuration. The final count equals the closed-form value (9 + 96 + 128).

## Passive voicing

The pickup inductance, its resistance and the cable/pot load form a resonant low-pass with a peak around
2.8 kHz (bridge humbucker in series) to 6 kHz (parallel humbucker). Two rotaries reshape it:

- **Resonance cap** adds 470 p–10 n across the output. With the bridge humbucker in series, 10 nF moves the peak
  from about 2.8 kHz to about 690 Hz.
- **Resonance damping** adds 470 k–22 k across the output. The peak goes from +5 dB to flat at about 100 kΩ;
  below about 47 kΩ it turns into a plain roll-off.

Values were picked from sweeps of the model, not from measurements.

## Rejected: LC notch

The first version had a Varitone-style notch: 2.2 kΩ + 500 mH inductor + one of five capacitors, shunted to ground.
The model showed it does not work as a notch with guitar pickups. Above its resonance the branch looks like
R + jωL_branch, while the pickup's own impedance rises as jωL_pickup with L_pickup ≈ 4 H. The attenuation above
resonance therefore stays near L_branch / (L_branch + L_pickup), so the "notch" becomes a broad cut of everything
above the tuned frequency (−22 dB at 1 kHz with the 860 Hz setting). A narrow notch would need L_branch ≫ 4 H,
around 20 H, which is not a practical part. A series-trap (parallel LC in the signal path) was also considered;
its depth is limited by the 200 kΩ pot load and it is either very narrow or very shallow. The damping-resistor
switch replaced it because its effect is predictable and large.

## Trade-offs

- **Rotary switches instead of on-on-on mini toggles** for the humbucker modes: on-on-on toggles differ in how
  the middle position is wired between brands, and four modes need four positions anyway.
- **13 controls** need a custom pickguard. Fewer controls (for example a 5-way blade plus push-pulls) give far
  fewer combinations.
- **No hum model per position beyond sign**: hum is estimated as each coil's polarity times its transfer at 60 Hz,
  which is enough to show which combinations cancel.
