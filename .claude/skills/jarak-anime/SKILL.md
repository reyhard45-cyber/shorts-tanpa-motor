---
name: jarak-anime
description: Anime cel-shaded 3D characters (Laras, Arga) and the gang/window set for the "Jarak Satu Meter" series, built procedurally in three.js inside Remotion. Use when posing/animating them, adding expressions or characters, or building an episode or key visual.
---

# Jarak Satu Meter: anime 3D toolkit

Concept and story: `JARAK-SATU-METER.md`. Code: `src/videos/jarak/`.

## Files
- `anime.ts` holds the low-level building blocks:
  - `headGeo()`: sculpted head with a tapering jaw and planar front UVs for the face paint.
  - `lockGeo()`: tapered ribbon hair lock. `skull(theta, phi, r)` gives a point on the scalp. `hairTex()` makes the anime highlight ring.
  - `latheGeo()`: torso and clothes. Its seam is at the back, and a `gap` leaves an open front for open shirts or cardigans.
  - `inked()`: mesh plus an inverted-hull outline.
  - `cel()`: MeshToon material using the ramps `RAMP_SKIN`, `RAMP_CLOTH`, `RAMP_HAIR`.
- `face.ts`:
  - `animeFaceTex(face, {expr, talk, blink})` paints a 1024 canvas. Results are cached.
  - Styles: `cewek` (round lid, lash wing, tall iris) and `cowok` (flatter lid, thicker brows).
  - Expressions (`AEXPRS`): netral, senyum, ketawa, malu, kaget, ngambek, sedih, terpesona.
- `model.ts`:
  - `new AnimeChar(spec)` returns an object exposing `.root`, `.body`, `.head`, `.headMesh`, and the arm groups.
  - Methods: `.setPose({turn, bow, lean, headTurn, headNod, headTilt, armL/armR:{swing, raise, bend}, breathe})`, `.setFace(expr, talk, blink)`, and `.bustOnly()` (hides the legs).
  - `bow` pivots at the hips, so hips stay put while the upper body leans.
  - The specs `LARAS` and `ARGA` hold the hair build function, outfit function, and accessories (flower clip, pencil).
- `Sheets.tsx`: `JarakDesign` and `JarakFaces`, plus the shared `Lights`, `Post`, `Cam`, `Canvas3D`.
- `Key.tsx`: `JarakKey` key visual. Contains the gang set (`buildSide`), plants, clothesline, sky dome, and sketch card.

## Look rules
- Anime cel shading: 2-tone skin, 3-tone cloth and hair. Thin dark-brown outlines (hair 0.0065, body 0.011–0.012).
- Faces never receive shadows, which keeps them clean. Bodies cast shadows.
- Warm Indonesian skin tones (Laras `#f1c9a5`, Arga `#dcab84`). Don't make them pale.
- Dawn palette: indigo, then pink, then peach. Arga's room is lit warm (desk lamp); Laras's room is cool.
- Signature elements: the dashed "1 meter" line, handwritten sketch cards (Caveat font), and Bu Romlah's jemuran.
- The face texture only reads well from front to about 3/4. Turn heads toward the camera with `headTurn` and avoid pure profile.

## Gotchas
- With `turn` = ±π/2 the body faces across the gang. To show the face, turn the head toward the camera (negative `headTurn` for Laras on the left).
- Anything below the sill that sticks out past the wall's outer face (x = ±1.85) is visible. Use `bustOnly()` together with a hip-pivot `bow`.
- Render with `--gl=angle` and set `TEMP`/`TMP` to `D:\remotion-tmp`. A still takes about 1 minute on the UHD 620.
