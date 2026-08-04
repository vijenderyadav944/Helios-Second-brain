# HELIOS · Memory

**A second brain you fly through, not a folder you search.**

Helios Memory is the long-term memory layer of [HELIOS](https://github.com/), the
local-first AI operating system. Everything you choose to keep — notes, papers, code,
conversations, screenshots, voice memos — becomes a star in a sky you can move through.
Nothing leaves your machine.

It is not a notes app. There are no folders, no "New Document" button, and no search
results page. You ask a question and the sky rearranges itself around the answer.

![The cosmos view — eight project worlds on a slow spiral, each surrounded by its memories](docs/screenshots/01-cosmos.png)

---

## The one idea

**Recency is light.**

Every memory carries a temperature. Something you touched this morning burns warm gold;
something you have not opened in two winters cools to slate blue. You never ask the
system what you have been working on — you can see it, because the parts of your mind
you have been living in are the bright ones.

That single rule drives the colour of every star, and it is why the sky is worth looking
at before you have typed anything.

---

## Four ways to stand in the same universe

There is one set of nodes. Each view is a different layout for them, and switching views
never reloads a page — the stars glide from one arrangement to the next while the camera
flies. Navigation is cinematography.

### Cosmos — where your attention lives

Projects are worlds on a slow two-armed spiral. The ones holding your attention ride
close to the centre; dormant ones drift out to the rim. Hovering a world lights the
threads between its memories.

![Hovering a world lights the threads running between its memories](docs/screenshots/02-cosmos-world-hover.png)

### Graph — the shape of what you know

A grouped force simulation. Communities separate first, so you can see that eight
distinct bodies of knowledge exist, then the bridges between them — the handful of ideas
that turned out to be the same idea in two different projects.

![The knowledge graph — eight separated communities with sparse bridges between them](docs/screenshots/03-graph.png)

### Timeline — what a stretch of time was made of

Not a list of dates. Four bands say what you were *doing*: what you thought, who you
talked to, what you built, what you took in. Scroll from years down to days; the scale
re-ticks itself as you go, and a gold line marks now.

![The timeline — memories sorted into Thought, Talk, Work and Taken in bands across ten months](docs/screenshots/04-timeline.png)

### Spaces — stepping inside a project

A world you can enter. Its memories lift into an orbital shell around the planet and
everything outside recedes to shadow. That fall-away is what makes it a room rather than
a closer look at the same sky.

![Inside the Helios Core world — its memories orbiting the planet, other worlds receded](docs/screenshots/05-space.png)

---

## Recall — the part that matters

There is no search bar. Press `Ctrl K` and ask a real question.

![The ask overlay, with example questions](docs/screenshots/07-ask.png)

The answer is not a list. The sky dims, the memories that answer you glide forward into
a constellation with the strongest match at its heart, and gold threads draw out to the
rest. The written answer sits to one side, with its sources named — every claim points at
the memory it came from.

![Recall — the sky dimmed, matching memories drawn into a constellation, the answer beside it](docs/screenshots/08-recall.png)

Press `Esc` and the universe returns to where it was.

Selecting any star opens its dossier: what it is, where it came from, when you last
touched it, who else is in it, and what it is connected to.

![A memory dossier, showing source, temperature, tags and its constellation](docs/screenshots/06-dossier.png)

---

## Your memory is a folder of markdown

This is the part that decides whether you can trust it.

Helios Memory stores everything as plain markdown notes with YAML frontmatter in an
**Obsidian vault you own** — by default `~/Documents/Helios Vault/Helios/`.

```
Helios/
  Conversations/2026-08-04.md    one note per day, like a journal
  Projects/ANPR Edge.md          projects become worlds
  People/Rahul Verma.md          people become nodes
  Facts/Plate OCR beats Tesseract.md
```

That choice does real work:

- **You can read and edit what Helios remembers**, in Obsidian or any text editor,
  without Helios running. Change a note and the sky agrees with you on the next read.
  Delete one and it forgets.
- **`[[wikilinks]]` are the knowledge graph.** There is no second copy of the link
  structure to drift out of sync with what you can see.
- **If you stop using Helios, your memory is still a folder of markdown.** Nothing is
  trapped in a proprietary store.

![The vault panel — connected folder, note counts, and whether the vault is the memory or a backup](docs/screenshots/10-vault.png)

### One vault, both halves of Helios

The format is byte-compatible with `core/helios/memory/vault.py` in the Helios daemon —
same frontmatter keys, same folders, same filenames. A memory written by the agent mesh
shows up here as a star, and one you drop in here is available to the agents on their
next scan. Two extra keys (`helios-kind`, `helios-space`) are additive; the Python side
round-trips unknown keys untouched.

### Two directions, your choice

| Mode | What it means |
|---|---|
| **Vault is the memory** | The sky is drawn from your notes. Writes go straight to disk. |
| **Vault is a backup** | The current sky stays as it is; the vault receives a copy on demand. |

Notes marked `privacy: private` in their frontmatter are never sent to a cloud model.

---

## Import

Drag anything onto the sky.

![The inbox — what arrived recently, and the invitation to drop more](docs/screenshots/09-inbox.png)

Text-shaped files (markdown, code, logs, CSV, JSON) are read in full, their frontmatter
and headings understood. Binary files are recorded honestly as a reference with their
real metadata — the extraction that reads *inside* a PDF runs on the Helios daemon, and
claiming otherwise here would be a lie on disk.

Each stage is reported only once it has actually happened. Nothing to file, nothing to
name.

---

## Running it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

With no vault connected you get the **demo sky** — a sample corpus of ~600 memories
across eight projects, clearly labelled as such. Press `6` to open the vault panel and
point it at a real folder; Helios detects the Obsidian vaults you already have.

Capture the screenshots in this README:

```bash
node scripts/shoot.mjs
```

### Keys

| Key | |
|---|---|
| `1` – `6` | Cosmos · Graph · Timeline · Spaces · Inbox · Vault |
| `Ctrl K` | Ask |
| `Esc` | Close, deselect, or return to the cosmos |
| drag · scroll | Orbit · approach |

---

## How it is built

**Frontend** — Next.js 15, React 19, TypeScript (strict, `noUncheckedIndexedAccess`),
Tailwind v4, React Three Fiber, Three.js, postprocessing, Zustand.

**Storage** — Node route handlers reading and writing markdown on the local filesystem.
No database yet, and none needed: the vault is the store.

A few decisions worth knowing about:

- **One field, many layouts.** Every node's position lives in shared typed arrays.
  Views are alternate target arrays; a per-frame critically-damped spring moves nodes
  between them. Nothing remounts, so a view change is a camera move and a drift, not a
  page load.
- **Stars are one draw call.** All ~600 memories are a single instanced point cloud with
  a temperature shader. Picking is screen-space projection rather than raycasting, so
  hover stays cheap at any density.
- **Labels are placed, not attached.** World names project into a DOM layer that sorts
  by camera distance and drops any label that would collide with one already placed.
  Crowding resolves itself as you move.
- **The graph is solved once, at load.** A grouped force simulation with sampled
  repulsion scaled to approximate the full n-body sum, seeded from well-spaced community
  anchors so clusters never merge into a blob.
- **The demo sky is deterministic.** A seeded PRNG and a fixed "now", so it looks
  identical on every reload. A real vault runs on the real clock.

```
src/
  lib/          domain types, corpus, node field, recall, stores
  features/
    universe/   R3F scene — stars, planets, links, nebula, camera rig
    shell/      HUD chrome — rail, top bar, graticule, labels
    ask/        recall overlay and choreography
    inspector/  the memory dossier
    timeline/   time scale and band keys
    space/      project world panel
    import/     drop veil and ingestion
    vault/      vault panel
  server/vault/ markdown format, vault reader/writer, note ⇄ sky mapper
  app/api/      vault route handlers
```

---

## Where this is going

This is the memory engine, not the finished product. Next:

- Local embeddings and hybrid retrieval, replacing the keyword recall in `src/lib/recall.ts`
- Real extraction for PDFs, images and audio, on the daemon side
- Live vault watching, so an edit in Obsidian moves the star while you watch
- The daemon writing here directly, so what Helios learns during the day is in the sky by evening

---

## Licence

Apache 2.0.
