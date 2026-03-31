# Catalog Runner — Game Requirements

## Overview
Catalog Runner is a browser-based side-scrolling platformer. The player jumps across procedurally generated platforms, collecting coins and stars to build a score. The game ends when the player falls into a gap.

---

## Screens

### 1. Start Screen
- Display the game title: "Catalog Runner"
- Show instructions: "Collect coins and stars. Don't fall into the gaps!"
- Show collectible legend: Coin = 1 pt, Star = 5 pts
- Show controls hint: Press ↑ or Space to jump
- Provide a "Start Game" button

### 2. Playing Screen
- Render the game on a 640×220 canvas
- Display a HUD (heads-up display) showing: Coins, Stars, Score, and elapsed Time
- Allow the player to pause with the `P` key; show a "PAUSED" overlay while paused

### 3. Game Over Screen
- Display final stats: coins collected, stars collected, total items, and final score
- Show the scoring formula: Stars = 5 pts, Coins = 1 pt
- Provide a "Play Again" button that resets the game

---

## Player

- The player is fixed horizontally at x=80 (does not move left or right)
- The world scrolls past the player at a constant speed of 3 pixels/frame
- The player is subject to gravity (0.55 px/frame²)
- The player can jump (velocity −11 px/frame) only when standing on a platform
- Controls: `↑` (Arrow Up) or `Space` to jump
- The player dies if they fall below the bottom of the screen

---

## Platforms

- Platforms are generated procedurally as the world scrolls
- Platform width: 110–270 pixels (random)
- Gap between platforms: 55–120 pixels (random)
- Platforms scroll off the left edge and are removed from memory
- New platforms are generated ahead of the player continuously

---

## Collectibles

| Type | Shape   | Color  | Point Value | Spawn Probability |
|------|---------|--------|-------------|-------------------|
| Coin | Circle  | Gold   | 1 pt        | ~72% of spawns    |
| Star | Star    | Yellow | 5 pts       | ~28% of spawns    |

- 70% of platforms spawn a collectible
- Collectibles are positioned 25–75% along the platform, floating above it
- A collectible disappears when the player touches it (collision detection)
- Collected items are added to the player's inventory

---

## Scoring & Inventory

- **Score** = (coins collected × 1) + (stars collected × 5)
- The inventory tracks item name, point value, and quantity
- Collecting the same item type increments its quantity (does not create duplicates)
- Score is displayed live on the HUD during gameplay and summarised on the Game Over screen

---

## Save & Load

- The player's inventory is saved to `localStorage` when the game ends
- On the next visit, the last saved inventory can be retrieved
- If no save exists, or the saved data is corrupted, an empty inventory is used
- Starting a new game clears the previous saved inventory

---

## Pause

- Press `P` to pause or resume the game
- Physics and scrolling freeze while paused
- A "PAUSED — press P to resume" overlay is shown
- Elapsed time does not accumulate while paused

---

## Character Selection

- On the Start Screen, the player must choose a character before starting the game
- 4 character options are generated and displayed as selectable images:
  1. **Astronaut** — a small astronaut in a white spacesuit with a helmet visor
  2. **Robot** — a boxy blue robot with glowing eyes and antennae
  3. **Fox** — an orange cartoon fox with a bushy tail
  4. **Wizard** — a purple-robed wizard with a pointy star-covered hat
- Characters are displayed as a row of clickable avatar tiles on the Start Screen
- The selected character is highlighted with a visible border/glow
- A character must be selected to enable the "Start Game" button
- The chosen character image is used to render the player during gameplay (replacing the default red rectangle)
- The selected character persists for the duration of the session

---

## Power-Up: Mushroom (Double Points)

- Mushrooms spawn on platforms as a rare collectible (approximately 15% chance per platform)
- Mushrooms are visually distinct: a red mushroom with white spots, larger than a coin
- When the player collects a mushroom:
  - A "2×" indicator appears on the HUD
  - All points earned from coins and stars are doubled for 10 seconds
  - A countdown timer shows how many seconds remain on the power-up
- Scoring during power-up: Coin = 2 pts, Star = 10 pts
- Only one mushroom power-up can be active at a time; collecting another resets the 10-second timer
- When the power-up expires, the HUD indicator disappears and normal scoring resumes
- Mushrooms are tracked in the inventory as a separate item type (value: 0, for record-keeping only)

---

## Win / Lose Conditions

- **No win condition** — the game continues indefinitely until the player dies
- **Lose condition** — the player falls below the bottom of the screen (into a gap)

---

## Technical Constraints

- Built with React and Vite
- Game loop uses `requestAnimationFrame` targeting ~60fps
- All inventory functions must be pure (no mutation of original data)
- Item name matching must be case-insensitive
- Storage must handle invalid/corrupted JSON gracefully (return empty array)
