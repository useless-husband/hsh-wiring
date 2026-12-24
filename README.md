# hsh-wiring

A fully passive "super-switch" wiring for an HSH electric guitar: **233 distinct pickup combinations** from
7 mini toggles and 2 rotary switches, plus two 6-position passive voicing switches (8,388 settings in total).
No battery, no active parts — only switches, pots, resistors and capacitors.

Every switch position was checked by an exhaustive circuit simulation of the exact netlist the wiring table is
generated from: all 2,048 pickup-switch states, 0 shorts, 0 missing coils, impedances match series/parallel theory.

[繁體中文說明](README.zh-TW.md) · [Schematic (web)](https://useless-husband.github.io/hsh-wiring/) ·
[Schematic (A3 PDF)](docs/schematic.pdf) · [Wiring table](docs/WIRING.zh-TW.md)

![Schematic](docs/schematic.png)

## Controls

| Control | Part | What it does |
|---|---|---|
| Series/parallel | 4PDT on-on toggle | Pickups that are on are combined in series or in parallel |
| Neck / middle / bridge on | 3 × DPDT on-on | Each pickup on or off, independently |
| Neck / middle / bridge phase | 3 × DPDT on-on | Each pickup in or out of phase, independently |
| Neck mode, bridge mode | 2 × 2-pole rotary, stop set to 4 | Series, parallel, north coil only, south coil only |
| Resonance cap | 1-pole 6-way rotary | None, 470p, 1n, 2.2n, 4.7n, 10n across the output: moves the pickup resonance down |
| Resonance damping | 1-pole 6-way rotary | None, 470k, 220k, 100k, 47k, 22k across the output: flattens the resonant peak |
| Volume, tone | 2 × 500k audio pots | Standard, with a 1n ∥ 150k treble bleed |

All three pickups off grounds the output (a kill switch).

## Verification

```
$ node verify.mjs
{
  "states": 2048,
  "errors": 0,
  "unique": 234,
  "unique_sounding": 233,
  "byPickups": { "one": 9, "two": 96, "three": 128, "mute": 1 },
  "withToneCircuits": 8388
}
驗證通過：2048 種開關組合、0 錯誤、233 種不重複接法
```

For every combination of the 11 pickup-switching poles (2 × 2³ × 2³ × 4 × 4 = 2,048 states) the script:

1. merges the soldered nets and the closed switch contacts (union-find),
2. solves the resulting network with complex nodal analysis, each coil modelled as an EMF in series with R + jωL,
3. checks that the output is shorted **only** when every pickup is off,
4. checks that every coil that should sound has a non-zero transfer and every other coil has exactly zero,
5. checks the output impedance against the expected series/parallel combination of the selected pickups (< 0.1 %),
6. checks the polarity of each coil against its phase switch,
7. counts distinct sounds: two states are the same sound if their per-coil transfer vectors (at 1 kHz and 5 kHz,
   up to a global sign flip) and output impedance agree.

The count agrees with the closed-form value: 9 single pickups (4 + 1 + 4), 96 pairs, 128 triples.
The script exits non-zero if any of this fails; CI runs it on every push.

## Bench test after soldering

Plug a cable in, volume on 10, measure tip-to-sleeve resistance with a multimeter. Expected values (computed from
the same model with typical coil resistances) are in [the wiring table](docs/WIRING.zh-TW.md#焊好後怎麼測):
e.g. neck series 7.87 kΩ, neck parallel 1.99 kΩ, neck + bridge in series 16.25 kΩ, all off 0 Ω. If a switch
does not change the reading, that switch group is miswired.

## How it works

- **Per-pickup module.** Each pickup is a two-terminal element. A DPDT reversing switch sets its polarity; a
  second DPDT connects it (pole 1) and, when off, bridges its two chain nodes (pole 2).
- **Series/parallel skeleton.** The three elements sit on a chain `HOT – N – J1 – M – J2 – B – GND`. One 4PDT
  moves the four inner element terminals between the chain nodes (series) and HOT/GND (parallel). The bypass
  poles land on J1/J2, which float in parallel mode, so switching a pickup off never shorts the output unless all
  three are off.
- **Humbucker modes.** With black fixed to X and green fixed to Y, a 2-pole rotary moves only red and white:
  series (red = white), parallel (white = X, red = Y), north only (red = white = Y, south coil shorted), south
  only (red = white = X, north coil shorted).
- **Passive voicing.** The pickup and cable form a resonant low-pass. Extra capacitance lowers its frequency;
  a load resistor lowers its Q.

More in [docs/DESIGN.md](docs/DESIGN.md).

## Limitations

- Not yet built on a real guitar; all numbers come from the model.
- Coil values are typical (4.0–4.4 kΩ / 2.1–2.3 H per humbucker coil, 6.0 kΩ / 2.6 H single coil). Coil
  capacitance and magnetic coupling between coils are not modelled, so the small damping from a shorted coil
  in split mode is not shown.
- The schematic (`schematic.mjs`) is laid out by hand and is not generated from the netlist, so it is checked by
  eye. The wiring table is generated directly from the verified netlist and is the reference when building.
- Toggle lever direction differs between brands. Check with a multimeter which lever position joins lug 2 to lug 1.
- Pickup colour codes are Seymour Duncan's; other brands must be mapped first.
- With all three pickups in series the middle single coil is not hum-cancelling unless it is reverse-wound /
  reverse-polarity.

## Related work

- Brian May's Red Special: three single coils in series with an on/off and a phase switch per pickup. This design
  uses the same per-pickup idea and adds a series/parallel skeleton and humbucker modes.
- Seymour Duncan Triple Shot rings: the same four humbucker modes (series, parallel, either coil) per pickup.
- Fender S-1 and Jimmy Page-style Les Paul wiring: push-switches adding series and out-of-phase combinations.
- Gibson Varitone: a passive inductor-capacitor notch selector. An LC notch was tried here and dropped: the pickup
  itself is a 2–4 H inductor, so a shunt notch only becomes narrow with a branch inductor many times larger
  (≈ 20 H), which is not practical. See [DESIGN.md](docs/DESIGN.md#rejected-lc-notch).

## Files and commands

| File | Purpose |
|---|---|
| `hsh.js` | Netlist (coils, switches, parts, soldered nets) and the passive-circuit solver |
| `verify.mjs` | Exhaustive verification, writes `results.json` |
| `build.mjs` | Generates `docs/WIRING.zh-TW.md` (wiring table, parts list, expected meter readings) |
| `schematic.mjs` | Generates `index.html` (the schematic) |

```
make test    # node verify.mjs
make build   # regenerate index.html and docs/WIRING.zh-TW.md
make check   # build + test, fail if generated files are out of date
```

Requires Node.js 18 or newer; no dependencies.

## License

MIT
