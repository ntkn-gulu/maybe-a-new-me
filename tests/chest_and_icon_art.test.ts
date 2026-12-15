import { describe, expect, it } from 'vitest';
import { REWARD_CATALOG } from '../src/core/reward_catalog';
import { CHEST_SHAPES } from '../src/features/rewards/chest_geometry';
import { SKETCH_CHEST } from '../src/features/rewards/sketch_chest_geometry';
import { SKETCH_ICON_PARTS } from '../src/ui/sketch_icon_kit';

// Both chests share the opening effects' frame (viewBox 0 0 200 180)
const FRAME = { width: 200, height: 180 };
// Slots whose Collection picture is drawn per item
const GLYPH_SLOTS = new Set(['timer_skin', 'sound_pack', 'title']);

function pathNumbers(d: string): number[]
{
    return (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
}

describe('3D chest geometry', () =>
{
    it('keeps every polygon and circle inside the chest frame', () =>
    {
        for (const shape of CHEST_SHAPES)
        {
            if (shape.kind === 'poly')
            {
                for (const [x, y] of shape.points)
                {
                    expect(x).toBeGreaterThanOrEqual(0);
                    expect(x).toBeLessThanOrEqual(FRAME.width);
                    expect(y).toBeGreaterThanOrEqual(0);
                    expect(y).toBeLessThanOrEqual(FRAME.height);
                }
            }
            else if (shape.kind === 'circle')
            {
                expect(shape.cx - shape.r).toBeGreaterThanOrEqual(0);
                expect(shape.cy + shape.r).toBeLessThanOrEqual(FRAME.height);
            }
        }
    });
});

describe('sketch chest drawing', () =>
{
    it('has every layer, with finite numbers only', () =>
    {
        expect(SKETCH_CHEST.marker.length).toBeGreaterThan(10);
        for (const d of [SKETCH_CHEST.hatch, SKETCH_CHEST.ink, SKETCH_CHEST.seams, SKETCH_CHEST.dots, SKETCH_CHEST.shine])
        {
            const numbers = pathNumbers(d);
            expect(numbers.length).toBeGreaterThan(0);
            expect(numbers.every(Number.isFinite)).toBe(true);
        }
    });
});

describe('sketch icon kit', () =>
{
    it('draws every icon with at least one finite, non-empty part', () =>
    {
        for (const parts of Object.values(SKETCH_ICON_PARTS))
        {
            expect(parts.length).toBeGreaterThan(0);
            for (const part of parts)
            {
                const numbers = pathNumbers(part.d);
                expect(numbers.length).toBeGreaterThan(0);
                expect(numbers.every(Number.isFinite)).toBe(true);
            }
        }
    });

    it('has a hand-drawn picture for every timer skin, sound pack and title', () =>
    {
        const missing = REWARD_CATALOG
            .filter((item) => GLYPH_SLOTS.has(item.slot) && !(item.id in SKETCH_ICON_PARTS))
            .map((item) => item.id);
        expect(missing).toEqual([]);
    });
});
