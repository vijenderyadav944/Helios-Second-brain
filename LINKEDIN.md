# LinkedIn — Helios Memory post

The second post in the pair. Publish this **3–5 days after** the HELIOS launch post so
they compound instead of competing.

The four images in the recommended deck are safe to publish as-is: they show the demo
corpus, not your real notes, and contain no local paths or personal data.

**One exception.** `10-vault.png` shows your actual vault path
(`C:\Users\vijen\Desktop\helios Obsidian\Helios`), because the app correctly detected
the Obsidian vault you already use. It is not in the deck below, but if you reach for it
in a reply, crop or blur that field first. A home directory name is low-stakes but it is
still your machine's layout.

---

## Images, in order

| # | File | Why it's in the deck |
|---|---|---|
| 1 | `docs/screenshots/08-recall.png` | The hook — ask a question, the sky answers. Lead with the payoff. |
| 2 | `docs/screenshots/01-cosmos.png` | The resting state. Establishes what you're looking at. |
| 3 | `docs/screenshots/03-graph.png` | Proves there's real structure, not just pretty dots. |
| 4 | `docs/screenshots/04-timeline.png` | The idea people will remember: time as bands of activity. |

Hold `05-space.png` and `06-dossier.png` back — they are your best replies when the
comments ask "how does it organise things?" and "what does one memory actually look
like?". Use `10-vault.png` only with the path cropped out.

**Alt text:**

1. "A dark 3D interface. Most of the starfield is dimmed; seven bright points are drawn
   into a constellation with gold threads radiating from the centre one. A panel on the
   left gives a written answer about a Salesforce validation rule with three cited
   sources."
2. "A dark starfield. Clusters of glowing points spiral around labelled project worlds —
   Helios Core, ANPR Edge, Salesforce, Home Lab — with faint threads between them."
3. "A knowledge graph in 3D: eight clearly separated clusters of points, each around a
   labelled planet, with a few long lines bridging between clusters."
4. "A timeline view. Points are spread horizontally across ten months and sorted into
   four horizontal bands labelled Thought, Talk, Work and Taken in."

---

## Caption

> Search is the wrong interface for your own memory.
>
> When you try to remember something, you don't get a ranked list of ten results. One
> thing surfaces, and the things around it come with it.
>
> So I built the memory layer of HELIOS to work that way. There is no search bar. You
> ask a question, and the sky rearranges itself: everything irrelevant dims, the
> memories that answer you glide forward into a constellation with the strongest match
> at its heart, and the written answer sits beside it with every source named.
>
> The idea the whole thing hangs on: **recency is light.**
>
> Every memory has a temperature. Something you touched this morning burns warm gold.
> Something you haven't opened in two winters cools to slate blue. You never have to ask
> what you've been working on — you can see it, because the parts of your mind you've
> been living in are the bright ones.
>
> Four views, one universe. Nothing ever reloads — the same stars glide between layouts
> while the camera flies, so navigating feels like moving through a place rather than
> clicking between pages.
>
> → **Cosmos** — projects as worlds, the active ones near the centre
> → **Graph** — communities separate first, so you can see the handful of ideas that
> turned out to be the same idea in two different projects
> → **Timeline** — not a list of dates. Four bands: what you thought, who you talked to,
> what you built, what you took in
> → **Spaces** — step inside a project and everything else recedes to shadow
>
> And underneath all of it, it's just markdown. Every star is a note in an Obsidian
> vault on my own disk. Edit one in Obsidian and the sky agrees on the next read. Delete
> it and it forgets. If I stop using this tomorrow, my memory is still a folder of files
> I can open anywhere.
>
> That constraint made it better, not worse. Wikilinks *are* the knowledge graph — there
> is no second copy to drift out of sync with what I can see.
>
> Next.js, React Three Fiber, TypeScript. All ~600 memories are a single instanced point
> cloud, so it holds 60fps while every node springs between layouts.
>
> Part one — the agent runtime this is the memory for — is in my last post.
>
> #AI #KnowledgeManagement #WebGL #ThreeJS #TypeScript #LocalFirst #PKM #DataViz

---

### Notes on the caption

- **"Search is the wrong interface for your own memory"** is the whole post. It survives
  LinkedIn's ~210-character truncation and it is an opinion people will argue with,
  which is what you want.
- **Say the screenshots use sample data if anyone asks.** The corpus is a realistic
  fabrication so the demo reads well — do not let anyone believe those are your real
  notes. Being straight about it costs nothing and protects you.
- If the "recency is light" section is the only thing anyone remembers, the post worked.
  Do not cut it for length.
- Post the repo link in the first comment, not the body.

### Replies worth preparing

**"Isn't this just Obsidian's graph view?"**
> Obsidian's graph shows you that links exist. This one is a layout engine over the same
> vault — the same nodes rearrange into a timeline, a project room, or an answer to a
> question. And the colour carries information Obsidian's doesn't: how recently you
> touched each note.

**"Why 3D? Isn't that a gimmick?"**
> Fair challenge, and mostly yes for dashboards. It earns its place here for one reason:
> I need to show ~600 things at once with three independent variables — cluster, recency
> and importance — and still let you move between arrangements without losing your
> place. Depth and motion do that. If it were 50 notes I'd have used a list.

**"How does it handle PDFs/images?"**
> Honestly, right now: it records them as a reference with real metadata rather than
> pretending to have read them. Extraction runs on the daemon side and isn't wired
> through yet. I'd rather ship a note that says "I haven't read this yet" than one that
> silently lies about what's in it.
