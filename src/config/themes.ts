/** The color themes to choose from. Their colors are in src/styles/_themes.scss. */
export const themes = [
    { id: 'blue', name: 'Blue', detail: 'Bright blue with yellow' },
    { id: 'slate', name: 'Slate', detail: 'Simple and professional, shades of one color' },
    { id: 'emerald', name: 'Emerald', detail: 'Fresh green with lime' },
    { id: 'orange', name: 'Orange', detail: 'Charcoal with strong orange' },
    { id: 'violet', name: 'Violet', detail: 'Modern violet with peach' },
    { id: 'red', name: 'Red', detail: 'Bold black and red' },
    { id: 'teal', name: 'Teal', detail: 'Calm teal with coral' },
] as const;

export type ThemeId = typeof themes[number]['id'];
