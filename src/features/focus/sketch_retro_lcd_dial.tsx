import type { MotionValue } from 'motion/react';
import {
    SKETCH_INK,
    createRandom,
    densifyPolygon,
    hatchLines,
    roundedRectPoints,
    sketchOutline,
    smoothPath,
    wobblePoints,
    type Point,
} from '../../ui/sketch_draw';
import { useDialMinutes } from './skin_dial';
import styles from './skin_dial.module.css';

// "Retro LCD" timer skin, sketch version: the same plastic gadget as the 3D
// skin, drawn in marker + ink. Grey marker body slipping past wobbly ink
// lines, a hatched shadow, a green marker LCD. The ring of 60 segments and
// the two 7-segment digits are short pen strokes: lit ones bold ink, unlit
// ones a faint pencil line, like the ghost segments of a real LCD.
// Every stroke is computed once (sketch_draw.ts); a minute change only picks
// which strokes are bold. viewBox 0 0 200 200.

const CENTER = 100;
const SEGMENT_COUNT = 60;
const RING_INNER = 50;
const RING_OUTER = 60;
const MARKER_SLIP = 'translate(4 3)';
const BODY_MARKER = '#9aa1a8';
const LCD_MARKER = '#bcd197';
const LIT_WIDTH = 3.4;
const DIGIT_LIT_WIDTH = 5;
const GHOST_WIDTH = 1.2;
const GHOST_OPACITY = 0.16;

// ---------- Drawn once when the module loads ----------

const BODY: Point[] = roundedRectPoints(8, 12, 184, 172, 30, 5);
const LCD: Point[] = roundedRectPoints(30, 34, 140, 130, 11, 4);
const BUTTONS: Array<{ points: Point[]; color: string }> = [
    { points: roundedRectPoints(38, 2, 22, 14, 4, 2), color: '#7f868e' },
    { points: roundedRectPoints(140, 2, 22, 14, 4, 2), color: '#e0453c' },
];

const BODY_SHADOW = hatchLines(BODY.map(([x, y]) => [x + 5, y + 7] as Point), { angle: 45, gap: 4.5, seed: 301 });
const BODY_FILL = smoothPath(wobblePoints(densifyPolygon(BODY, 9), { amplitude: 1.4, seed: 303 }), true);
const BODY_INK = sketchOutline(densifyPolygon(BODY, 9), 1, 305, 3);
const LCD_FILL = smoothPath(wobblePoints(densifyPolygon(LCD, 9), { amplitude: 1, seed: 307 }), true);
const LCD_INK = sketchOutline(densifyPolygon(LCD, 9), 0.8, 309, 2);
const LCD_HATCH = hatchLines(roundedRectPoints(33, 37, 134, 12, 5, 2), { angle: 20, gap: 3.6, seed: 311 });
const BUTTON_FILLS = BUTTONS.map((button, index) => smoothPath(wobblePoints(button.points, { amplitude: 0.6, seed: 313 + index }), true));
const BUTTON_INK = BUTTONS.map((button, index) => sketchOutline(densifyPolygon(button.points, 6), 0.5, 317 + index, 2)).join(' ');

// A short pen stroke between two points, a little off true
function penStroke(start: Point, end: Point, random: () => number, shake: number): string
{
    const jitter = (): number => (random() - 0.5) * shake;
    const middle: Point = [(start[0] + end[0]) / 2 + jitter(), (start[1] + end[1]) / 2 + jitter()];
    return `M${(start[0] + jitter()).toFixed(1)} ${(start[1] + jitter()).toFixed(1)}`
        + `Q${middle[0].toFixed(1)} ${middle[1].toFixed(1)} ${(end[0] + jitter()).toFixed(1)} ${(end[1] + jitter()).toFixed(1)}`;
}

// The ring: one radial stroke per minute, centered in its 6° slot
const RING_STROKES = ((): string[] =>
{
    const random = createRandom(321);
    return Array.from({ length: SEGMENT_COUNT }, (_, index) =>
    {
        const angle = ((index * 6 + 3) * Math.PI) / 180;
        const at = (radius: number): Point => [CENTER + radius * Math.sin(angle), CENTER - 1 - radius * Math.cos(angle)];
        return penStroke(at(RING_INNER + 1.5), at(RING_OUTER - 1.5), random, 0.9);
    });
})();

// ---------- 7-segment digits as pen strokes ----------

type Segment = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g';

const ALL_SEGMENTS: Segment[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

const DIGIT_SEGMENTS: Record<number, Segment[]> = {
    0: ['a', 'b', 'c', 'd', 'e', 'f'],
    1: ['b', 'c'],
    2: ['a', 'b', 'g', 'e', 'd'],
    3: ['a', 'b', 'g', 'c', 'd'],
    4: ['f', 'g', 'b', 'c'],
    5: ['a', 'f', 'g', 'c', 'd'],
    6: ['a', 'f', 'g', 'e', 'd', 'c'],
    7: ['a', 'b', 'c'],
    8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    9: ['a', 'b', 'c', 'd', 'f', 'g'],
};

const DIGIT_WIDTH = 24;
const DIGIT_HEIGHT = 42;
const DIGIT_TOP = 64;
const SEGMENT_INSET = 4;

function digitStrokes(x: number, seed: number): Record<Segment, string>
{
    const random = createRandom(seed);
    const top = DIGIT_TOP;
    const middle = top + DIGIT_HEIGHT / 2;
    const bottom = top + DIGIT_HEIGHT;
    const left = x;
    const right = x + DIGIT_WIDTH;
    const stroke = (start: Point, end: Point): string => penStroke(start, end, random, 1.2);
    return {
        a: stroke([left + SEGMENT_INSET, top], [right - SEGMENT_INSET, top]),
        g: stroke([left + SEGMENT_INSET, middle], [right - SEGMENT_INSET, middle]),
        d: stroke([left + SEGMENT_INSET, bottom], [right - SEGMENT_INSET, bottom]),
        f: stroke([left, top + SEGMENT_INSET], [left, middle - SEGMENT_INSET]),
        b: stroke([right, top + SEGMENT_INSET], [right, middle - SEGMENT_INSET]),
        e: stroke([left, middle + SEGMENT_INSET], [left, bottom - SEGMENT_INSET]),
        c: stroke([right, middle + SEGMENT_INSET], [right, bottom - SEGMENT_INSET]),
    };
}

const DIGIT_SLOTS = [digitStrokes(CENTER - DIGIT_WIDTH - 9, 331), digitStrokes(CENTER + 9, 337)];

function SketchSevenSegment(props: { slot: Record<Segment, string>; digit: number })
{
    const lit = DIGIT_SEGMENTS[props.digit] ?? [];
    const lit_d = ALL_SEGMENTS.filter((segment) => lit.includes(segment)).map((segment) => props.slot[segment]).join('');
    const ghost_d = ALL_SEGMENTS.filter((segment) => !lit.includes(segment)).map((segment) => props.slot[segment]).join('');
    return (
        <g fill="none" stroke={SKETCH_INK} strokeLinecap="round">
            <path d={ghost_d} strokeWidth={GHOST_WIDTH} opacity={GHOST_OPACITY} />
            <path d={lit_d} strokeWidth={DIGIT_LIT_WIDTH} />
        </g>
    );
}

interface SketchRetroLcdDialProps
{
    sweep_degrees: MotionValue<number>;
}

export function SketchRetroLcdDial(props: SketchRetroLcdDialProps)
{
    const minutes = useDialMinutes(props.sweep_degrees);
    const shown = Math.min(Math.max(minutes, 0), 99);
    const lit_ring = RING_STROKES.slice(0, Math.max(minutes, 0)).join('');
    const ghost_ring = RING_STROKES.slice(Math.max(minutes, 0)).join('');

    return (
        <div className={styles.dial}>
            <svg viewBox="0 0 200 200" aria-hidden="true">
                <g strokeLinecap="round" strokeLinejoin="round">
                    {/* Buttons on top, behind the body */}
                    {BUTTONS.map((button, index) => (
                        <path key={button.color} d={BUTTON_FILLS[index]} transform={MARKER_SLIP} fill={button.color} />
                    ))}
                    <path d={BUTTON_INK} fill="none" stroke={SKETCH_INK} strokeWidth="2.2" />

                    {/* Body: hatched shadow, grey marker, ink */}
                    <path d={BODY_SHADOW} fill="none" stroke={SKETCH_INK} strokeWidth="1.1" opacity="0.45" />
                    <path d={BODY_FILL} transform={MARKER_SLIP} fill={BODY_MARKER} />
                    <path d={BODY_INK} fill="none" stroke={SKETCH_INK} strokeWidth="2.6" />

                    {/* The LCD: green marker, a hatched shade along its top, ink */}
                    <path d={LCD_FILL} fill={LCD_MARKER} />
                    <path d={LCD_HATCH} fill="none" stroke={SKETCH_INK} strokeWidth="1" opacity="0.3" />
                    <path d={LCD_INK} fill="none" stroke={SKETCH_INK} strokeWidth="2.2" />

                    {/* Session length: bold strokes up to the minutes, faint pencil after */}
                    <path d={ghost_ring} fill="none" stroke={SKETCH_INK} strokeWidth={GHOST_WIDTH} opacity={GHOST_OPACITY} />
                    <path d={lit_ring} fill="none" stroke={SKETCH_INK} strokeWidth={LIT_WIDTH} />

                    {/* Minutes as two slanted 7-segment digits */}
                    <g transform="skewX(-6) translate(9 0)">
                        <SketchSevenSegment slot={DIGIT_SLOTS[0]} digit={Math.floor(shown / 10)} />
                        <SketchSevenSegment slot={DIGIT_SLOTS[1]} digit={shown % 10} />
                    </g>
                </g>
                <text x="100" y="132" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="13" letterSpacing="2" fill={SKETCH_INK} opacity="0.8">MIN</text>
            </svg>
        </div>
    );
}
