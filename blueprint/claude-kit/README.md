# blueprint-data

Private sync storage for [Blueprint](https://m14mason.github.io/blueprint/). Keep this repo **private**: it holds your whole board.

- `blueprint.json`: every project, roadmap, task, note and chat
- `images/`: photos from the board
- `bp.mjs` + `CLAUDE.md`: lets Claude Code read and edit the board (`node bp.mjs help`)

Restore an old version with normal git history: `git log blueprint.json`, then `git checkout <commit> -- blueprint.json` and push.

<!-- Blueprint kit v2 -->
