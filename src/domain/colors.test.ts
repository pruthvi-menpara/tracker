import { describe, it, expect } from 'vitest';
import { COLOR_KEYS, isColorKey } from './colors';

describe('COLOR_KEYS', () => {
  it('includes all six palette keys', () => {
    expect(COLOR_KEYS).toEqual(['green', 'amber', 'coral', 'blue', 'red', 'teal']);
  });
});

describe('isColorKey', () => {
  it('accepts known keys', () => {
    expect(isColorKey('green')).toBe(true);
    expect(isColorKey('coral')).toBe(true);
  });
  it('rejects unknown keys', () => {
    expect(isColorKey('purple')).toBe(false);
    expect(isColorKey('')).toBe(false);
  });
});
