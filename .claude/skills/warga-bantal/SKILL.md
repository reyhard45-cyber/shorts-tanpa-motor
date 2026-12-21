---
name: warga-bantal
description: House style and API for the "Warga Bantal" chunky 3D toy characters (three.js inside Remotion). Use when adding a character, changing outfits/faces/expressions, posing or animating the cast, or building a Short with them.
---

# Warga Bantal

Original chunky-toy cast built procedurally in three.js (no Blender, no downloaded models). Code: `src/videos/warga/`.

## Look rules (keep these, they are what makes the cast recognisable)
- **Pillow head:** a wide rounded box (1.18 x 0.98 x 0.92), about 45% of body height. It is wider than tall, never a tall pill.
- **Painted face:** drawn on a canvas and projected straight onto the head front (`faceBox` sets planar UVs).
  - Eyes are tall dark beans with two white glints.
  - Thick brows drive the expression.
  - Always pink blush ovals. Mouth is small.
- **Body:** stubby rounded torso, two-part arms (elbow pivot) with round mitten hands, short capsule legs.
- **Feet:** everyone wears **sandal jepit** (cream sole + coloured base + strap). The sandal colour is the character's accent.
- **Shading:** MeshToonMaterial with a 3-step ramp. Warm hemisphere light, warm sun with soft shadows, cool rim from behind. NEUTRAL tone map, light bloom. No outlines.
- **Palette:** warm, saturated, Indonesian everyday: batik/daster florals, kotak-kotak sarung, striped kids' tees.
- **No brands or real people.** Keep characters original, and don't copy another channel's character designs.

## Files
- `face.ts`:
  - `faceTexture(spec, {expr, talk, blink})` returns a cached CanvasTexture.
  - Expressions (`EXPRS`): netral, senyum, ketawa, kaget, sedih, kesal, malas, licik, panik, nangis.
  - `terpesona` (heart eyes, big blush) is valid but left out of `EXPRS` so the 5x2 faces sheet still fits.
  - Extras: `bags` (kantong mata), `kumis`, `plester`, `freckles`, `lashes`, `lipstick`, `sparkle` (star glints in the eyes, for the "glowing" characters).
- `wajah.ts` (20 Dec 2026; the style test was approved by the user on 21 Dec 2026): faces redrawn every frame instead of swapped stickers.
  - The user called the `face.ts` faces "tempelan" (stuck on): one finished drawing per expression, a two-state mouth, an on/off blink.
  - A face is a set of numbers (`Muka`): brows per side, lid opening, upper/lower lid, iris size, gaze, mouth opening/width/smile/roundness/skew, blush, sweat, chewing, pillow creases.
  - `raut(name)` gives a preset. New in-between ones that `face.ts` cannot draw: `bingung`, `curiga`, `protes`, `sadar`, `datar`, `senyumTipis`.
  - `mukaPada(keys, f)` blends a timeline of presets with a small anticipation and overshoot. `hidupkan(m, {...})` adds blinks, small eye darts, gaze, lip shapes from the vowels of the word being spoken (word timings from the voice JSON) and a little parallax when the head turns.
  - Do not force a blink on a wide-eyed preset: it lands on the exact frame of the surprise and reads as closed eyes.
  - Use it with `warga.setMuka(muka)` every frame. Example: `src/videos/struk/TesGaya.tsx`.
- `rig.ts`:
  - `new Warga(spec)` returns `.root` (add it to the scene). Then call `.setPose(pose)` and `.setFace(expr, talk, blink)` every frame.
  - `.setMuka(muka)` replaces `.setFace` for a character that uses `wajah.ts` (do not mix the two on one character).
  - `.setBantal(tekan, penyok, sisi)`: the head as an actual pillow. `tekan` flattens it from the top (negative stretches it, for the rebound), `penyok` dents a cheek on side +1 or -1. Hair, glasses and ears follow. Pair a dent with `muka.kerut` so crease lines show on the face.
  - In a vertical frame a head is about 1.2 m wide, so a close-up needs the camera about 5.5 m away at fov 30. Closer than that and the head is wider than the screen.
  - Hair options: `jambul | rol | peci | hijab | cepak | cepol | belah`.
    - `belah` is middle-part curtain hair (Reza). Its two fringe panels are `strands` too, so `Pose.hair` sways them.
    - `cepol` is a bun with a scrunchie (colour from `hijab`), a side fringe and two loose strands. `Pose.hair` sways the strands; keep it at 0.3–0.5.
  - Bottoms: `pants | shorts | sarung | daster`.
  - Props in the right hand: `esteh | kopi | kopi4 | centong | hp | layangan`.
    - Props hang off the hand frame, so they are upright when the forearm hangs down. `kopi4` (4-cup carrier) is counter-rotated to sit level for a forearm held forward: use `armR: {swing: 0.4, raise: 0, bend: 1.4}`.
  - Glasses: set `glasses` to a colour.
  - Cloth textures: `stripes()`, `flowers()`, `tartan()`, `clothTex()`.
  - Helpers: `walkPose(phase)`, `idlePose(t, seed)`, `blinkAt(frame, seed)`.
- Top front `celemek`: barista apron (curved bib + flared skirt + waist band) coloured by `top.accent`.
- `rbox`, `cyl`, `sphere`, `mesh`, `toon`, `clothTex` are exported for building sets.
- `cast.ts`: APRI, ISTI, PAK_HENDAR, BU_ENDANG, ADIT, `CAST`, plus DINA and REZA (Kos Bu Endang) and `KOS_CAST`.
  - Names were changed on 3 Dec 2026 (old: Ucup, Nisa, Pak Jamal, Bu Darmi, Kipli, Dinda). Never reintroduce the old names.
  - Reza: `scale` 1.1, `headScale` 0.92, `belah` hair, light-blue `kerah` shirt, `kopi4`, `sparkle`.
  - Dina uses `scale` 1.04 and `headScale` 0.94: a touch taller with a smaller head, so she reads as "glowing" next to Apri.

## Kos Bu Endang (series)
- Script and concept: `KOS-BU-ENDANG.md`.
- Set: `src/videos/kos/set.ts` `buildKos()` returns `{root, ember, gateL, gateR, splash}`.
  - Building at z = -4.5, gate on the right wall at x = 6.6, bench at (-2.1, 0.3), ember at (0.7, 1.55).
- Storyboard: `src/videos/kos/Board.tsx` `KosBoard` (frame = shot). It uses the shot data shape `{cam, actors, line, glow, splash, drops, emberTip, gate}`.
  - Sitting: `{bob: -0.05, legL: 1.45, legR: 1.45}` with the root at the seat.
  - Lying on the back: the actor's `lie` angle (quaternion Y(lie) x X(-π/2)).
  - Flying or tripping: `rot` z ≈ 0.9 (it pivots at the feet).
- Episode v2 (current): `src/videos/kos/EpisodeV2.tsx` `KosEp1V2`, voice from `tools/voice_kos2.py` → `voice2.json`. Use this as the template for the next episodes.
  - Shots take `who` (subject); an auto-dodge rotates each camera around its look point until no other head blocks it, it is not behind a wall, and the subject faces the lens. `lock: true` skips it, `follow: who` tracks an actor. `DODGE_LOG` prints the choices.
  - Big chibi heads: keep talking partners about 2 m apart and cheat them half toward the lens. Side-on at 1 m their faces hide each other.
- Episode v1 (archived): `src/videos/kos/Episode.tsx` `KosEp1`.
  - Key frames come from `voice.json` through `S(id)` and `E(id)`.
  - Per-character director functions return `{vis, pos, pose, expr, talk, pop, quat, tea}`.
  - `talking(who, f)` flaps the mouth during that character's words.
  - `SHOTS` are camera lerps a→b with an optional `glow`. `KICKS` drive camera shake.
  - Overlays: `NameCard`, `Subtitle` (speaker chip + word highlight), `Glow`, `Hearts`, `EndCard`.
  - Reset `root.rotation` before `setPose` every frame, because lying and flying use quaternions.
  - `w.setTea(level)` is Apri's es teh meter (0–1).
  - Ep 1 ends on a cliffhanger, not a spoiler teaser: second Mode Glowing (Reza), Dina lights up, music cuts dead, tea drains (`srooot`), Apri "Itu... siapa?", hard cut to a black `EndCard` with the `sting` SFX, the part-2 title and a comment question. Keep this shape: raise a question, cut before answering.
- Voice for Adit is a manual recording from the ElevenLabs web app (library voices are blocked on the free API). See `MANUAL` in `tools/voice_kos.py`.
- Glowing mode: pink rim light, bloom 0.45, pink vignette, and SVG sparkles in the DOM. Stronger than this washes the character out.
- Vertical framing: the horizontal FOV is only about 0.56× the vertical. Wide shots need the camera about 12 units back with fov 42.
- `Sheets.tsx`: compositions `WargaLineup`, `WargaFaces` (prop `who` = cast index), `WargaTurn`, `WargaDemo`. It also holds the shared `Studio` (lights + floor), `Post`, `Cam`.

## Struk dari Besok (series, from 21 Dec 2026)
Script: `STRUK-DARI-BESOK.md` (three parts, approved by the user). Code in `src/videos/struk/`:
- `mesin.tsx`: shared by all three parts. `waktu(voice)` gives `S/E/W` (line start, line end, word start) so every cut and gesture is written relative to the voice file and moves by itself when the voice is regenerated. `Pemain` wraps a `Warga` with a face timeline (`Kunci[]`), words for lip-sync and forced blinks; `pemain.atur(f, blok, bicara, bantal)` poses it for one frame (`blok` null hides it). `pindah()` walks someone from a to b; `Blok.duduk` sits with legs straight out (root 0.55 below the seat).
- `toko.ts`: shop interior. `hari()` swaps the wall calendar, `luar()` what is behind the front glass (night, day, rain), `kulkasIsi` the bottles in the drinks fridge, `barang` the items on the counter.
- `jalan.ts`: the street. Shop front on the -z side, bus shelter on the +z side, zebra crossing between them, `hujan()`, `awan()` (returns the sky colour), `basah()`.
- `Part1.tsx`: composition `StrukPart1`. A shot is `{ from, t: "toko" | "luar", a, b, apri?, kasir?, dina?, buram?, balik? }`; a character without a closure is not in the shot. `balik` means the camera stands behind the counter (interior) or behind the shelter (street), so that wall is hidden.
- Lighting rule (user, 21 Dec 2026: Apri's hair "looked different" in the first test): warm series lights, and the key light always comes from the camera's upper left. `Part1.tsx` computes the key position from the camera every frame; do the same in a new set and compare one still with an old episode before rendering.
- Voice: `tools/voice_struk_p1.py`. `--sketsa` writes the timeline with estimated durations and no API call (json gets `sketsa: true`, the video shows a "SKETSA" tag); without the flag it spends ElevenLabs credits, which needs the user's go-ahead. Cashier voice: Haki (chosen by the user).
- Portrait frames are narrow: at fov 30 the frame is only about 0.15 m wide per metre of distance on each side of centre. Two heads side by side need about fov 38 at 7.5 m; for a single, leave the partner out of the shot instead of fighting the framing.

## Pose conventions
- `turn` is the whole-body yaw (0 = facing the camera).
- `armL`/`armR` take `{swing, raise, bend}`:
  - `swing` > 0 swings the arm forward.
  - `raise` lifts it sideways (about 2.5 = straight up, for a wave).
  - `bend` is the elbow.
- `legL`/`legR` > 0 swings that leg forward.
- `bob` moves the body up and down. `squash` > 0 squashes it (anticipation and landing).
- Talking: toggle `talk` every 3–4 frames while a line plays. Better: drive it from word timings (`voice.json` frames).

## Adding a character
1. Add a `Spec` to `cast.ts`. Choose the skin, hair style, top (+ `front`: hoodie/koko/kerah), bottom, sandal accent, prop, and face extras.
2. Check it with `npx remotion still src/index.ts WargaLineup out/warga/lineup.png --frame=20 --gl=angle` (add it to `CAST` and `LINE_X`).
3. Check its faces with `WargaFaces --props='{"who":N}'`.

## Render notes
- The laptop has an Intel UHD 620 and no Chrome. Always pass `--gl=angle`, and set `TEMP`/`TMP` to `D:\remotion-tmp`.
- Faces are canvas textures cached by key, so changing an expression costs nothing.
- Shadows use one 2048 map. Keep the cast within about ±9 units of the origin, or move the light's shadow camera with them.
