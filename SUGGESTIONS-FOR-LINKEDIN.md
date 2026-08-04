# LinkedIn — building the profile from zero

Your profile is nearly empty. That is genuinely an advantage: you get to decide what it
says before anyone forms an impression, and you have two real shipped projects to say it
with. Most people start with neither.

This file is the whole plan — profile first, then posts.

---

## ⚠️ First, a correctness warning

I built a **demo corpus** for Helios Memory so the screenshots would look like a real
person's brain. It contains invented specifics: colleague names (Rahul Verma, Priya
Sharma, Sneha Iyer, Dr. Rao), metrics (mAP50 0.978, 96.1% sequence accuracy, 41 fps on
Orin Nano), and dates.

**None of that is yours. Do not put any of it on your profile or in a post.**

Anywhere below you see `[…]`, that is a number or fact only you can supply. Everything
*outside* those brackets comes from your actual repos and is safe to claim.

---

## 1. The parts that matter most

LinkedIn's search and its readers weight these in a specific order. Do them in this
order too.

### Headline — 220 characters, the single highest-leverage field

It appears next to your name everywhere: search results, comments, invitations. "Aspiring
developer" or "Student at X" wastes it.

**Recommended:**

```
I build local-first AI systems that actually do things · Creator of HELIOS, an
open-source AI operating system · Python · TypeScript · WebGL
```

**If you are job-hunting, be explicit — recruiters filter on it:**

```
AI / Backend Engineer · Building HELIOS, an open-source local-first AI agent runtime
(Python, FastAPI, TypeScript, WebGL) · Open to opportunities
```

**If you want to lean into the computer-vision side:**

```
Computer Vision & AI Systems · Edge ALPR · Creator of HELIOS, an open-source AI
operating system · Python · TypeScript
```

Pick one. Do not try to fit all three.

### About — write it like you talk, not like a résumé

LinkedIn shows only the first ~3 lines before "…see more", so the hook is the first
sentence. Draft:

```
I build software that does things, not software that talks about doing things.

For the last [X months] I've been building HELIOS — an open-source, local-first AI
operating system. Not a chatbot: a runtime where fourteen agents plan work and execute
it on my machine. It reads and writes files, runs commands, reads what's on screen
through the accessibility tree and clicks it, checks security posture, and remembers
everything in an Obsidian vault I can open in any text editor.

The parts I care most about are the unglamorous ones. Every action passes through one
permission engine with levels 0–4 and a hash-chained audit log. Delete moves to a trash
folder with an undo entry — nothing removes bytes permanently. Memory lives as plain
markdown, so if I stopped using Helios tomorrow, everything it learned is still readable.
Privacy tiers are enforced in the model router itself, not in the documentation.

Before that I worked on [edge ALPR / number-plate recognition — say what you actually
shipped and where] and on Salesforce [say what: flows, Apex, validation rules — and for
whom].

I'm most useful where systems work meets AI: agent runtimes, local inference, retrieval,
and interfaces that show you what a system is actually doing.

Currently: [open to opportunities in ___ / building ___ / studying ___].

Everything I build is open source — github.com/[your-handle]
```

**Rules for editing it:**
- Replace every bracket or delete the sentence. A bracket left in public is worse than
  a missing sentence.
- Keep the first line. It is the only one many people read.
- Do not write "passionate", "enthusiastic", or "tech enthusiast". Show the work instead.
- First person. "I build", not "Vijender builds".

### Featured — the section almost nobody uses, and it sits right under About

Pin three things:
1. Your HELIOS launch post (after it goes up)
2. The HELIOS GitHub repo — set the thumbnail to `hud-01-corona.png`
3. Your Helios Memory post

This turns your profile from a claim into a demo.

### Banner image

The default grey wastes 1584×396 pixels of the most-viewed real estate on the page. Crop
a wide strip from `docs/screenshots/hud-01-corona.png` — the sun against black is
striking at that aspect ratio and it makes your profile instantly recognisable.

### Profile photo

Face, shoulders up, plain background, looking at the camera. A phone in daylight next to
a window beats anything else. Profiles with a photo get dramatically more responses, and
"no photo" reads as abandoned.

---

## 2. The rest of the profile

### Skills — pick 25, order matters

The top 3 show on your profile; the rest are what recruiter search matches on. From your
actual work:

**Top 3 (choose deliberately):** Python · TypeScript · Artificial Intelligence

**Then:** FastAPI · React · Three.js · WebGL · Next.js · Computer Vision · PyTorch ·
Machine Learning · REST APIs · SQLite · Async Programming · System Design · Software
Architecture · Git · Linux · Windows · Salesforce · Apex · Prompt Engineering · Large
Language Models · Retrieval-Augmented Generation · Open Source

Ask 2–3 people who know your work to endorse the top three. Endorsements on the top
three are weighted in search.

### Experience

If you have roles, list them with outcomes, not duties. "Built X, which did Y" beats
"Responsible for X".

If you do not have formal roles yet, add HELIOS as a project-based entry — this is
normal and honest:

```
Independent Project · Creator, HELIOS
[Month Year] – Present

Open-source local-first AI operating system. Python/FastAPI core with an async event
bus; React + WebGL interface.

• 14 agents with 40 registered skills — file operations, command execution, screen
  reading via UI Automation, security posture checks, git status, reminders, automations
• Permission engine with levels 0–4, hash-chained append-only audit log, and a
  recoverable-delete undo journal
• Model router across 42 providers, local and cloud, with privacy tiers enforced at the
  router so private context cannot reach a third-party model
• Offline voice: wake word, faster-whisper STT on CUDA, local TTS, global hotkey
• Memory stored as markdown in an Obsidian vault, with wikilinks as the knowledge graph
```

Every one of those bullets is checkable in your README. That is why they work.

### Open to work

Turn on the **recruiters-only** setting (not the green banner) unless you want it public.
Set the titles you actually want, not everything you could do.

### URL

Change `linkedin.com/in/vijender-yadav-8a4b21c9` to `linkedin.com/in/vijenderyadav` or
similar. Takes ten seconds, looks considered.

---

## 3. Posting plan

Two rules that matter more than anything else here:

1. **Publish on a schedule you can survive.** One good post a week beats four in a week
   and then silence for two months.
2. **The first two hours decide reach.** Reply to every comment in that window. A post
   you abandon after publishing is a post LinkedIn stops showing.

### The first eight weeks

| Week | Post | Where the content is |
|---|---|---|
| 1 | **HELIOS launch** | `Helios/LINKEDIN.md` — ready to publish |
| 2 | **Helios Memory** | `Helios Second brain/LINKEDIN.md` — ready to publish |
| 3 | **"I let an AI read my screen. Here's the safety model I had to build first."** | Permission levels 0–4, why clicking is irreversible and always confirms, why automations are capped at level 2 because a rule that fires while you're asleep can't ask you first. This is your strongest technical-opinion post. |
| 4 | **"Your AI's memory should be a folder of markdown"** | Why you chose an Obsidian vault over a vector database: you can read it, edit it, delete it, and leave. Wikilinks are the graph. Argue with the industry default — that's what makes it a post. |
| 5 | **A debugging war story** | The `cublas64_12.dll is not found` one is perfect: CUDA initialises lazily, so the model loads fine and then explodes on the first matrix multiply. You fixed it by proving the GPU on 200ms of silence at startup and falling back to CPU. Specific, useful, and everyone doing local inference on Windows has hit it. |
| 6 | **Edge ALPR** | Your CV work — what was actually hard. Talk about camera angle, night IR, plate skew, the latency budget at a gate. **Use only your own real numbers.** |
| 7 | **"42 providers, one interface"** | What you learned building a model router: most providers speak the OpenAI wire format so they're catalog entries, not code; four genuinely differ and need real adapters. Practical, and useful to anyone building on LLMs. |
| 8 | **What you'd do differently** | Reflection post. These do unusually well and they're honest. Pick two real regrets from the build. |

### What actually works on LinkedIn (mechanics, not vibes)

- **Line breaks are everything.** Blank line between every 1–2 sentences. Walls of text
  get scrolled past regardless of quality.
- **First 210 characters are the whole ad.** Everything after "…see more" only reaches
  people you already convinced.
- **Native images and video** outperform links. Always.
- **Links in the first comment**, never the post body.
- **3–8 hashtags**, at the end, no more.
- **Post Tue–Thu, 9–11am IST.** Avoid Friday evening and weekends.
- **Comment on other people's posts** for ten minutes a day. Thoughtful replies on
  bigger accounts in your space will bring more profile views in month one than your own
  posts will.
- **Never edit a post in the first hour** — historically it has hurt distribution. Get
  it right before you hit publish.

### Topics to own

You want to be known for a small number of things, not to be a generalist voice. Yours:

1. **Local-first AI** — running real capability on your own machine
2. **Agent safety and permissions** — the unglamorous part almost nobody posts about,
   which is exactly why it's yours to take
3. **Interfaces that show you what a system is doing** — the HUD, the memory universe
4. **Edge computer vision** — the ALPR work

Four is the right number. Post about the same four things from different angles for six
months and people will start associating them with you.

---

## 4. What not to do

- Don't post "Excited to announce…" with no substance. Show the thing.
- Don't use AI-obvious phrasing: "delve", "in today's fast-paced world", "game-changer",
  "🚀 thrilled". Your actual writing in the HELIOS README is better than any of it — that
  README is genuinely well written, so write posts in the same voice.
- Don't claim numbers you haven't measured. One inflated metric that gets questioned in
  public costs more than every post gains.
- Don't connect-and-pitch. Send connection requests with a one-line note about why.
- Don't post the same content to LinkedIn and X verbatim on the same day.

---

## 5. This week, in order

1. Photo + banner (crop the corona screenshot) — **20 minutes**
2. Headline + About — **45 minutes**, and it's the highest-value hour on this list
3. Skills, custom URL, open-to-work settings — **15 minutes**
4. Decide on the security-alerts screenshot (see `Helios/LINKEDIN.md`) — **10 minutes**
5. Publish the HELIOS post Tue–Thu morning; stay available for two hours after
6. Add it to Featured the same day
7. Ten minutes a day commenting in your space

Do 1–3 before you post. A strong post that sends people to an empty profile wastes the
post — and you only get one launch.
