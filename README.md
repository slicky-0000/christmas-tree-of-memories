# A Christmas tree of memories

A static, mobile-friendly greeting with an animated tree and 50 prepared photographs. The viewer uses WebGL and touch gestures. Python generates the geometry and the metadata-free photo assets.

## Development

Use Node.js and Python 3. Install JavaScript dependencies with `npm install`, then `npm run build` and `npm test`. Serve the published directory locally using `python -m http.server --directory docs 8000`.

The precomputed assets are included. To regenerate the tree geometry, run `python tools/grow.py`. To prepare a new authorized photo collection, install Pillow and pillow-heif and run `python tools/photos.py /path/to/photos.zip`.

GitHub Pages serves `docs/` from the main branch.
