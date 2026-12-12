import test from 'node:test';
import assert from 'node:assert/strict';

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.has(key) ? memory.get(key) : null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: (key) => memory.delete(key),
};
const { freshSave, saveGame, loadSave, canAffordOrder, unlockedOrder, ORDERS } = await import('../src/state.js');

test('new save starts with the intended shop stock and currency', () => {
  const state = freshSave();
  assert.equal(state.cash, 260);
  assert.deepEqual(state.inventory, { fruit: 6, bread: 3, milk: 3 });
});

test('lighthouse order is available and initial inventory can fulfill it', () => {
  const state = freshSave();
  assert.equal(unlockedOrder(state, ORDERS.lighthouse), true);
  assert.equal(canAffordOrder(state, ORDERS.lighthouse), true);
});

test('later routes unlock only after reputation milestones', () => {
  const state = freshSave();
  assert.equal(unlockedOrder(state, ORDERS.harbor), false);
  state.reputation = 2;
  assert.equal(unlockedOrder(state, ORDERS.harbor), true);
  assert.equal(unlockedOrder(state, ORDERS.forest), false);
  state.reputation = 4;
  assert.equal(unlockedOrder(state, ORDERS.forest), true);
});

test('save and load preserve inventory, money, and progress', () => {
  const state = freshSave(); state.cash = 412; state.inventory.bread = 7; state.reputation = 3;
  saveGame(state); const loaded = loadSave();
  assert.equal(loaded.cash, 412); assert.equal(loaded.inventory.bread, 7); assert.equal(loaded.reputation, 3);
});

test('order becomes unavailable only for the current day after completion', () => {
  const state = freshSave(); state.dailyCompleted.push('lighthouse');
  assert.equal(unlockedOrder(state, ORDERS.lighthouse), false);
  state.dailyCompleted = [];
  assert.equal(unlockedOrder(state, ORDERS.lighthouse), true);
});
