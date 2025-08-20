# Physics Puzzle Game

This repository contains a small physics-based puzzle game inspired by classics
like *Mouse Trap* and *The Incredible Machine*. The player must place parts to
guide a ball to the goal. Each level introduces new components and limited
inventory, encouraging experimentation and progressive skill improvement.

## Running the Game

The game uses [pygame](https://www.pygame.org/). Install dependencies and run
`game/main.py`:

```bash
pip install -r requirements.txt
python -m game.main
```

## Gameplay

* **Build Mode:** select parts with number keys and click to place them. Press
  `SPACE` to start the simulation.
* **Run Mode:** physics are simulated. Reset the level with `R` if you get
  stuck. Reach the goal to advance to the next level.

Levels and components are defined in `game/levels.py` and `game/components.py`,
which can be extended for more replayability.
