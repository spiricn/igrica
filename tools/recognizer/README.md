# Glyph recognizer training

Trains the small CNN that judges her handwriting. Output goes to `public/glyph-model/`
(`weights.bin` + `model.json`) and is run in the browser by `src/recognizer/model.ts`.

```bash
uv venv .venv && uv pip install --python .venv/bin/python torch --index-url https://download.pytorch.org/whl/cpu
uv pip install --python .venv/bin/python numpy pillow scikit-image scipy fonttools brotli
# data/: MNIST idx files in data/mnist, CoMNIST zips unpacked in data/comnist, then
python3 fetch_fonts.py data/fonts
.venv/bin/python build_data.py     # ~30 s, writes data/dataset.npz
.venv/bin/python train.py          # ~10 min on CPU, EPOCHS=6 by default via env
node parity.ts                     # TypeScript forward pass must match PyTorch
```

`render()` in `common.py` and `rasterize()` in `src/recognizer/model.ts` must stay identical.

## Data and credits

- MNIST handwritten digits (LeCun, Cortes, Burges).
- CoMNIST, crowd-sourced finger-drawn Cyrillic and Latin letters, by Gregory Vial,
  CC BY-SA 4.0, https://github.com/GregVial/CoMNIST
- Glyphs rendered from open fonts (Google Fonts and system fonts) as synthetic samples.
  Ђ Љ Њ Ћ Џ have no real handwriting data and are trained from fonts only.
