// Timer colors. Class names are written out in full so Tailwind can find them.

export const COLORS = {
	red: { name: 'Red', swatch: 'bg-red-500', accent: 'border-l-red-500' },
	orange: { name: 'Orange', swatch: 'bg-orange-500', accent: 'border-l-orange-500' },
	amber: { name: 'Amber', swatch: 'bg-amber-400', accent: 'border-l-amber-400' },
	green: { name: 'Green', swatch: 'bg-green-500', accent: 'border-l-green-500' },
	teal: { name: 'Teal', swatch: 'bg-teal-500', accent: 'border-l-teal-500' },
	blue: { name: 'Blue', swatch: 'bg-blue-500', accent: 'border-l-blue-500' },
	violet: { name: 'Violet', swatch: 'bg-violet-500', accent: 'border-l-violet-500' },
	pink: { name: 'Pink', swatch: 'bg-pink-500', accent: 'border-l-pink-500' }
} as const;

export type ColorKey = keyof typeof COLORS;

export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];

/** Left-border accent class for a stored color key (unknown keys get a neutral one). */
export function accentClass(color: string | null): string {
	return color !== null && color in COLORS
		? COLORS[color as ColorKey].accent
		: 'border-l-neutral-300 dark:border-l-neutral-700';
}

export const ICON_PRESETS = [
	'⏰',
	'☕',
	'🍵',
	'🍳',
	'🥚',
	'🍽️',
	'💊',
	'🏃',
	'🧘',
	'🚿',
	'🛏️',
	'💼',
	'📚',
	'🚗',
	'🧺',
	'🎯'
];
