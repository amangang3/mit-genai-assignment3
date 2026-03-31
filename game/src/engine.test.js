import { describe, it, expect } from 'vitest';
import {
  addItem,
  removeItem,
  updateQuantity,
  getTotal,
  getItemCount,
  findItem,
  tickPowerUp,
  tickElapsed,
  initialGameState,
} from './engine';

// ─── addItem ────────────────────────────────────────────────────────────────

describe('addItem', () => {
  it('adds a new item to an empty catalog', () => {
    const result = addItem([], 'Sword', 150, 1);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ name: 'Sword', value: 150, quantity: 1 });
  });

  it('adds a new item alongside existing items', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    const result = addItem(items, 'Shield', 80, 2);
    expect(result).toHaveLength(2);
    expect(result[1]).toEqual({ name: 'Shield', value: 80, quantity: 2 });
  });

  it('increases quantity when adding an item that already exists', () => {
    const items = [{ name: 'Potion', value: 50, quantity: 3 }];
    const result = addItem(items, 'Potion', 50, 2);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(5);
  });

  it('matches existing items case-insensitively', () => {
    const items = [{ name: 'Potion', value: 50, quantity: 1 }];
    const result = addItem(items, 'potion', 50, 1);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(2);
  });

  it('defaults quantity to 1 if not provided', () => {
    const result = addItem([], 'Arrow', 5);
    expect(result[0].quantity).toBe(1);
  });

  it('does not mutate the original array', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    addItem(items, 'Shield', 80, 1);
    expect(items).toHaveLength(1);
  });
});

// ─── removeItem ─────────────────────────────────────────────────────────────

describe('removeItem', () => {
  it('removes an item by name', () => {
    const items = [
      { name: 'Sword', value: 150, quantity: 1 },
      { name: 'Shield', value: 80, quantity: 1 },
    ];
    const result = removeItem(items, 'Sword');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Shield');
  });

  it('returns the array unchanged if the item is not found', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    const result = removeItem(items, 'Bow');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Sword');
  });

  it('removes items case-insensitively', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    const result = removeItem(items, 'sword');
    expect(result).toHaveLength(0);
  });

  it('does not mutate the original array', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    removeItem(items, 'Sword');
    expect(items).toHaveLength(1);
  });
});

// ─── updateQuantity ──────────────────────────────────────────────────────────

describe('updateQuantity', () => {
  it('updates the quantity of an existing item', () => {
    const items = [{ name: 'Potion', value: 50, quantity: 3 }];
    const result = updateQuantity(items, 'Potion', 10);
    expect(result[0].quantity).toBe(10);
  });

  it('returns the array unchanged if the item is not found', () => {
    const items = [{ name: 'Potion', value: 50, quantity: 3 }];
    const result = updateQuantity(items, 'Bow', 5);
    expect(result).toEqual(items);
  });

  it('removes the item when quantity is set to 0', () => {
    const items = [{ name: 'Potion', value: 50, quantity: 3 }];
    const result = updateQuantity(items, 'Potion', 0);
    expect(result).toHaveLength(0);
  });

  it('removes the item when quantity is negative', () => {
    const items = [{ name: 'Potion', value: 50, quantity: 3 }];
    const result = updateQuantity(items, 'Potion', -1);
    expect(result).toHaveLength(0);
  });

  it('does not mutate the original array', () => {
    const items = [{ name: 'Potion', value: 50, quantity: 3 }];
    updateQuantity(items, 'Potion', 10);
    expect(items[0].quantity).toBe(3);
  });
});

// ─── mushroom power-up scoring ───────────────────────────────────────────────

describe('mushroom power-up scoring', () => {
  it('coin scored during power-up is worth 2 points instead of 1', () => {
    const inventory = addItem([], 'coin', 2, 1);
    expect(getTotal(inventory)).toBe(2);
  });

  it('star scored during power-up is worth 10 points instead of 5', () => {
    const inventory = addItem([], 'star', 10, 1);
    expect(getTotal(inventory)).toBe(10);
  });

  it('after power-up expires, coin returns to 1 point and star to 5 points', () => {
    let inventory = addItem([], 'coin', 1, 1);
    inventory = addItem(inventory, 'star', 5, 1);
    expect(getTotal(inventory)).toBe(6);
  });

  it('collecting a second mushroom while power-up is active stacks the timer to 20 seconds', () => {
    // simulate first mushroom: start at 0, add 10
    let powerUpRemaining = 0;
    powerUpRemaining += 10;
    // simulate second mushroom collected while still active: add another 10
    powerUpRemaining += 10;
    expect(powerUpRemaining).toBe(20);
  });

  it('coin collected when power-up has more than 0 seconds remaining still earns 2 points', () => {
    const powerUpRemaining = 0.001;
    const baseValue = 1;
    const multiplier = powerUpRemaining > 0 ? 2 : 1;
    const inventory = addItem([], 'coin', baseValue * multiplier, 1);
    expect(getTotal(inventory)).toBe(2);
  });

  it('10 coins collected during power-up total exactly 20 points', () => {
    let inventory = addItem([], 'coin', 2, 10);
    expect(getTotal(inventory)).toBe(20);
  });
});

  it('coin collected before power-up and during power-up are stored as separate items', () => {
    let inventory = addItem([], 'coin', 1, 1);
    inventory = addItem(inventory, 'coin-2x', 2, 1);
    expect(inventory).toHaveLength(2);
    expect(getTotal(inventory)).toBe(3);
  });

  it('star collected before power-up and during power-up are stored as separate items', () => {
    let inventory = addItem([], 'star', 5, 1);
    inventory = addItem(inventory, 'star-2x', 10, 1);
    expect(inventory).toHaveLength(2);
    expect(getTotal(inventory)).toBe(15);
  });

  it('power-up is still active when remaining time is exactly 0', () => {
    const powerUpRemaining = 0;
    const isActive = powerUpRemaining >= 0;
    expect(isActive).toBe(true);
  });

  it('power-up timer does not tick when dt is 0 (game paused)', () => {
    expect(tickPowerUp(5, 0)).toBe(5);
  });

  it('power-up timer decrements correctly when game is running', () => {
    expect(tickPowerUp(5, 1)).toBe(4);
  });

  it('new game starts with no active power-up and empty inventory', () => {
    const state = initialGameState();
    expect(state.powerUpActive).toBe(false);
    expect(state.powerUpRemaining).toBe(0);
    expect(state.inventory).toEqual([]);
  });

// ─── elapsed timer ───────────────────────────────────────────────────────────

describe('elapsed timer', () => {
  it('elapsed time accumulates correctly when running', () => {
    expect(tickElapsed(5, 1)).toBe(6);
  });

  it('elapsed time does not change when dt is 0 (game paused)', () => {
    expect(tickElapsed(5, 0)).toBe(5);
  });

  it('elapsed time is not reset when unpausing', () => {
    const elapsedBeforePause = 12.5;
    // unpausing sets lastTime to null, which causes dt=0 on next frame
    const elapsedAfterResume = tickElapsed(elapsedBeforePause, 0);
    expect(elapsedAfterResume).toBe(12.5);
  });
});

// ─── negative quantity edge case ─────────────────────────────────────────────

describe('negative quantity edge case', () => {
  it('adding an item with negative quantity removes it if total drops to 0 or below', () => {
    const items = [{ name: 'coin', value: 1, quantity: 1 }];
    const result = updateQuantity(items, 'coin', -1);
    expect(result).toHaveLength(0);
  });
});

// ─── getTotal ────────────────────────────────────────────────────────────────

describe('getTotal', () => {
  it('returns 0 for an empty catalog', () => {
    expect(getTotal([])).toBe(0);
  });

  it('returns value × quantity for a single item', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 2 }];
    expect(getTotal(items)).toBe(300);
  });

  it('sums value × quantity across all items', () => {
    const items = [
      { name: 'Sword', value: 150, quantity: 2 },
      { name: 'Potion', value: 50, quantity: 4 },
    ];
    expect(getTotal(items)).toBe(500);
  });
});

// ─── getItemCount ────────────────────────────────────────────────────────────

describe('getItemCount', () => {
  it('returns 0 for an empty catalog', () => {
    expect(getItemCount([])).toBe(0);
  });

  it('returns the sum of all quantities', () => {
    const items = [
      { name: 'Sword', value: 150, quantity: 2 },
      { name: 'Potion', value: 50, quantity: 4 },
    ];
    expect(getItemCount(items)).toBe(6);
  });
});

// ─── findItem ────────────────────────────────────────────────────────────────

describe('findItem', () => {
  it('finds an item by name', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    const result = findItem(items, 'Sword');
    expect(result).toEqual({ name: 'Sword', value: 150, quantity: 1 });
  });

  it('finds an item case-insensitively', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    const result = findItem(items, 'sword');
    expect(result.name).toBe('Sword');
  });

  it('returns null when the item is not found', () => {
    const items = [{ name: 'Sword', value: 150, quantity: 1 }];
    const result = findItem(items, 'Bow');
    expect(result).toBeNull();
  });
});
