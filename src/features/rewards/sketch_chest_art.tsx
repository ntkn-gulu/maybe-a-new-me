import { SKETCH_INK } from '../../ui/sketch_draw';
import { SKETCH_CHEST, SKETCH_CHEST_COLORS } from './sketch_chest_geometry';

// The sketch theme's treasure chest: the same wooden chest as the 3D theme,
// in marker and ink (like the flame). The path data comes from
// sketch_chest_geometry.ts (computed once from fixed seeds, no SVG filters);
// this only stacks the layers: marker color, pen hatching, a white shine,
// thin seams, the ink outlines, then the ink dots (rivets, keyhole).
// Floating and rattling are done by the parent, which moves the finished picture.

const VIEW_BOX = '0 0 200 180';

interface SketchChestArtProps
{
    size?: number;
}

export function SketchChestArt(props: SketchChestArtProps)
{
    const width = props.size ?? 200;
    return (
        <svg viewBox={VIEW_BOX} width={width} height={width * 0.9} style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
            {SKETCH_CHEST.marker.map((shape, index) => <path key={index} d={shape.d} fill={shape.color} />)}

            <g fill="none" stroke={SKETCH_INK} strokeLinecap="round" strokeLinejoin="round">
                <path d={SKETCH_CHEST.hatch} strokeWidth={1.2} opacity={0.55} />
                <path d={SKETCH_CHEST.shine} stroke={SKETCH_CHEST_COLORS.shine} strokeWidth={3.5} opacity={0.75} />
                <path d={SKETCH_CHEST.seams} strokeWidth={1.6} />
                <path d={SKETCH_CHEST.ink} strokeWidth={2.4} />
            </g>

            <path d={SKETCH_CHEST.dots} fill={SKETCH_INK} />
        </svg>
    );
}
