# design/films

The six short films in the homepage's "How it works" section. Each film is live DOM drawn on a
fixed 1440 x 840 screen and is a pure function of its own clock (`render(t)`), so any frame can be
drawn exactly, twice at once if need be. The site's player is
`src/components/home/films/reel.ts`; this folder is only the films.

The engine came from the demo player prototype of 2026-12-01 (`demo-player-v2`, outside this
repository). Four changes were made on the way in:

- The chapters no longer carry act labels ("Act I, before training"). The six films stand as one
  list.
- `RL.screenPt` measures against the screen an element is drawn on rather than a single
  `#screen`, so a film can be drawn on any screen the reel gives it.
- The last film's end card no longer shows the install command. The hero above already carries it.
- Captions have no label over their words (the prototype had "Verdict", "Witness" and so on in
  small capitals). The leader line already says what a caption is about.

`engine/stage.css` is new. It holds what the prototype's page stylesheet gave every film (the
screen, the captions, the keycaps, the pointer) plus the reel's frames. All of it is loaded into
shadow roots, so none of it reaches the site and none of the site's element styles reach the
films. The bench behind the window, the one thing that follows the pointer, is
`src/components/home/films/bench.ts` and draws with the site's tokens.

## Why it lives here and not under src/

The films carry their own fixed dark palette, the way a video would, and their stylesheets are
full of colour and type literals. The site's token linter (gate 15) scans `src/`, `scripts/` and
`film/`. Under `src/` this folder would add about 300 findings that are not site styling. The
section's own markup and CSS (`src/components/home/films/films-section.astro`) do follow the
tokens.

## What on screen is real

The scenario was written for the films: the projects (`arith`, `code`, `invoices`), every task,
reply, count, timestamp and hash, the run grpo-1104, pull request #214 and the agent's messages.
The commands, the panels and the shape of the output are reward-lens 3.2.0's, and time is
compressed: an audit like the first one takes about half a minute. Since 2026-12-02 the page
carries no note saying so, at the owner's call; this file is where it is recorded.
