# Editing the rules

> **The rulebook has replaced these leaves.** The current rules, Whispers and favour table are one
> twelve-page booklet, built in `rulebook/`. The three leaves below still build and still agree
> with the game, but cover four players only.

The three printed leaves are generated from three files you can edit:

| File | Becomes |
| --- | --- |
| `rules.md` | `fools-court-rules.pdf` — sections 1–8, the game itself |
| `whispers.md` | `fools-court-whispers.pdf` — sections 9 and 10, the Whisper rule and all 22 words |
| `scoring.md` | `fools-court-scoring.pdf` — favour for every pledge against every result |

Edit the text, send them back, and the sheets are regenerated and re-checked.

```bash
cd print
node rulesheet.js        # sources -> out/rulesheet.html, whispersheet.html, scoresheet.html
node fit.js              # does every side fit, and how full is it
node check-numbering.js  # do the sheets and the app agree, section for section
node mksheets.js         # -> out/*.pdf and a PNG proof of every side in out/proof/
```

`fit.js` and `mksheets.js` both render in headless Chrome, found by `chrome.js`.
Set `CHROME` if yours is somewhere unusual. Nothing else is installed.

Nothing is copied into `printing files/` by the build. That directory is an
edition that went to a printer, and which edition is current is a decision
rather than a build step.

---

## The shape of a file

Front matter between `---` lines sets the masthead and the runners. A line of
exactly `--- side ---` starts the second side. There are two sides to a leaf.

```
---
title: The Fool's Court
subtitle: A trick-taking game of promises, for four players
side1-runner: Sections 1–3 · pledging, play and scoring overleaf
---

# 1. Overview

Prose goes here.

--- side ---

# 4. Making a pledge
```

A leaf whose numbered sections are not headings — the Whispers run as one
continuous rule and two numbered sections at once — declares them in the front
matter instead, as `section:` / `section-title:`, then `section2:`, `section3:`.
Those are what the contents list and `check-numbering.js` read.

## Marking up text

| Write | Get |
| --- | --- |
| `# 2. The deck` | A numbered section heading. The number drives the contents list. |
| `## Taking one` | An unnumbered subheading |
| A blank-line-separated block | A paragraph |
| `> text` | A small italic aside |
| `1.` … | A numbered list |
| `- ` … | A bulleted list |
| `**text**` | **bold** |
| `_text_` | *italic* |
| ` -- ` | An em dash |
| `don't` | A curly apostrophe |

Raw HTML and entities pass through untouched, so anything the markup does not
cover can be written directly. Lines wrap freely: a paragraph or a list item
runs until a blank line.

## Numbers

**Do not type a number that the game knows.** Write the token and it is filled
in from `js/rules.js`, `js/cards.js` or `whispers-data.js` at build time. A
figure typed into prose goes stale silently; this is how the Fool's errand
value stayed wrong on the cards for an entire edition.

Tokens ending `Word` spell the number out, for use inside a sentence —
"four Assassins pledge twelve" rather than "4 Assassins pledge 12". Every
number token has one, so the table below is half as long as it looks.

To print the table as it stands rather than trust this copy of it:

```bash
node -e "const t=require('./content').tokenTable();for(const k of Object.keys(t).sort())console.log(k,t[k])"
```

| Token | Currently |
| --- | --- |
| `{{allAssassins}}` | 12 |
| `{{bidCards}}` | 4 |
| `{{boons}}` | 15 |
| `{{burdens}}` | 7 |
| `{{deckSize}}` | 60 |
| `{{flatBonus}}` | 1 |
| `{{foolsErrandPay}}` | 8 |
| `{{foolsErrandSize}}` | 4 |
| `{{handSize}}` | 15 |
| `{{keepableMax}}` | 11 |
| `{{minus}}` | − |
| `{{perKind}}` | 15 |
| `{{players}}` | 4 |
| `{{pledgeAssassin}}` | 3 |
| `{{pledgeFool}}` | −1 |
| `{{pledgeLover}}` | 2 |
| `{{pledgeMerchant}}` | 1 |
| `{{season}}` | 8 |
| `{{tricks}}` | 11 |
| `{{whispers}}` | 22 |

`whispers.md` has two of its own, for its runners: `{{sideAWords}}` and
`{{sideBWords}}`, the number of words printed on each of its sides. They are
counted from where the groups actually fall, so moving a group moves them.

An unknown token stops the build and names itself.

## Generated blocks

A line beginning `:::` inserts a block built from the game.

| Write | |
| --- | --- |
| `::: contents` | The sections the three files carry, and which leaf each is on |
| `::: in-this-box` | What the box holds, counted from the deck and the Whisper list |
| `::: errand-values` | What each kind promises on an errand |
| `::: composition` | Each kind's rank ladder, its crowding, and the politics of it |
| `::: favour-table` | The favour rules |
| `::: examples` | Worked examples, each one scored by `js/rules.js` |
| `::: sway-table` | Pledges kept last night → who holds sway tonight |
| `::: score-grid` | Favour for every pledge against every number of audiences won |
| `::: unkeepable` | The pledges that can be sent but never kept |
| `::: whispers <group>` | One group of Whisper words |
| `::: whispers-rest` | Every group not already printed |

The contents list is assembled from the headings the files actually carry,
so renaming, renumbering or moving a section updates it without anyone
remembering to.

`::: score-grid` runs 0 to `{{tricks}}` on both axes, which is every pledge
that can be kept against every result that can be reached. The 0/0 cell is
split, because what it pays depends on what was sent rather than on anything
the axes can show: a whole errand of Fools is a Fool's errand, and anything
else adding up to nothing is a hollow promise. Pledges above `{{tricks}}` have
no row — they are legal and lost before a card is played, and
`::: unkeepable` is where they are named.

### The Whisper groups

`::: whispers-rest` prints every group not already printed. If the two files
between them never print a group, **the build fails and names the missing
words** rather than quietly dropping them.

| Write | Words |
| --- | --- |
| `::: whispers Conditions on your errands` | 5 |
| `::: whispers How your result is scored` | 2 |
| `::: whispers How you compare to the table` | 5 |
| `::: whispers How you win audiences` | 3 |
| `::: whispers Burdens` | 7 |
| `::: whispers-rest` | whatever is left |

## Boxes

A fenced block, closed by a lone `:::`:

```
::: box If you are in doubt
- **Two of a kind on the same rank?** The one played later takes
  the audience (5).
- **Everyone kept their pledge?** Nobody holds sway the next night (7).
:::
```

---

## Fitting

Each side is a fixed-height box of columns — three on the rules and Whispers
leaves, one and then two on the scoring leaf. Text that does not fit is **not
shrunk to make it fit** — it spills and is clipped. `fit.js` is what catches
that, and it reports how full each side is as well as whether it fits:

```
scoresheet.html
  ok    side 1: columns 403 of 417px  (97% full)
  ok    side 2: columns 373 / 408 of 444px  (88% full)
```

The leaves overflow differently and it checks both: the rules leaf fills its
columns in order and spills sideways into a clipped further column, while the
Whispers and the scoring leaf's second side balance their columns and spill
off the bottom. It also fails a side where anything runs under the runner
along the foot, and a kind whose rank ladder has wrapped to two lines.

**Rules side 1 is nearly full.** Anything much added there needs something
else cut, or a section moved past `--- side ---`.

Each leaf is set from one or two constants in `rulesheet.js`. The failure
points below were found by stepping each constant up by 0.02 until `fit.js`
failed, so they are measured rather than remembered — and they move whenever
the sources do. Re-measure before trusting one.

| Leaf | Constant | Now | Fails at |
| --- | --- | --- | --- |
| Rules | `RSCALE` | 1.10 | 1.14 |
| Whispers | `WSCALE` | 1.36 | 1.42 |
| Scoring, side 1 | `S1SCALE` | 1.22 | — the grid is fixed px; only the note under it scales |
| Scoring, side 2 | `S2SCALE` | 1.32 | 1.44 |

Adding words to a leaf means lowering its scale. If an edit overflows, the
report says which side and by how much.

The Whispers leaf's second side runs about 83% full and `fit.js` calls it
sparse. That is slack in the type rather than in the words: the leaf would
take a larger `WSCALE`, which is the knob to reach for before adding text to
fill it.
