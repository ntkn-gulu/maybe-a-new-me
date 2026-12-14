import type { ReactNode } from 'react';

// Small inline SVG icons (tab bar, collection slots, header shortcuts). One
// shared style: a 2px rounded stroke, the body washed with a see-through fill
// and one solid detail per icon. They use currentColor so the parent decides
// the color (dim when idle, light on the active ink tab).

interface IconProps
{
    size?: number;
}

const DEFAULT_ICON_SIZE = 26;

// See-through body fill shared by every icon
export const ICON_WASH_OPACITY = 0.28;

interface IconFrameProps
{
    size?: number;
    children: ReactNode;
}

// The common <svg>: 24-unit box, 2px round stroke in currentColor
export function IconFrame(props: IconFrameProps)
{
    const size = props.size ?? DEFAULT_ICON_SIZE;
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {props.children}
        </svg>
    );
}

// Low-poly flame with a bright core, like the Journey flame
export function FlameIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <path d="M12.6 2.2L17.8 9.6L18.7 14.9L15.9 20.1L12 21.6L8.1 20.1L5.3 14.9L6.2 10.1L8.4 5.4L10.3 9.9Z" fill="currentColor" fillOpacity={ICON_WASH_OPACITY} />
            <path d="M12.3 11.2L15.1 16.2L13.9 20.4H10.1L8.9 16.4Z" fill="currentColor" strokeWidth="1.4" />
        </IconFrame>
    );
}

// Kitchen-timer face with the set time filled in
export function TimerIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <circle cx="12" cy="13.5" r="7.8" />
            <path d="M12 13.5V8.2A5.3 5.3 0 0 1 16.6 16.15Z" fill="currentColor" stroke="none" />
            <path d="M10 2.5h4M12 2.6v3.1M18.5 6.6l1.4-1.4" />
        </IconFrame>
    );
}

// Domed chest with two iron bands and a shield lock
export function ChestIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <path d="M3.5 11.2V10C3.5 6.6 7 4.3 12 4.3S20.5 6.6 20.5 10v1.2Z" fill="currentColor" fillOpacity={ICON_WASH_OPACITY} />
            <path d="M3.5 11.2h17V19a1.4 1.4 0 0 1-1.4 1.4H4.9A1.4 1.4 0 0 1 3.5 19Z" />
            <path d="M7.3 11.4v8.8M16.7 11.4v8.8" />
            <path d="M10.2 9.4h3.6v3.4L12 14.4l-1.8-1.6Z" fill="currentColor" />
        </IconFrame>
    );
}

// Sturdy eight-tooth gear
export function GearIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <path
                d="M10.26 5.01L10.55 2.31L13.45 2.31L13.74 5.01A7.2 7.2 0 0 1 15.71 5.83L17.83 4.12L19.88 6.17L18.17 8.29A7.2 7.2 0 0 1 18.99 10.26L21.69 10.55L21.69 13.45L18.99 13.74A7.2 7.2 0 0 1 18.17 15.71L19.88 17.83L17.83 19.88L15.71 18.17A7.2 7.2 0 0 1 13.74 18.99L13.45 21.69L10.55 21.69L10.26 18.99A7.2 7.2 0 0 1 8.29 18.17L6.17 19.88L4.12 17.83L5.83 15.71A7.2 7.2 0 0 1 5.01 13.74L2.31 13.45L2.31 10.55L5.01 10.26A7.2 7.2 0 0 1 5.83 8.29L4.12 6.17L6.17 4.12L8.29 5.83A7.2 7.2 0 0 1 10.26 5.01Z"
                fill="currentColor"
                fillOpacity={ICON_WASH_OPACITY}
            />
            <circle cx="12" cy="12" r="2.8" />
        </IconFrame>
    );
}

export function SoundIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <path d="M7.5 9.5L12 5.5V18.5L7.5 14.5Z" fill="currentColor" fillOpacity={ICON_WASH_OPACITY} />
            <rect x="3.5" y="9.5" width="4" height="5" rx="1" fill="currentColor" />
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4" />
        </IconFrame>
    );
}

export function PaletteIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <path
                d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.5 1.7-1.5H17a3.5 3.5 0 0 0 3.5-3.6C20.5 6.9 16.7 3.5 12 3.5z"
                fill="currentColor"
                fillOpacity={ICON_WASH_OPACITY}
            />
            <circle cx="7.6" cy="11.4" r="1.6" fill="currentColor" stroke="none" />
            <circle cx="10.6" cy="7.5" r="1.6" fill="currentColor" stroke="none" />
            <circle cx="15.4" cy="8.2" r="1.6" fill="currentColor" stroke="none" />
        </IconFrame>
    );
}

// Medal with a star in the middle
export function BadgeIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <path d="M8.6 13.6L7 21.2l5-2.5 5 2.5-1.6-7.6" fill="currentColor" fillOpacity={ICON_WASH_OPACITY} />
            <circle cx="12" cy="9" r="6" fill="currentColor" fillOpacity={ICON_WASH_OPACITY} />
            <path d="M12.00 5.90L12.79 7.91L14.95 8.04L13.28 9.42L13.82 11.51L12.00 10.35L10.18 11.51L10.72 9.42L9.05 8.04L11.21 7.91Z" fill="currentColor" strokeWidth="0.8" />
        </IconFrame>
    );
}

export function HeadphonesIcon(props: IconProps)
{
    return (
        <IconFrame size={props.size}>
            <path d="M4.5 15V12.5a7.5 7.5 0 0 1 15 0V15" />
            <rect x="3" y="13.8" width="5" height="7.2" rx="2" fill="currentColor" fillOpacity={ICON_WASH_OPACITY} />
            <rect x="16" y="13.8" width="5" height="7.2" rx="2" fill="currentColor" fillOpacity={ICON_WASH_OPACITY} />
        </IconFrame>
    );
}
