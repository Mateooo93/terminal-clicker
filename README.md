# Terminal Clicker

A popsicle-tycoon clicker that runs entirely in the terminal. 
buy resources, make popsicles, and sell them for a profit.
You can also buy machines that make the popsicles for you.

[![CI](https://github.com/Mateooo93/terminal-clicker/actions/workflows/ci.yml/badge.svg)](https://github.com/Mateooo93/terminal-clicker/actions/workflows/ci.yml)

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
- Windows 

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
| `5`       | Buy a popsicle machine (each costs 1.2× the previous one) |
| `Q`/`Esc` | Save and quit                                             |

## Mechanics

- You start with $0, 10 wood and 20 sugar, each popsicle takes 1 wood and 2 sugar.

- Every $0.20 change in price shifts demand by 10% 

- Wood and sugar prices change on roughly one third of ticks, and varie from -5 to +5 for logs and -4 to +4 for sugar

- The game autosaves every 10 seconds and on quit.


Updates to come!