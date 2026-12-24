# SlapBOOBOO

An angry man, a gossipy town, and secrets that pop out of heads. Dodgers, umbrellas, bodyguards, a mayor and an endless Rush Hour.

**[Play it in your browser](https://games.adim.cc/slapbooboo/)** · [About the game](https://games.adim.cc/slapbooboo/about/)

![SlapBOOBOO](share.jpg)

BOOBOO is a very angry man, and Gossipton is a very gossipy town. Every time he slaps someone, a silly secret pops out of their head and lands in his Secret File. SlapBOOBOO is a timing and aiming arcade game: you have a limited number of slaps, people keep walking, and the arm takes a moment to land, so you have to aim ahead.

The campaign runs through 12 levels in 4 parts of town: Main Street, the Park, the Mall and City Hall, where Mayor Pompadour waits as the final boss. Joggers, dodgers, umbrella holders, helmet wearers, skaters, magicians and bodyguards each need a different trick, and slapping a grandma costs you. Fill the rage meter to unleash a slow-motion Slap Storm. After the ending, Rush Hour is an endless mode against the clock, and new glove colours unlock as your Secret File grows.

## Features

- 12 levels in 4 parts of town, plus a boss
- A dozen kinds of people, each with their own trick
- Rage meter and slow-motion Slap Storm
- Secret File collection and glove colour unlocks
- Endless Rush Hour mode after the story
- Free, no account, progress saved in your browser

## Controls

| Input | What it does |
| --- | --- |
| Click or tap | Slap (aim ahead, the arm takes a moment) |
| Space, right-click or STORM button | Slap Storm when the rage meter is full |
| P or Esc | Pause |
| R | Retry |
| F | Fullscreen |

## Run it on your computer

There is nothing to install or build: it is plain HTML and JavaScript. Browsers block some files when a page is
opened by double-click, so start a small web server in this folder:

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## What is where

- `js/data.js`: levels, people, story, secrets and glove unlocks
- `js/game.js`: everything else: drawing, rules, sound, screens
- `js/landscape.js`: the "play sideways" button for phones

## Licence and credit

© 2026 Adim ([adim.cc](https://adim.cc)). Licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): you may share,
change and build on it for non-commercial purposes, as long as you give credit, link to the licence, say if you made
changes, and share your version under the same licence.

You can copy this credit line:

> "SlapBOOBOO" by Adim (https://games.adim.cc/slapbooboo/), licensed under CC BY-NC-SA 4.0

Made by Adim together with Claude AI.
