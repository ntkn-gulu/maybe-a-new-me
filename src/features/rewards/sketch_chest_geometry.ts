import { densifyPolygon, hatchLines, sketchOutline, smoothPath, wobblePoints, type Point } from '../../ui/sketch_draw';
import { at, bodyBand, BODY_BOTTOM, BODY_TOP, END_TRIMS, LEFT, LID_FACETS, lidStrip, profile, RIGHT, STRAPS, VISIBLE_FACETS } from './chest_geometry';

// The sketch theme's treasure chest: the same wooden chest as the 3D theme
// (chest_geometry.ts gives the frame: plank body, faceted barrel lid, gold
// straps, corners, rim, shield lock, side handle), drawn in marker and ink:
// marker color that slips a little past the lines, pen hatching on the faces
// that turn away from the light, wobbly ink outlines, thin ink plank seams.
// Plain path data made once from fixed seeds (no SVG filters).
// Pure data: no React, no DOM. Rendered by sketch_chest_art.tsx.

const MARKER_SLIP: Point = [3.5, 2.5];   // the marker color lands a little down-right of the ink
const EDGE_STEP = 8;                     // densify edges so the wobble bends them, corners stay sharp

const COLORS = {
    wood_front: '#d98a48',
    wood_side: '#b8692f',
    wood_cap: '#a65a26',
    wood_lid: ['#d98a48', '#e59d5a', '#f0b06c', '#e59d5a', '#d98a48'],
    gold: '#ffc21a',
    gold_side: '#f0a800',
    shine: '#ffffff',
};

export interface SketchChestDrawing
{
    marker: Array<{ d: string; color: string }>;
    hatch: string;                // pen hatching on the shaded faces
    ink: string;                  // main outlines
    seams: string;                // thin lines: planks, wood grain, the handle
    dots: string;                 // rivets and the keyhole, filled with ink
    shine: string;                // a white marker line on the lit lid edge
}

function markerShape(points: Point[], seed: number): string
{
    const slipped = points.map(([x, y]) => [x + MARKER_SLIP[0], y + MARKER_SLIP[1]] as Point);
    return smoothPath(wobblePoints(densifyPolygon(slipped, EDGE_STEP), { amplitude: 1.3, seed }), true);
}

function inkOutline(points: Point[], seed: number): string
{
    return sketchOutline(densifyPolygon(points, EDGE_STEP), 0.9, seed, 2);
}

// An open pen line through the points
function penLine(points: Point[], seed: number, amplitude: number = 0.6): string
{
    const dense: Point[] = [];
    points.forEach((point, index) =>
    {
        const next = points[index + 1];
        if (!next)
        {
            dense.push(point);
            return;
        }
        const count = Math.max(1, Math.round(Math.hypot(next[0] - point[0], next[1] - point[1]) / EDGE_STEP));
        for (let part = 0; part < count; part++)
        {
            const t = part / count;
            dense.push([point[0] + (next[0] - point[0]) * t, point[1] + (next[1] - point[1]) * t]);
        }
    });
    return smoothPath(wobblePoints(dense, { amplitude, seed, is_closed: false }), false);
}

function dot(cx: number, cy: number, r: number): string
{
    return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
}

// The visible part of the lid between x0 and x1, as one shape (all the front-facing facets)
function lidSpan(x0: number, x1: number): Point[]
{
    const last = Math.max(...VISIBLE_FACETS) + 1;
    const indices = Array.from({ length: last + 1 }, (_, index) => index);
    return [
        ...indices.map((index) => { const { d, h } = profile(index); return at(x0, d, h); }),
        ...[...indices].reverse().map((index) => { const { d, h } = profile(index); return at(x1, d, h); }),
    ];
}

function rect(x0: number, y0: number, x1: number, y1: number): Point[]
{
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

function buildDrawing(): SketchChestDrawing
{
    let seed = 200;
    const next = (): number => (seed += 11);
    const marker: SketchChestDrawing['marker'] = [];
    const outlines: Point[][] = [];
    const hatch: string[] = [];
    const seams: string[] = [];
    const dots: string[] = [];
    const color = (points: Point[], fill: string): void =>
    {
        marker.push({ d: markerShape(points, next()), color: fill });
    };
    const shade = (points: Point[], angle: number = 60): void =>
    {
        hatch.push(hatchLines(points, { angle, gap: 4.4, seed: next() }));
    };
    const body_height = BODY_TOP - BODY_BOTTOM;

    // ---------- Body ----------
    const front = rect(LEFT, BODY_TOP, RIGHT, BODY_BOTTOM);
    const side = [at(RIGHT, 0, 0), at(RIGHT, 1, 0), at(RIGHT, 1, body_height), at(RIGHT, 0, body_height)];
    color(front, COLORS.wood_front);
    color(side, COLORS.wood_side);
    shade(side);
    outlines.push(front, side);

    // Plank seams on the front and side, and a little wood grain
    for (const y of [115, 137.5])
    {
        const band = bodyBand(y, y);
        seams.push(penLine([band.front[0], band.front[1]], next()), penLine([band.side[0], band.side[1]], next()));
    }
    for (const [x, y, w] of [[58, 104, 13], [86, 126, 10], [62, 148, 12]])
    {
        seams.push(penLine([[x, y], [x + w, y + 0.5]], next(), 0.4));
    }

    // Base rim and gold corners
    const rim = bodyBand(BODY_BOTTOM - 7, BODY_BOTTOM);
    color(rim.front, COLORS.gold);
    color(rim.side, COLORS.gold_side);
    outlines.push(rim.front, rim.side);
    for (const [x0, x1] of END_TRIMS)
    {
        color(rect(x0, BODY_TOP, x1, BODY_BOTTOM - 7), COLORS.gold);
    }

    // Straps with rivets
    for (const [x0, x1] of STRAPS)
    {
        const strap = rect(x0, BODY_TOP, x1, BODY_BOTTOM - 7);
        color(strap, COLORS.gold);
        outlines.push(strap);
        for (const y of [103, 126, 145])
        {
            dots.push(dot((x0 + x1) / 2, y, 1.7));
        }
    }

    // Side handle: a plate and a ring
    const plate = [at(RIGHT, 0.36, -16), at(RIGHT, 0.64, -16), at(RIGHT, 0.64, -24), at(RIGHT, 0.36, -24)];
    color(plate, COLORS.gold_side);
    outlines.push(plate);
    const [ring_x0, ring_y0] = at(RIGHT, 0.41, -23);
    const [ring_x1, ring_y1] = at(RIGHT, 0.59, -23);
    seams.push(`M${ring_x0} ${ring_y0}C${ring_x0 - 0.5} ${ring_y0 + 13.5} ${ring_x1 + 0.5} ${ring_y1 + 12.5} ${ring_x1} ${ring_y1}`);

    // ---------- Lid ----------
    for (const index of VISIBLE_FACETS)
    {
        color(lidStrip(index, LEFT, RIGHT), COLORS.wood_lid[index]);
    }
    outlines.push(lidSpan(LEFT, RIGHT));
    for (const index of VISIBLE_FACETS.filter((facet) => facet > 0))
    {
        const { d, h } = profile(index);
        seams.push(penLine([at(LEFT + 2, d, h), at(RIGHT - 2, d, h)], next(), 0.4));
    }

    const cap = Array.from({ length: LID_FACETS + 1 }, (_, index) => profile(index)).map(({ d, h }) => at(RIGHT, d, h));
    color(cap, COLORS.wood_cap);
    shade(cap);
    outlines.push(cap);

    for (const [x0, x1] of [...STRAPS, ...END_TRIMS])
    {
        color(lidSpan(x0, x1), COLORS.gold);
    }
    for (const [x0, x1] of STRAPS)
    {
        outlines.push(lidSpan(x0, x1));
    }
    for (const [x0, x1] of STRAPS)
    {
        for (const index of VISIBLE_FACETS)
        {
            const a = profile(index);
            const b = profile(index + 1);
            const [x, y] = at((x0 + x1) / 2, (a.d + b.d) / 2, (a.h + b.h) / 2);
            dots.push(dot(x, y, 1.6));
        }
    }

    // Gold lip along the bottom of the lid
    const lip_front = rect(LEFT, BODY_TOP - 5, RIGHT, BODY_TOP);
    const lip_side = [at(RIGHT, 0, 5), at(RIGHT, 1, 5), at(RIGHT, 1, 0), at(RIGHT, 0, 0)];
    color(lip_front, COLORS.gold);
    color(lip_side, COLORS.gold_side);
    outlines.push(lip_front);

    // ---------- Lock ----------
    const cx = (LEFT + RIGHT) / 2;
    const hasp = rect(cx - 6, 74, cx + 6, 86);
    const shield: Point[] = [[cx - 13, 84], [cx + 13, 84], [cx + 13, 103], [cx, 113], [cx - 13, 103]];
    color(hasp, COLORS.gold);
    color(shield, COLORS.gold);
    outlines.push(shield);
    seams.push(penLine([[cx - 6, 84], [cx - 6, 74], [cx + 6, 74], [cx + 6, 84]], next(), 0.3));
    dots.push(dot(cx, 94.5, 3.6), dot(cx - 8.5, 89, 1.4), dot(cx + 8.5, 89, 1.4));
    dots.push(`M${cx - 1.8} 96L${cx + 1.8} 96L${cx + 2.8} 104L${cx - 2.8} 104Z`);

    // Light on the top facet's front edge
    const top = profile(2);
    const [shine_x0, shine_y0] = at(LEFT + 60, top.d, top.h - 1.5);
    const [shine_x1, shine_y1] = at(RIGHT - 10, top.d, top.h - 1.5);

    return {
        marker,
        hatch: hatch.join(''),
        ink: outlines.map((points) => inkOutline(points, next())).join(' '),
        seams: seams.join(' '),
        dots: dots.join(''),
        shine: `M${shine_x0} ${shine_y0}L${shine_x1} ${shine_y1}`,
    };
}

export const SKETCH_CHEST: SketchChestDrawing = buildDrawing();
export const SKETCH_CHEST_COLORS = COLORS;
