export const businessLevels = ["one", "two", "three", "four"] as const;
export type BusinessLevel = typeof businessLevels[number];
export const isBusinessLevel = (value: unknown): value is BusinessLevel => businessLevels.some((level) => level === value);
export const businessLevelOptions = businessLevels.map((value, index) => ({ label: `Level ${index + 1}`, value }));
