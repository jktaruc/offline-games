# Performance budget — Parramatta Park v3

> **Measurement status:** all numbers below come from headless Chromium with **software rendering (SwiftShader)** on a
> 2-core cloud container, plus GitHub Actions runners. **Nothing has been measured on a physical iPhone or a desktop GPU
> yet.** The FPS targets are therefore *unverified*.

## Targets (from the brief)
| Target | Status |
|---|---|
| ≥ 30 FPS on an iPhone 13-class device, Medium | **Not measured** (needs a device run; see the procedure below) |
| ≈ 60 FPS on a suitable desktop | **Not measured** on a GPU |
| Interactive within 5 s on a documented network | Estimated below; local server: 1.2–2.5 s to interactive |
| Progressive loading | Partial: the 2D map and HUD work before 3D; 3D waits for all essentials (see limitations) |
| No crashes or excessive memory | 26/26 automated checks pass in Chromium; JS heap ≈ 125–135 MB on Medium |

## Download budget per preset (measured from the build manifest)
| Preset | Files | Raw | Transfer (gzip on JSON/JS/bin) | At "Fast 4G" 20 Mb/s, 60 ms RTT |
|---|---|---|---|---|
| Low | 42 | 5.1 MB | ≈ 4.1 MB | ≈ 1.8 s transfer |
| Medium (phone default) | 53 | 6.0 MB | ≈ 4.9 MB | ≈ 2.2 s transfer |
| High / Ultra | 53 | 11.1 MB | ≈ 10.0 MB | ≈ 4.3 s transfer |

The 5-second target is therefore plausible for Medium on Fast 4G, provided scene build and shader compilation take
under about 2.5 s on the device. That is **unverified on iPhone**. Repeat visits load from the service-worker cache.

## Runtime budget (Medium, measured in software GL at the gatehouse spawn)
| Metric | Budget | Measured |
|---|---|---|
| Draw calls | ≤ 300 | 255 |
| Triangles / frame | ≤ 600 k | 415 k |
| GPU textures | ≤ 48 | 38 |
| JS heap | ≤ 200 MB | ≈ 130 MB |
| Trees drawn as hi / lo / impostor | — | 0 / 14 / 1 314 (camera at the gate) |
| FPS (SwiftShader, 1280 × 760, dynamic resolution on) | not meaningful | 20.6 |

## Preset definitions (`js/main.js → GRAPHICS`)
| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Pixel ratio cap | 0.85 | 1.5 | 2 | 2 |
| Dynamic resolution | on (min 0.55) | on | off | off |
| Shadows | off | 1024², 45 m | 2048², 70 m | 4096², 110 m |
| Normal maps | off | on | on | on |
| Texture set | 512 | 512 | 1 k | 1 k |
| Terrain mesh (slice / park) | 4 m / 15 m | 2 m / 10 m | 2 m / 5 m | 2 m / 5 m |
| Grass per 12 m tile (×9 tiles) | 0 | 650 | 1 500 | 2 800 |
| Tree full / reduced / impostor distances | — / 55 / 900 m | 28 / 95 / 1 300 m | 60 / 170 / 1 900 m | 110 / 280 / 2 600 m |
| Clouds, MSAA | no, no | yes, no | yes, no | yes, alpha-to-coverage |

Auto selection: touch devices → Medium, `deviceMemory ≤ 2` → Low, desktop → High. The user can override this in
Menu → Graphics; the choice persists and the page reloads at the same position.

## Techniques in place
* WebGL2 (three.js r187), with no WebGPU requirement. A single vendored ES module, so there is no CDN at runtime.
* GPU instancing for trees (per species and LOD), grass, fallen leaves and furniture. Furniture is merged into one draw call per material.
* CPU frustum culling and 3-level tree LOD every 0.3 s. Impostors are baked at runtime into a 4-cell atlas.
* Meshopt-compressed tree GLBs (total 1.2 MB), with dequantisation baked at load.
* Shadow camera follows the viewer and snaps to texels. Shadows are short-range only.
* Dynamic resolution on Low and Medium (target about 30 FPS).
* Service-worker offline cache, versioned by build hash.

## Not yet done (candidates for Phase 8)
KTX2/Basis textures (about 4× less GPU memory), spatial chunking of the terrain and splat, progressive tree loading,
baked lighting and AO for static meshes, and moving the shader-compilation warm-up behind the loading screen on iOS.

## How to measure on a real iPhone 13 (procedure)
1. Open `…/parramatta-park-v3/?q=medium` in Safari.
2. Walk the tour route (Tour button) for 2 minutes.
3. Read the FPS counter at the bottom left. Record minimum and median FPS and the load time (stopwatch from tap to "Ready").
4. Record any reloads (memory pressure) and any battery or heat warnings.
5. Add the results to this table along with the device, iOS version and network.
