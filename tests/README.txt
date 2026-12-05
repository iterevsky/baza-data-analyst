Run from archive root:
node tests/verify.js
python tests/verify.py
node tests/verify_ui.js
The Node test generates 381 vectors from the JS model; Python executes the exact SQL queries in data/d2d4.sqlite and exact Python snippets against data/d2d4.csv and compares answers. UI uses simulated DOM, not a browser.
