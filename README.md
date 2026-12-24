# A Christmas tree of memories

A mobile-friendly greeting with a 3D gift bag, an animated tree and 50 photographs. The welcome screen projects paper panels, braided handles and particles onto a canvas. The tree loads WebGL only after the reveal.

The bag turns automatically. Drag it to rotate it by hand, or tap to pause and resume. Reduced motion slows the turn and removes the vertical float. The gift question is part of the greeting. Anyone with the public link can access the photos.

## Development

Use Node.js and Python 3. Install JavaScript dependencies with `npm ci`, then run `npm run build` and `npm test`. Serve the published directory locally using `python -m http.server --directory docs 8000`.

For welcome-only changes, run `npm run build:gift` and `npm run poster`. The paper texture is included. To regenerate it, install NumPy and opencv-python and run `python tools/bag_print.py /path/to/original-clip.mp4`. The mapping is specific to the first frame of the original 720 × 1280 movie. Keep the source recording outside the public repository.

The precomputed assets are included. To regenerate the tree geometry, run `python tools/grow.py`. To prepare a new authorized photo collection, install Pillow and pillow-heif and run `python tools/photos.py /path/to/photos.zip`.

GitHub Pages serves `docs/` from the main branch.
