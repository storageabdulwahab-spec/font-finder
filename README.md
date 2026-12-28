# Font Finder

Run it on your own computer (needs Node.js 22.21 or newer, from nodejs.org):

    node dev-server.mjs

Then open http://localhost:8787

- Without a key it runs in **practice mode** (no AI).
- With a free Google key, on Mac or Linux:  GEMINI_API_KEY=your-key node dev-server.mjs

Never put your key inside any file in this folder.

Files: `public/` is the page, `src/` is the small server, `test/` checks that it works.
