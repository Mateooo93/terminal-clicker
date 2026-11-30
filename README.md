# Terminal Clicker

A popsicle-tycoon clicker that runs entirely in the terminal. Craft popsicles by
hand, set your price, ride the demand curve, and watch the money tick up.

[![CI](https://github.com/Mateooo93/terminal-clicker/actions/workflows/ci.yml/badge.svg)](https://github.com/Mateooo93/terminal-clicker/actions/workflows/ci.yml)

## Play in your browser

**<https://mateooo93.github.io/terminal-clicker/>**

The GitHub Pages build runs your actual `terminal_clicker.py` on Python 3.14
via [Pyodide](https://pyodide.org/) inside an [xterm.js](https://xtermjs.org/)
terminal. Type:

```sh
python terminal_clicker.py
```

`msvcrt`, `cls`, `input`, and `save.json` are shimmed to the browser keyboard,
ANSI screen clears, and `localStorage`. The Python source is the same file
committed at the repo root; the Pages workflow copies it into the site. The
first load downloads the Python runtime (~13 MB). `help` lists the shell
commands (`python terminal_clicker.py`, `reset`, `help`). A small service worker
enables cross-origin isolation, which the Python worker needs to read the
terminal keyboard.

```
press SPACE to make a popsicle
Money: 185.04 $ Popsicles: 8
Popsicle price: 2.2 $
Demand:  43.92 %
Wood: 210 Sugar: 120
Popsicle machines: 8 ( 8 /s)
```

## Requirements

- Python 3
- Windows (the game uses `msvcrt` for non-blocking key input and `cls` to redraw)

No third-party packages.

## Run

```sh
python terminal_clicker.py
```

Answer `y` at the prompt. Progress is stored in `save.json` in the current
directory; delete that file to start over.

## Controls

| Key       | Action                                                    |
| --------- | --------------------------------------------------------- |
| `Space`   | Craft a popsicle (costs 1 wood + 2 sugar)                 |
| `1`       | Buy 25 wood (price drifts)                                |
| `2`       | Buy 25 sugar (price drifts)                               |
| `3`       | Lower popsicle price by $0.20 — demand rises              |
| `4`       | Raise popsicle price by $0.20 — demand falls              |
| `5`       | Buy a popsicle machine (+1 auto-craft/s, 1.2× price each)  |
| `Q`/`Esc` | Save and quit                                             |

## Mechanics

- You start with $0, 10 wood and 20 sugar; each popsicle takes 1 wood and 2 sugar.
- Once per second the shop auto-crafts a popsicle when resources allow, plus one
  per machine, then customers buy up to `demand × 1–3` popsicles at your price.
- Every $0.20 change in price shifts demand by 10% per step from its starting
  value. Demand is clamped between 1% and 100%.
- Wood and sugar prices change on roughly one third of ticks, drifting within
  ±$5 and ±$4 of their base prices.
- The game autosaves every 10 seconds and on quit.
