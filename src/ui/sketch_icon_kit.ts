import { ellipsePoints, hatchLines, samplePath, sketchOutline, smoothPath, wobblePoints, type Point } from './sketch_draw';

// The sketch theme's icons, as hand-drawn path data computed once from fixed
// seeds (same seed = same drawing). Same 24 x 24 box and the same shapes as
// icons.tsx, redrawn with a pen: wobbly ink outlines, pen hatching where the
// 3D icons have their light fill, and solid ink for the one solid detail.
// Pure data: no React, no DOM. sketch_icons.tsx turns it into SVG.

export interface SketchIconPart
{
    kind: 'stroke' | 'fill' | 'hatch';
    d: string;
    width?: number;               // stroke width (default 2)
}

export type SketchIconName =
    | 'flame' | 'timer' | 'chest' | 'gear' | 'headphones' | 'badge' | 'palette' | 'sound'
    | 'timer_classic' | 'timer_retro_lcd' | 'timer_nixie' | 'timer_neon' | 'timer_hourglass'
    | 'sound_classic' | 'sound_mechanical' | 'sound_wood' | 'sound_retro' | 'sound_wind_chime'
    | 'title_beginner' | 'title_night_owl' | 'title_early_bird' | 'title_cafe_warrior'
    | 'title_deadline_slayer' | 'title_focus_monk' | 'title_exam_survivor';

const OUTLINE_WOBBLE = 0.3;
const LINE_WOBBLE = 0.22;
const HATCH_GAP = 2.3;
const HATCH_ANGLE = 58;

// ---------- Shapes as point lists ----------

function circle(cx: number, cy: number, r: number): Point[]
{
    return ellipsePoints(cx, cy, r, r, Math.max(8, Math.round(r * 2.4)));
}

// Points along a circle from angle a0 to a1 (degrees, clockwise from 12 o'clock)
function arc(cx: number, cy: number, r: number, a0: number, a1: number, count: number = 8): Point[]
{
    return Array.from({ length: count + 1 }, (_, index) =>
    {
        const angle = ((a0 + ((a1 - a0) * index) / count) * Math.PI) / 180;
        return [cx + r * Math.sin(angle), cy - r * Math.cos(angle)] as Point;
    });
}

function roundRect(x: number, y: number, w: number, h: number, r: number): Point[]
{
    const corner = (cx: number, cy: number, from: number): Point[] => arc(cx, cy, r, from, from + 90, 3);
    return [
        ...corner(x + w - r, y + r, 0),
        ...corner(x + w - r, y + h - r, 90),
        ...corner(x + r, y + h - r, 180),
        ...corner(x + r, y + r, 270),
    ];
}

// Straight segments get extra points so the wobble bends them
function densify(points: Point[], step: number, is_closed: boolean): Point[]
{
    const result: Point[] = [];
    const last = is_closed ? points.length : points.length - 1;
    for (let index = 0; index < last; index++)
    {
        const start = points[index];
        const end = points[(index + 1) % points.length];
        const count = Math.max(1, Math.round(Math.hypot(end[0] - start[0], end[1] - start[1]) / step));
        for (let part = 0; part < count; part++)
        {
            const t = part / count;
            result.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]);
        }
    }
    if (!is_closed)
    {
        result.push(points[points.length - 1]);
    }
    return result;
}

// A shape with a hole, for hatching only the ring between them (even-odd)
function ring(outer: Point[], inner: Point[]): Point[]
{
    return [...outer, outer[0], ...[...inner].reverse(), inner[inner.length - 1]];
}

// ---------- Pen marks ----------

class Drawing
{
    parts: SketchIconPart[] = [];
    private seed: number;

    constructor(seed: number)
    {
        this.seed = seed;
    }

    private nextSeed(): number
    {
        this.seed += 7;
        return this.seed;
    }

    // Wobbly closed outline; the pen runs a little past its start
    outline(points: Point[], width?: number): this
    {
        this.parts.push({ kind: 'stroke', d: sketchOutline(densify(points, 2.5, true), OUTLINE_WOBBLE, this.nextSeed(), 2), width });
        return this;
    }

    // Wobbly open line through the points
    line(points: Point[], width?: number): this
    {
        const wobbled = wobblePoints(densify(points, 2.5, false), { amplitude: LINE_WOBBLE, seed: this.nextSeed(), is_closed: false });
        this.parts.push({ kind: 'stroke', d: smoothPath(wobbled, false), width });
        return this;
    }

    // Straight pen strokes: a list of [x1, y1, x2, y2], each a little off true
    strokes(segments: number[][], width?: number): this
    {
        for (const [x1, y1, x2, y2] of segments)
        {
            this.line([[x1, y1], [x2, y2]], width);
        }
        return this;
    }

    // Pen hatching inside the shape (the 3D icons' light fill)
    hatch(points: Point[], angle: number = HATCH_ANGLE): this
    {
        this.parts.push({ kind: 'hatch', d: hatchLines(points, { angle, gap: HATCH_GAP, seed: this.nextSeed(), jitter: 0.25, inset: 0.5 }) });
        return this;
    }

    // Outline plus hatching
    body(points: Point[], width?: number): this
    {
        return this.hatch(points).outline(points, width);
    }

    // Solid ink, with a slightly uneven edge
    solid(points: Point[]): this
    {
        const wobbled = wobblePoints(densify(points, 2, true), { amplitude: 0.15, seed: this.nextSeed() });
        this.parts.push({ kind: 'fill', d: smoothPath(wobbled, true) });
        return this;
    }

    dot(cx: number, cy: number, r: number): this
    {
        return this.solid(circle(cx, cy, r));
    }
}

const path = (d: string): Point[] => samplePath(d, 6);

// ---------- Shared shapes ----------

const FLAME: Point[] = [[12.6, 2.2], [17.8, 9.6], [18.7, 14.9], [15.9, 20.1], [12, 21.6], [8.1, 20.1], [5.3, 14.9], [6.2, 10.1], [8.4, 5.4], [10.3, 9.9]];
const PALETTE = path('M12 3.5 C6.5 3.6 3.4 7.6 3.5 12.2 C3.6 17 7.4 20.6 12 20.5 C13.4 20.5 13.9 19.6 13.8 18.6 '
    + 'C13.6 17.2 12.7 16.8 12.8 15.6 C12.9 14.7 13.6 14.2 14.6 14.2 L17.2 14.2 C19.2 14.1 20.6 12.6 20.5 10.5 C20.3 6.6 16.6 3.4 12 3.5 Z');

// Eight square teeth around a ring
function gearPoints(): Point[]
{
    const points: Point[] = [];
    for (let tooth = 0; tooth < 8; tooth++)
    {
        const center = tooth * 45;
        points.push(...arc(12, 12, 7.2, center - 31, center - 14, 3).slice(1));
        points.push(...arc(12, 12, 9.8, center - 8.5, center + 8.5, 1));
    }
    return points;
}

function speaker(drawing: Drawing): Drawing
{
    return drawing
        .body([[7.5, 9.5], [12, 5.5], [12, 18.5], [7.5, 14.5]])
        .solid(roundRect(3.5, 9.5, 4, 5, 1))
        .line(arc(12.56, 12, 4.2, 44, 136, 5))
        .line(arc(12.69, 12, 8, 45, 135, 8));
}

// ---------- The icons ----------

function build(): Record<SketchIconName, SketchIconPart[]>
{
    const draw = (seed: number): Drawing => new Drawing(seed);
    return {
        // Tab bar and slot icons
        flame: draw(100).body(FLAME).solid([[12.3, 11.2], [15.1, 16.2], [13.9, 20.4], [10.1, 20.4], [8.9, 16.4]]).parts,
        timer: draw(200)
            .outline(circle(12, 13.5, 7.8))
            .solid([[12, 13.5], ...arc(12, 13.5, 5.3, 0, 120, 6)])
            .strokes([[10, 2.5, 14, 2.5], [12, 2.6, 12, 5.7], [18.5, 6.6, 19.9, 5.2]])
            .parts,
        chest: draw(300)
            .body(path('M3.5 11.2 L3.5 10 C3.5 6.6 7 4.3 12 4.3 C17 4.3 20.5 6.6 20.5 10 L20.5 11.2 Z'))
            .outline(roundRect(3.5, 11.2, 17, 9.2, 1.4))
            .strokes([[7.3, 11.6, 7.3, 20], [16.7, 11.6, 16.7, 20]])
            .solid([[10.2, 9.4], [13.8, 9.4], [13.8, 12.8], [12, 14.4], [10.2, 12.8]])
            .parts,
        gear: draw(400).body(gearPoints()).outline(circle(12, 12, 2.8)).parts,
        headphones: draw(500)
            .line([[4.5, 15], ...arc(12, 12.5, 7.5, 270, 450, 10), [19.5, 15]])
            .body(roundRect(3, 13.8, 5, 7.2, 2))
            .body(roundRect(16, 13.8, 5, 7.2, 2))
            .parts,
        badge: draw(600)
            .hatch([[8.6, 13.6], [7, 21.2], [12, 18.7], [17, 21.2], [15.4, 13.6]])
            .line([[8.6, 13.6], [7, 21.2], [12, 18.7], [17, 21.2], [15.4, 13.6]])
            .body(circle(12, 9, 6))
            .solid([[12, 5.9], [12.79, 7.91], [14.95, 8.04], [13.28, 9.42], [13.82, 11.51], [12, 10.35], [10.18, 11.51], [10.72, 9.42], [9.05, 8.04], [11.21, 7.91]])
            .parts,
        palette: draw(700).body(PALETTE).dot(7.6, 11.4, 1.6).dot(10.6, 7.5, 1.6).dot(15.4, 8.2, 1.6).parts,
        sound: speaker(draw(800)).parts,

        // Timer skins
        timer_classic: draw(1100)
            .body(circle(12, 13, 8.3))
            .strokes([[12, 4.7, 12, 6.7], [20.3, 13, 18.3, 13], [12, 21.3, 12, 19.3], [3.7, 13, 5.7, 13], [10.2, 1.8, 13.8, 1.8]])
            .line([[12, 13], [15.6, 9.2]], 2.4)
            .dot(12, 13, 1.9)
            .parts,
        timer_retro_lcd: draw(1200)
            .body(roundRect(2.5, 5.5, 19, 13, 2.5))
            .line([[5.8, 9], [9.4, 9], [9.4, 12], [5.8, 12], [5.8, 15], [9.4, 15]], 1.7)
            .line([[18.2, 9], [14.6, 9], [14.6, 12], [18.2, 12], [18.2, 15], [14.6, 15]], 1.7)
            .dot(12, 10.3, 0.9)
            .dot(12, 13.7, 0.9)
            .parts,
        timer_nixie: draw(1300)
            .body(path('M7 19.5 L7 8.5 C7 5.7 9.2 3.5 12 3.5 C14.8 3.5 17 5.7 17 8.5 L17 19.5 Z'))
            .line(path('M10 10.4 C10 9.3 10.9 8.4 12 8.4 C13.1 8.4 14 9.3 14 10.4 C14 11 13.8 11.3 13.7 11.5 L10.3 16 L13.9 16'), 1.8)
            .solid(roundRect(5.5, 19, 13, 3, 1))
            .parts,
        timer_neon: draw(1400)
            .outline(circle(12, 11.5, 10.2), 1)
            .outline(circle(12, 11.5, 8))
            .strokes([[12, 11.5, 12, 7.5], [12, 11.5, 14.8, 13.3]])
            .strokes([[8.5, 19, 7.2, 22], [15.5, 19, 16.8, 22]], 1.6)
            .parts,
        timer_hourglass: draw(1500)
            .body(path('M7.5 3.5 L16.5 3.5 C16.5 8 12 10 12 12 C12 14 16.5 16 16.5 20.5 L7.5 20.5 C7.5 16 12 14 12 12 C12 10 7.5 8 7.5 3.5 Z'))
            .strokes([[5.5, 3.5, 18.5, 3.5], [5.5, 20.5, 18.5, 20.5]])
            .solid([[9.8, 7.6], [14.2, 7.6], [12, 10]])
            .solid(path('M8.6 20 C9.2 17.7 10.6 16.4 12 16.4 C13.4 16.4 14.8 17.7 15.4 20 Z'))
            .parts,

        // Sound packs
        sound_classic: speaker(draw(2100)).parts,
        sound_mechanical: draw(2200)
            .hatch(ring(roundRect(2.5, 4, 19, 16.5, 3.5), roundRect(6, 5.5, 12, 10.5, 2)))
            .outline(roundRect(2.5, 4, 19, 16.5, 3.5))
            .outline(roundRect(6, 5.5, 12, 10.5, 2))
            .line([[10, 12.8], [14, 12.8]], 2.4)
            .strokes([[4, 20, 6, 16], [20, 20, 18, 16]], 1.4)
            .parts,
        sound_wood: draw(2300)
            .body(roundRect(2.5, 11, 19, 9, 3.5))
            .line([[6.5, 15.5], [17.5, 15.5]], 2.4)
            .line([[20.5, 2.5], [14.6, 7.4]], 2.2)
            .dot(12.6, 8.4, 2.4)
            .strokes([[7.6, 6.8, 6.4, 5.2], [6.6, 9.2, 4.6, 9.2]], 1.5)
            .parts,
        sound_retro: draw(2400)
            .body(roundRect(2, 7, 20, 11, 5.5))
            .strokes([[7.5, 10.3, 7.5, 14.7], [5.3, 12.5, 9.7, 12.5]], 2.2)
            .dot(15.4, 13.8, 1.5)
            .dot(18.2, 11.2, 1.5)
            .parts,
        sound_wind_chime: draw(2500)
            .strokes([[4.5, 4.5, 19.5, 4.5], [12, 4.5, 12, 2]])
            .strokes([[7, 4.5, 7, 7.5], [12, 4.5, 12, 7.5], [17, 4.5, 17, 7.5], [12, 19, 12, 20.5]], 1.3)
            .body(roundRect(5.6, 7.5, 2.8, 9, 1.2))
            .body(roundRect(10.6, 7.5, 2.8, 11.5, 1.2))
            .body(roundRect(15.6, 7.5, 2.8, 7.5, 1.2))
            .solid([[10.6, 20.5], [13.4, 20.5], [12, 22.5]])
            .parts,

        // Titles
        title_beginner: draw(3100)
            .line([[12, 20.5], [12, 11]])
            .body(path('M12 13.5 C12 9.9 9.4 7.7 5.4 7.7 C5.4 11.3 8 13.5 12 13.5 Z'))
            .solid(path('M12 11 C12 7.2 14.6 4.6 18.6 4.6 C18.6 8.4 16 11 12 11 Z'))
            .line([[6.5, 20.5], [17.5, 20.5]])
            .parts,
        title_night_owl: draw(3200)
            .body(path('M5.5 3.8 L9 7 L15 7 L18.5 3.8 L18.5 14 C18.5 17.6 15.6 20.5 12 20.5 C8.4 20.5 5.5 17.6 5.5 14 Z'))
            .outline(circle(9.2, 11.5, 2.5), 1.6)
            .outline(circle(14.8, 11.5, 2.5), 1.6)
            .dot(9.2, 11.5, 1)
            .dot(14.8, 11.5, 1)
            .solid([[11, 15.2], [13, 15.2], [12, 17]])
            .parts,
        title_early_bird: draw(3300)
            .body(path('M3.5 13.5 C3.5 9.3 6.7 6.1 11.3 6.1 C14.3 6.1 16.3 7.6 17.3 9.8 L21 11 L17.5 12.1 C17 15.9 13.9 18.5 10.1 18.5 C6.1 18.5 3.5 16.3 3.5 13.5 Z'))
            .solid(path('M7.5 12.5 C9.8 12.5 11.8 13.5 12.8 15.5 C10.1 16.2 8 15.1 7.5 12.5 Z'))
            .dot(14.8, 9.6, 1.1)
            .strokes([[9.5, 18.5, 9.5, 21.5], [12.5, 18.2, 12.5, 21.2]])
            .parts,
        title_cafe_warrior: draw(3400)
            .body(path('M4.5 10 L15.5 10 L15.5 14.5 C15.5 17.3 13.3 19.5 10.5 19.5 L9.5 19.5 C6.7 19.5 4.5 17.3 4.5 14.5 Z'))
            .line(path('M15.5 11.5 L16.8 11.5 C18.2 11.5 19.3 12.6 19.3 14 C19.3 15.4 18.2 16.5 16.8 16.5 L15.2 16.5'))
            .line([[3, 21.5], [17, 21.5]])
            .line([[11.4, 1.8], [8.6, 5.5], [11.4, 5.5], [9.4, 8.6]], 1.8)
            .parts,
        title_deadline_slayer: draw(3500)
            .body(roundRect(3, 5, 18, 16, 2.5))
            .strokes([[7.5, 3, 7.5, 7], [16.5, 3, 16.5, 7], [3, 10, 21, 10]])
            .strokes([[9, 12.8, 15, 18.2], [15, 12.8, 9, 18.2]], 2.6)
            .parts,
        title_focus_monk: draw(3600)
            .dot(12, 5.6, 2.5)
            .body(path('M7 18.5 C7 14.3 9.2 10.7 12 10.7 C14.8 10.7 17 14.3 17 18.5 Z'))
            .line(path('M3.5 20 C7 18 17 18 20.5 20'))
            .line([[8.6, 15.6], [12, 17.2], [15.4, 15.6]], 1.6)
            .parts,
        title_exam_survivor: draw(3700)
            .body([[12, 4], [22, 8.5], [12, 13], [2, 8.5]])
            .line(path('M6.5 10.8 L6.5 15 C6.5 16.6 9 18 12 18 C15 18 17.5 16.6 17.5 15 L17.5 10.8'))
            .line([[20, 9.2], [20, 14.5]], 1.6)
            .dot(20, 15.8, 1.5)
            .parts,
    };
}

export const SKETCH_ICON_PARTS: Readonly<Record<SketchIconName, SketchIconPart[]>> = build();
