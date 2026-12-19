Vendored build of Sumi (https://github.com/daretodave/sumi, MIT, see LICENSE) used as the rendering engine.

- `sumi.js` + `sumi_bg.wasm`: the SERVER build of the `sumi-wasm` crate (branch `wasm`, commit cdc0db9), compiled with
  `--features jpeg,webp` and opt-level 3 (speed over size), `wasm-opt -O3`. Fontless: Inter is loaded from `fonts/`.
- `../sumi-web/sumi_bg.wasm`: the small browser build (no JPEG/WebP decoders) bundled into `browser/`, not published to npm.
- `fonts/`: Inter 400/700 (SIL OFL 1.1, see `fonts/OFL.txt`).
