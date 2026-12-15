// Geometry of the 3D theme's treasure chest, computed once at module load.
// A wooden chest in a 2.5D oblique view (depth goes up and to the right):
// a plank body, a barrel lid cut into flat facets (low-poly, like the flame),
// gold straps that follow the lid's curve, gold corners and base rim, rivets,
// a side handle and a shield lock. Flat shapes only: no filters or gradients.
// Pure data: no React, no DOM. Rendered by extruded_chest_art.tsx; the
// sketch theme's chest (sketch_chest_geometry.ts) is drawn on the same frame.

export type ChestPoint = [number, number];

export type ChestShape =
    | { kind: 'poly'; points: ChestPoint[]; fill: string; opacity?: number }
    | { kind: 'circle'; cx: number; cy: number; r: number; fill: string; opacity?: number }
    | { kind: 'line'; d: string; stroke: string; width: number; opacity?: number };

const COLORS = {
    wood_front: '#c97a3a',
    wood_side: '#9c5a27',
    wood_cap: '#8a4d20',
    wood_seam: '#6b3714',
    wood_lid: ['#c47536', '#d6884a', '#e39a58', '#d98f4e', '#c98242'],
    gold: '#ffc21a',
    gold_side: '#e0a000',
    gold_dark: '#b07800',
    gold_light: '#ffe58a',
    gold_lid: ['#f4b20c', '#ffc21a', '#ffd34d', '#ffc82e', '#f2b616'],
    keyhole: '#2b1709',
    shine: '#ffffff',
};

// Front face of the body and the depth of the chest
export const LEFT = 24;
export const RIGHT = 128;
export const BODY_TOP = 92;
export const BODY_BOTTOM = 160;
const DEPTH: ChestPoint = [48, -24];
const LID_HEIGHT = 40;
export const LID_FACETS = 5;

// Straps across the front and over the lid, and the gold edges at both ends
export const STRAPS: Array<[number, number]> = [[38, 50], [102, 114]];
export const END_TRIMS: Array<[number, number]> = [[LEFT, 30], [122, RIGHT]];

// A point on the chest: x along the front, d = depth (0 front .. 1 back), h = height above the body top
export function at(x: number, d: number, h: number): ChestPoint
{
    return [round(x + DEPTH[0] * d), round(BODY_TOP - h + DEPTH[1] * d)];
}

function round(value: number): number
{
    return Math.round(value * 10) / 10;
}

// The lid's cross-section: a half-ellipse from the front edge (d 0) over the top to the back (d 1)
export function profile(index: number, inset: number = 0): { d: number; h: number }
{
    const angle = (index / LID_FACETS) * Math.PI;
    const scale = 1 - inset;
    return { d: 0.5 - 0.5 * Math.cos(angle) * scale, h: Math.max(0, LID_HEIGHT * Math.sin(angle) * scale) };
}

// Facets that face the viewer; the ones sloping down to the back are hidden behind them
function isFacetVisible(index: number): boolean
{
    const a = profile(index);
    const b = profile(index + 1);
    return b.h - DEPTH[1] * b.d > a.h - DEPTH[1] * a.d;
}

export const VISIBLE_FACETS = Array.from({ length: LID_FACETS }, (_, index) => index).filter(isFacetVisible).reverse();

// A strip across the lid between x0 and x1 on facet `index`
export function lidStrip(index: number, x0: number, x1: number): ChestPoint[]
{
    const a = profile(index);
    const b = profile(index + 1);
    return [at(x0, a.d, a.h), at(x1, a.d, a.h), at(x1, b.d, b.h), at(x0, b.d, b.h)];
}

// A strip across the body front (y0..y1) and its continuation on the side face
export function bodyBand(y0: number, y1: number): { front: ChestPoint[]; side: ChestPoint[] }
{
    const h0 = BODY_TOP - y0;
    const h1 = BODY_TOP - y1;
    return {
        front: [[LEFT, y0], [RIGHT, y0], [RIGHT, y1], [LEFT, y1]],
        side: [at(RIGHT, 0, h0), at(RIGHT, 1, h0), at(RIGHT, 1, h1), at(RIGHT, 0, h1)],
    };
}

function buildChest(): ChestShape[]
{
    const shapes: ChestShape[] = [];
    const poly = (points: ChestPoint[], fill: string, opacity?: number): void =>
    {
        shapes.push({ kind: 'poly', points, fill, opacity });
    };
    const rivet = (x: number, y: number, r: number = 2): void =>
    {
        shapes.push({ kind: 'circle', cx: x, cy: y, r, fill: COLORS.gold_dark });
        shapes.push({ kind: 'circle', cx: x - r * 0.3, cy: y - r * 0.35, r: r * 0.42, fill: COLORS.gold_light });
    };
    const body_height = BODY_TOP - BODY_BOTTOM;     // negative: heights below the body top

    // ---------- Body ----------
    poly([[LEFT, BODY_TOP], [RIGHT, BODY_TOP], [RIGHT, BODY_BOTTOM], [LEFT, BODY_BOTTOM]], COLORS.wood_front);
    poly([at(RIGHT, 0, 0), at(RIGHT, 1, 0), at(RIGHT, 1, body_height), at(RIGHT, 0, body_height)], COLORS.wood_side);

    // Plank seams and a little wood grain
    for (const y of [114.5, 137])
    {
        const seam = bodyBand(y, y + 1.8);
        poly(seam.front, COLORS.wood_seam, 0.55);
        poly(seam.side, COLORS.wood_seam, 0.55);
    }
    for (const [x, y, w] of [[58, 104, 14], [86, 126, 10], [60, 148, 12], [92, 106, 6]])
    {
        shapes.push({ kind: 'line', d: `M${x} ${y}h${w}`, stroke: COLORS.wood_seam, width: 1.2, opacity: 0.3 });
    }

    // Shadow under the lid
    const lid_shadow = bodyBand(BODY_TOP, BODY_TOP + 6);
    poly(lid_shadow.front, COLORS.wood_seam, 0.35);
    poly(lid_shadow.side, COLORS.wood_seam, 0.35);

    // Side handle: a plate with a ring hanging from it
    const handle_plate = [at(RIGHT, 0.36, -16), at(RIGHT, 0.64, -16), at(RIGHT, 0.64, -24), at(RIGHT, 0.36, -24)];
    poly(handle_plate, COLORS.gold_side);
    const [ring_x0, ring_y0] = at(RIGHT, 0.41, -23);
    const [ring_x1, ring_y1] = at(RIGHT, 0.59, -23);
    shapes.push({ kind: 'line', d: `M${ring_x0} ${ring_y0}C${ring_x0} ${ring_y0 + 13} ${ring_x1} ${ring_y1 + 13} ${ring_x1} ${ring_y1}`, stroke: COLORS.gold_dark, width: 3 });
    const [plate_x, plate_y] = at(RIGHT, 0.5, -20);
    rivet(plate_x - 3.5, plate_y + 1.8, 1.3);
    rivet(plate_x + 3.5, plate_y - 1.8, 1.3);

    // Base rim and the gold corners down the front edges and the side's back edge
    const rim = bodyBand(BODY_BOTTOM - 7, BODY_BOTTOM);
    poly(rim.front, COLORS.gold);
    poly(rim.side, COLORS.gold_side);
    for (const [x0, x1] of END_TRIMS)
    {
        poly([[x0, BODY_TOP], [x1, BODY_TOP], [x1, BODY_BOTTOM], [x0, BODY_BOTTOM]], COLORS.gold);
    }
    poly([at(RIGHT, 0, 0), at(RIGHT, 0.13, 0), at(RIGHT, 0.13, body_height), at(RIGHT, 0, body_height)], COLORS.gold_side);
    poly([at(RIGHT, 0.87, 0), at(RIGHT, 1, 0), at(RIGHT, 1, body_height), at(RIGHT, 0.87, body_height)], COLORS.gold_side);

    // Straps down the front, with rivets
    for (const [x0, x1] of STRAPS)
    {
        poly([[x0, BODY_TOP], [x1, BODY_TOP], [x1, BODY_BOTTOM - 7], [x0, BODY_BOTTOM - 7]], COLORS.gold);
        poly([[x0, BODY_TOP], [x0 + 2, BODY_TOP], [x0 + 2, BODY_BOTTOM - 7], [x0, BODY_BOTTOM - 7]], COLORS.gold_light, 0.7);
        for (const y of [103, 126, 145])
        {
            rivet((x0 + x1) / 2, y);
        }
    }
    for (const x of [27, 125])
    {
        rivet(x, 103, 1.6);
        rivet(x, 145, 1.6);
    }

    // ---------- Lid (back facets first, so the front ones cover them) ----------
    for (const index of VISIBLE_FACETS)
    {
        poly(lidStrip(index, LEFT, RIGHT), COLORS.wood_lid[index]);
    }
    // Seams between the lid planks
    for (const index of VISIBLE_FACETS.filter((facet) => facet > 0))
    {
        const { d, h } = profile(index);
        const [x0, y0] = at(LEFT + 1.5, d, h);
        const [x1, y1] = at(RIGHT - 1.5, d, h);
        shapes.push({ kind: 'line', d: `M${x0} ${y0}L${x1} ${y1}`, stroke: COLORS.wood_seam, width: 1.3, opacity: 0.45 });
    }

    // End cap of the barrel lid, with a gold edge along its curve
    const cap_outer = Array.from({ length: LID_FACETS + 1 }, (_, index) => profile(index));
    poly(cap_outer.map(({ d, h }) => at(RIGHT, d, h)), COLORS.wood_cap);
    const cap_inner = Array.from({ length: LID_FACETS + 1 }, (_, index) => profile(index, 0.11));
    poly([...cap_outer.map(({ d, h }) => at(RIGHT, d, h)), ...cap_inner.reverse().map(({ d, h }) => at(RIGHT, d, h))], COLORS.gold_side);

    // Gold straps and end trims over the lid, shaded facet by facet
    for (const [x0, x1] of [...STRAPS, ...END_TRIMS])
    {
        for (const index of VISIBLE_FACETS)
        {
            poly(lidStrip(index, x0, x1), COLORS.gold_lid[index]);
        }
    }
    for (const [x0, x1] of STRAPS)
    {
        for (const index of VISIBLE_FACETS)
        {
            const a = profile(index);
            const b = profile(index + 1);
            const [x, y] = at((x0 + x1) / 2, (a.d + b.d) / 2, (a.h + b.h) / 2);
            rivet(x, y, 1.7);
        }
    }

    // Gold lip along the bottom of the lid (front and side)
    poly([[LEFT, BODY_TOP - 5], [RIGHT, BODY_TOP - 5], [RIGHT, BODY_TOP], [LEFT, BODY_TOP]], COLORS.gold);
    poly([at(RIGHT, 0, 5), at(RIGHT, 1, 5), at(RIGHT, 1, 0), at(RIGHT, 0, 0)], COLORS.gold_side);
    poly([[LEFT, BODY_TOP - 5], [RIGHT, BODY_TOP - 5], [RIGHT, BODY_TOP - 3.8], [LEFT, BODY_TOP - 3.8]], COLORS.gold_light, 0.8);

    // Light on the top facet's front edge, and a glint
    const top = profile(2);
    poly([at(LEFT + 8, top.d, top.h), at(RIGHT - 8, top.d, top.h), at(RIGHT - 8, top.d, top.h - 1.6), at(LEFT + 8, top.d, top.h - 1.6)], COLORS.shine, 0.35);

    // ---------- Lock: hasp from the lid onto a shield plate, keyhole ----------
    const cx = (LEFT + RIGHT) / 2;
    poly([[cx - 6, 74], [cx + 6, 74], [cx + 6, 90], [cx - 6, 90]], COLORS.gold_dark);
    poly([[cx - 6, 74], [cx + 5, 74], [cx + 5, 88], [cx - 6, 88]], COLORS.gold);
    const shield: ChestPoint[] = [[cx - 13, 84], [cx + 13, 84], [cx + 13, 103], [cx, 113], [cx - 13, 103]];
    poly(shield.map(([x, y]) => [x + 2, y + 2.5]), COLORS.gold_dark);
    poly(shield, COLORS.gold);
    poly([[cx - 13, 84], [cx + 13, 84], [cx + 13, 86.5], [cx - 13, 86.5]], COLORS.gold_light, 0.9);
    shapes.push({ kind: 'circle', cx, cy: 94.5, r: 3.6, fill: COLORS.keyhole });
    poly([[cx - 1.8, 96], [cx + 1.8, 96], [cx + 2.8, 104], [cx - 2.8, 104]], COLORS.keyhole);
    rivet(cx - 8.5, 89, 1.5);
    rivet(cx + 8.5, 89, 1.5);

    // Four-point glint on the lid
    shapes.push({
        kind: 'poly',
        points: [[98, 40], [98.9, 43.1], [102, 44], [98.9, 44.9], [98, 48], [97.1, 44.9], [94, 44], [97.1, 43.1]],
        fill: COLORS.shine,
        opacity: 0.9,
    });
    return shapes;
}

export const CHEST_SHAPES: readonly ChestShape[] = buildChest();
