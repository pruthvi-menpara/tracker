export const COLOR_KEYS = ['green', 'amber', 'coral', 'blue', 'red', 'teal'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export function isColorKey(value: string): value is ColorKey {
  return (COLOR_KEYS as readonly string[]).includes(value);
}
