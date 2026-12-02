# Art assets: the blueprint set and how to replace it

LORO's word pictures, props, scenery, island map and story pages are a **blueprint art kit**: hand-made SVG drawings in one consistent style. They make every word, sentence and story page visual today. Real artwork can replace any of them later, one picture at a time, without touching the screens.

**See them all:** run the app and open **http://localhost:5173/art**. Add `?still` to stop the motion, and `?only=words|props|backgrounds|colour|stories|loro` to show one section. Story pages use the first child profile; add `&revealed` to see the celebration after the word is said.

LORO himself (`frontend/src/assets/loro/*.webp`, 22 poses) is original art and is **not** part of the blueprint set.

## What each word needs

Each word has three pictures, one per practice level. The picture should *explain* the level's text:

| Level | Shows | Example (Dog) |
|---|---|---|
| 1 · Word | The thing on its own, transparent background | a friendly dog |
| 2 · Phrase | The thing doing or being something | the dog running |
| 3 · Sentence | The full sentence as a small scene | the dog eating a bone in a park |

| Word | Level 2 text | Level 3 text | Your art so far |
|---|---|---|---|
| Dog | Dog is running | The dog is eating a bone | — |
| Cat | Cat is sleeping | The cat is drinking milk | 1 · 2 · 3 |
| Rabbit | Rabbit is hopping | The rabbit is eating a carrot | — |
| Bird | Bird is flying | The bird is in the tree | 1 · 2 |
| Fish | Fish is swimming | The fish is in the water | — |
| Lion | Lion is roaring | The lion is very strong | — |
| Frog | Frog is jumping | The frog is on a leaf | — |
| Apple | Red apple | The apple is red and sweet | 1 · 2 · 3 |
| Banana | Yellow banana | The banana is yellow and sweet | 1 · 2 |
| Mango | Yellow mango | The mango is yellow and juicy | — |
| Orange | Orange fruit | The orange is round and sour | — |
| Grapes | Purple grapes | The grapes are purple and small | — |
| Ball | Big ball | The ball is blue | 1 · 2 · 3 |
| Water | Cold water | The water is cold and clean | — |
| House | Big house | The house is blue | — |
| Car | Fast car | The car is red | 1 · 2 |
| Book | New book | The book is on the table | — |

Where you already have art, it is used. Everything else uses the drawing. A level that reuses the previous level's image (for example bird level 3 = `bird1.webp`) counts as missing, so the drawing that shows the sentence is used instead.

**Format:** square, 400 × 400 or larger, WebP or PNG with a transparent background (level 1) or a soft scene (levels 2–3), with one clear subject and nothing scary.

## Replacing a word picture

1. Put the file in `frontend/public/words/`, for example `dog1.webp`.
2. Point the word at it in `backend/src/main/resources/seed/exercises.json`: `"images": ["/words/dog1.webp", "/words/dog2.webp", "/words/dog3.webp"]`.
3. Restart the backend. The seeder only fills **empty** image fields, so for a word that already has an image, update `exercises.level1_image_url` … `level3_image_url` in the database (or reseed a fresh database).

Your picture then replaces the drawing in practice, the word book, the sticker book and story pages. The drawing stays in use for things a flat picture can't do:
- **Colouring pages**, which need fillable regions.
- **Make-a-scene stickers** and the island map, which need a transparent cut-out.

## How the art kit works (for changing drawings)

| File | What it holds |
|---|---|
| `src/art/kit.jsx`, `style.js` | Shared pieces: ink outline, eyes, cheeks, sparkles, Z z z, bubbles |
| `src/art/characters.jsx` | The 17 word drawings (200 × 200 box, standing on y ≈ 180) |
| `src/art/props.jsx` | Things words interact with: bone, bowl, carrot, tree, lily pad, table, basket, bush… |
| `src/art/backgrounds.jsx` | Scenery (320 × 200, no outlines): meadow, beach, jungle, space, rainbow, savanna, sky, sea, room, night, pond |
| `src/art/catalog.js` | Every drawing by key |
| `src/art/registry.js` | What each word shows at each level: background, props, motion, layout |
| `src/art/WordPicture.jsx` | Draws a word for a level: your art, a drawing or a colouring page |
| `src/art/StoryScene.jsx` | A picture-book page laid out from the page's `scene` in `seed/stories.json` |
| `src/art/Island.jsx` | An adventure-map island with its words on it |
| `src/art/art.css` | The motions ("living pictures") |

Conventions:
- A shape that can be coloured in has `data-r="<region>"` and takes its fill from `c(region, defaultColour)`. The same drawing is the picture and the colouring page.
- A moving part has a `p-*` class (`p-leg1`, `p-tail`, `p-wing`, `p-wheel`…) and sets its own pivot. A motion such as `m-run`, `m-hop`, `m-fly`, `m-swim`, `m-roar` or `m-drive` animates those parts. With "reduce motion" switched on in the operating system, everything stays still.

**Story page layout** (`seed/stories.json`, each page's `scene`):

```json
{ "bg": "meadow",
  "loro":  { "pose": "curious", "x": 4, "y": 36, "w": 30 },
  "props": [{ "k": "tree", "x": 70, "y": 0, "w": 34, "front": false }],
  "word":  { "x": 52, "y": 38, "w": 36 },
  "cast":  ["dog", "cat"] }
```

Positions are percentages of a 16:10 stage: `x`/`y` are the top-left corner and `w` the width. `cast` lines up word characters along the bottom.

## Design rule: never hide the picture

The child has to see the thing to say its name, so pictures are never greyed out, shown as silhouettes or hidden behind other things. The surprise and delight belong to the moment they get it right: the picture jumps, confetti flies and LORO cheers.

## Ideas for the real art pass

- A second pose per animal for level 2 (the drawings currently reuse one body with moving parts).
- Lip-sync mouth shapes for LORO (closed, open, "oo") to go with his voice.
- Painted backgrounds at phone resolution for the nest scenes.
- Have a native Tagalog speaker check the scene sentences ("Nasa ibabaw ng bahay ang pusa!").
