import type { ReactNode } from 'react';
import { ICON_WASH_OPACITY, IconFrame } from '../../ui/icons';

// One picture per timer skin, sound pack and title, drawn in the same style
// as the app icons (2px stroke, see-through body, one solid detail). Shown on
// the item's coin in the 3D theme; flames and themes have their own art and
// the sketch theme keeps its doodled slot icons.

const WASH = { fill: 'currentColor', fillOpacity: ICON_WASH_OPACITY } as const;
const SOLID = { fill: 'currentColor' } as const;

const ITEM_GLYPHS: Record<string, ReactNode> = {
    timer_classic: (
        <>
            <circle cx="12" cy="13" r="8.3" {...WASH} />
            <path d="M12 4.7v2M20.3 13h-2M12 21.3v-2M3.7 13h2" />
            <path d="M12 13l3.6-3.8" strokeWidth="2.4" />
            <circle cx="12" cy="13" r="1.9" {...SOLID} stroke="none" />
            <path d="M10.2 1.8h3.6" />
        </>
    ),
    timer_retro_lcd: (
        <>
            <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" {...WASH} />
            <path d="M5.8 9H9.4V12H5.8V15H9.4M18.2 9H14.6V12H18.2V15H14.6" strokeWidth="1.7" />
            <path d="M12 10.3v.1M12 13.7v.1" strokeWidth="2.2" />
        </>
    ),
    timer_nixie: (
        <>
            <path d="M7 19.5V8.5a5 5 0 0 1 10 0v11Z" {...WASH} />
            <path d="M10 10.4a2 2 0 1 1 3.7 1.1L10.3 16h3.6" strokeWidth="1.8" />
            <rect x="5.5" y="19" width="13" height="3" rx="1" {...SOLID} />
        </>
    ),
    timer_neon: (
        <>
            <circle cx="12" cy="11.5" r="8" strokeWidth="5" strokeOpacity={ICON_WASH_OPACITY} />
            <circle cx="12" cy="11.5" r="8" />
            <path d="M12 11.5V7.5M12 11.5l2.8 1.8" />
            <path d="M8.5 19l-1.3 3M15.5 19l1.3 3" strokeWidth="1.6" />
        </>
    ),
    timer_hourglass: (
        <>
            <path d="M7.5 3.5h9c0 4.5-4.5 6.5-4.5 8.5s4.5 4 4.5 8.5h-9c0-4.5 4.5-6.5 4.5-8.5s-4.5-4-4.5-8.5Z" {...WASH} />
            <path d="M5.5 3.5h13M5.5 20.5h13" />
            <path d="M9.8 7.6h4.4L12 10Z" {...SOLID} strokeWidth="1.2" />
            <path d="M8.6 20c.6-2.3 2-3.6 3.4-3.6s2.8 1.3 3.4 3.6Z" {...SOLID} strokeWidth="1.2" />
        </>
    ),
    sound_classic: (
        <>
            <path d="M7.5 9.5L12 5.5V18.5L7.5 14.5Z" {...WASH} />
            <rect x="3.5" y="9.5" width="4" height="5" rx="1" {...SOLID} />
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4" />
        </>
    ),
    sound_mechanical: (
        <>
            <rect x="2.5" y="4" width="19" height="16.5" rx="3.5" {...WASH} />
            <rect x="6" y="5.5" width="12" height="10.5" rx="2" />
            <path d="M10 12.8h4" strokeWidth="2.4" />
            <path d="M4 20l2-4M20 20l-2-4" strokeWidth="1.4" />
        </>
    ),
    sound_wood: (
        <>
            <rect x="2.5" y="11" width="19" height="9" rx="3.5" {...WASH} />
            <path d="M6.5 15.5h11" strokeWidth="2.4" />
            <path d="M20.5 2.5L14.6 7.4" strokeWidth="2.2" />
            <circle cx="12.6" cy="8.4" r="2.4" {...SOLID} stroke="none" />
            <path d="M7.6 6.8L6.4 5.2M6.6 9.2H4.6" strokeWidth="1.5" />
        </>
    ),
    sound_retro: (
        <>
            <rect x="2" y="7" width="20" height="11" rx="5.5" {...WASH} />
            <path d="M7.5 10.3v4.4M5.3 12.5h4.4" strokeWidth="2.2" />
            <circle cx="15.4" cy="13.8" r="1.5" {...SOLID} stroke="none" />
            <circle cx="18.2" cy="11.2" r="1.5" {...SOLID} stroke="none" />
        </>
    ),
    sound_wind_chime: (
        <>
            <path d="M4.5 4.5h15M12 4.5V2" />
            <path d="M7 4.5v3M12 4.5v3M17 4.5v3" strokeWidth="1.3" />
            <rect x="5.6" y="7.5" width="2.8" height="9" rx="1.2" {...WASH} />
            <rect x="10.6" y="7.5" width="2.8" height="11.5" rx="1.2" {...WASH} />
            <rect x="15.6" y="7.5" width="2.8" height="7.5" rx="1.2" {...WASH} />
            <path d="M12 19v1.5" strokeWidth="1.3" />
            <path d="M10.6 20.5h2.8l-1.4 2Z" {...SOLID} strokeWidth="1.2" />
        </>
    ),
    title_beginner: (
        <>
            <path d="M12 20.5V11" />
            <path d="M12 13.5c0-3.6-2.6-5.8-6.6-5.8 0 3.6 2.6 5.8 6.6 5.8Z" {...WASH} />
            <path d="M12 11c0-3.8 2.6-6.4 6.6-6.4 0 3.8-2.6 6.4-6.6 6.4Z" {...SOLID} />
            <path d="M6.5 20.5h11" />
        </>
    ),
    title_night_owl: (
        <>
            <path d="M5.5 3.8L9 7h6l3.5-3.2V14a6.5 6.5 0 0 1-13 0Z" {...WASH} />
            <circle cx="9.2" cy="11.5" r="2.5" strokeWidth="1.6" />
            <circle cx="14.8" cy="11.5" r="2.5" strokeWidth="1.6" />
            <circle cx="9.2" cy="11.5" r="1" {...SOLID} stroke="none" />
            <circle cx="14.8" cy="11.5" r="1" {...SOLID} stroke="none" />
            <path d="M11 15.2h2L12 17Z" {...SOLID} strokeWidth="1.2" />
        </>
    ),
    title_early_bird: (
        <>
            <path d="M3.5 13.5c0-4.2 3.2-7.4 7.8-7.4 3 0 5 1.5 6 3.7L21 11l-3.5 1.1c-.5 3.8-3.6 6.4-7.4 6.4-4 0-6.6-2.2-6.6-5Z" {...WASH} />
            <path d="M7.5 12.5c2.3 0 4.3 1 5.3 3-2.7.7-4.8-.4-5.3-3Z" {...SOLID} strokeWidth="1.2" />
            <circle cx="14.8" cy="9.6" r="1.1" {...SOLID} stroke="none" />
            <path d="M9.5 18.5v3M12.5 18.2v3" />
        </>
    ),
    title_cafe_warrior: (
        <>
            <path d="M4.5 10h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z" {...WASH} />
            <path d="M15.5 11.5h1.3a2.5 2.5 0 0 1 0 5h-1.6" />
            <path d="M3 21.5h14" />
            <path d="M11.4 1.8L8.6 5.5h2.8L9.4 8.6" strokeWidth="1.8" />
        </>
    ),
    title_deadline_slayer: (
        <>
            <rect x="3" y="5" width="18" height="16" rx="2.5" {...WASH} />
            <path d="M7.5 3v4M16.5 3v4M3 10h18" />
            <path d="M9 12.8l6 5.4M15 12.8l-6 5.4" strokeWidth="2.6" />
        </>
    ),
    title_focus_monk: (
        <>
            <circle cx="12" cy="5.6" r="2.5" {...SOLID} stroke="none" />
            <path d="M7 18.5c0-4.2 2.2-7.8 5-7.8s5 3.6 5 7.8Z" {...WASH} />
            <path d="M3.5 20c3.5-2 13.5-2 17 0" />
            <path d="M8.6 15.6L12 17.2l3.4-1.6" strokeWidth="1.6" />
        </>
    ),
    title_exam_survivor: (
        <>
            <path d="M12 4L22 8.5 12 13 2 8.5Z" {...WASH} />
            <path d="M6.5 10.8V15c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-4.2" />
            <path d="M20 9.2v5.3" strokeWidth="1.6" />
            <circle cx="20" cy="15.8" r="1.5" {...SOLID} stroke="none" />
        </>
    ),
};

export function hasItemGlyph(item_id: string): boolean
{
    return item_id in ITEM_GLYPHS;
}

// The item's own picture (null when it has none: use the slot icon instead)
export function ItemGlyph(props: { item_id: string; size: number })
{
    const glyph = ITEM_GLYPHS[props.item_id];
    return glyph ? <IconFrame size={props.size}>{glyph}</IconFrame> : null;
}
