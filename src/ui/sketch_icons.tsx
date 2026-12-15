import { SKETCH_ICON_PARTS, type SketchIconName, type SketchIconPart } from './sketch_icon_kit';

// Hand-drawn versions of icons.tsx (and of the Collection's per-item
// pictures) for the sketch theme, in currentColor (the parent picks the
// color). The pen lines come from sketch_icon_kit.ts, computed once from
// fixed seeds; this only turns them into SVG. Same 24 x 24 box and default
// size as icons.tsx.

const DEFAULT_ICON_SIZE = 26;
const STROKE_WIDTH = 2;
const HATCH_WIDTH = 1;
const HATCH_OPACITY = 0.6;

interface IconProps
{
    size?: number;
}

function PartView(props: { part: SketchIconPart })
{
    const part = props.part;
    switch (part.kind)
    {
        case 'fill':
            return <path d={part.d} fill="currentColor" stroke="none" />;
        case 'hatch':
            return <path d={part.d} strokeWidth={HATCH_WIDTH} opacity={HATCH_OPACITY} />;
        default:
            return <path d={part.d} strokeWidth={part.width ?? STROKE_WIDTH} />;
    }
}

export function SketchIcon(props: { name: SketchIconName; size?: number })
{
    const size = props.size ?? DEFAULT_ICON_SIZE;
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {SKETCH_ICON_PARTS[props.name].map((part, index) => <PartView key={index} part={part} />)}
        </svg>
    );
}

// True when the item has its own hand-drawn picture (timer skins, sound packs, titles)
export function hasSketchItemGlyph(item_id: string): item_id is SketchIconName
{
    return Object.hasOwn(SKETCH_ICON_PARTS, item_id);
}

export function SketchFlameIcon(props: IconProps)
{
    return <SketchIcon name="flame" size={props.size} />;
}

export function SketchTimerIcon(props: IconProps)
{
    return <SketchIcon name="timer" size={props.size} />;
}

export function SketchChestIcon(props: IconProps)
{
    return <SketchIcon name="chest" size={props.size} />;
}

export function SketchGearIcon(props: IconProps)
{
    return <SketchIcon name="gear" size={props.size} />;
}

export function SketchSoundIcon(props: IconProps)
{
    return <SketchIcon name="sound" size={props.size} />;
}

export function SketchPaletteIcon(props: IconProps)
{
    return <SketchIcon name="palette" size={props.size} />;
}

export function SketchBadgeIcon(props: IconProps)
{
    return <SketchIcon name="badge" size={props.size} />;
}

export function SketchHeadphonesIcon(props: IconProps)
{
    return <SketchIcon name="headphones" size={props.size} />;
}
