# Blueprint kit: how to edit this board

This repo is the synced data for **Blueprint** (Mason's startup canvas app at m14mason.github.io/blueprint).
The app on his Mac and iPhone pulls `blueprint.json` from here about every 45 seconds and pushes its own edits.

## Read first
- `node bp.mjs list` shows projects. `node bp.mjs board "Resell OS"` shows the roadmap, tasks and every board item with its id.
- `node bp.mjs doc <id>` prints a full document or web page.

## Change the board (preferred: the CLI)
Write a JSON array of operations and apply it:

```bash
cat > /tmp/ops.json <<'EOF'
[{"op":"add_note","section":"Competition","text":"Vendoo starts at $14.99/mo","color":"yellow","ref":"a"},
 {"op":"add_note","section":"Competition","text":"Casual resellers are underserved","color":"blue","ref":"b"},
 {"op":"connect","from":"a","to":"b"},
 {"op":"add_task","text":"Call 3 resellers","who":"you"}]
EOF
node bp.mjs ops "Resell OS" /tmp/ops.json
```

Operations: `add_note {section,text,color,ref?}`, `add_doc {section,title,body,deliverable?}`, `add_page {section,title,html}`,
`add_link {section,url,title}`, `add_section {title,color}`, `edit_item {id,text?,title?,body?,html?}`, `move_item {id,section}`,
`delete_item {id}`, `connect {from,to,label?}`, `park {text}`, `add_task {text,who}`, `complete_task {id}`, `set_tasks {tasks:[{text,who}]}`.
Task ops apply to the project's current phase. Colors: yellow=fact, blue=insight/decision, orange=risk, purple=open question, green=idea.

## Rules
- One idea per note, under 30 words. Longer research goes in a doc. Sources go in `add_link`.
- Never invent facts. Mark assumptions.
- If you edit `blueprint.json` by hand: keep ids unique (8 random chars), keep it valid JSON, and set the project's `updatedAt` to the current time in milliseconds. Otherwise the app may keep its own copy.
- Then commit and push to `main`: `git add -A && git commit -m "Board: <what changed>" && git push`.
- Photos live in `images/<id>.jpg`. Don't rename them.

## File shape
`{ projects: [ { id, name, idea, goal, updatedAt, currentPhaseId, phases: [{id,title,desc,kind,done,tasks:[{id,text,done,who}]}], items: [...], edges: [{id,from,to,label?}], chats: {phaseId: [messages]} } ], deleted: {projectId: ts} }`
Item types: `section {title,color,x,y,w,h}`, `sticky {text,color,sec}`, `doc {title,body,deliverable?,sec}`, `page {title,html,sec}`, `link {url,title,sec}`, `image {imgId,caption,sec}`. All have `id,x,y,w,h`.

<!-- Blueprint kit v2 -->
