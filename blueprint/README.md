# Blueprint

Buildpad-style startup workspace: infinite canvas, phase roadmap with tasks, AI co-founder (Claude API agent, Claude app bridge, Gemini, OpenRouter), autopilot, deliverables, GitHub sync that Claude Code can edit. Live at https://m14mason.github.io/blueprint/

## Develop
Edit files in `src/`, then run `./build.sh` (concatenates `src/*.js` into `app.js` and the CSS into `app.css`, then syntax-checks).
`seed.js` holds the Resell OS starter data; delete it and its script tag to ship with no personal data.
`claude-kit/` is copied into the private `blueprint-data` repo when sync is connected (CLAUDE.md + `bp.mjs` CLI).
