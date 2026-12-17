import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIQUID_GLASS_TOKENS,
  MOTION_TOKENS,
  RADIUS_SCALE_TOKENS,
  computeInnerRadius,
  resolveInitialTheme,
} from './theme';

test('resolveInitialTheme prefers explicit stored preference over OS default', () => {
  assert.equal(resolveInitialTheme('dark', false), 'dark');
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme('invalid', false), 'light');
});

test('design system tokens maintain valid radii math and sub-250ms motion budgets', () => {
  assert.ok(RADIUS_SCALE_TOKENS.sm < RADIUS_SCALE_TOKENS.md);
  assert.ok(RADIUS_SCALE_TOKENS.md < RADIUS_SCALE_TOKENS.lg);
  assert.ok(RADIUS_SCALE_TOKENS.lg < RADIUS_SCALE_TOKENS.xl);
  assert.equal(computeInnerRadius(RADIUS_SCALE_TOKENS.xl, 10), 14);
  assert.equal(computeInnerRadius(RADIUS_SCALE_TOKENS.sm, 12), 4);
  assert.ok(MOTION_TOKENS.fastMs <= 200);
  assert.ok(MOTION_TOKENS.baseMs <= 200);
  assert.ok(LIQUID_GLASS_TOKENS.light.blurPx <= 24);
  assert.ok(LIQUID_GLASS_TOKENS.dark.elevatedBlurPx <= 28);
});
