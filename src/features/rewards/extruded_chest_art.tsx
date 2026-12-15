import { CHEST_SHAPES, type ChestShape } from './chest_geometry';

// The 3D theme's chest (the sketch theme uses SketchChestArt): a wooden
// chest with a faceted barrel lid, gold straps, corners and rim, a side
// handle and a shield lock. The shapes come from chest_geometry.ts (computed
// once at module load); this only turns them into SVG. Flat fills only (no
// filters or gradients); animation is done by the parent.

interface ExtrudedChestArtProps
{
    size?: number;
}

function ChestShapeView(props: { shape: ChestShape })
{
    const shape = props.shape;
    switch (shape.kind)
    {
        case 'poly':
            return <polygon points={shape.points.map((point) => point.join(',')).join(' ')} fill={shape.fill} opacity={shape.opacity} />;
        case 'circle':
            return <circle cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.fill} opacity={shape.opacity} />;
        default:
            return <path d={shape.d} fill="none" stroke={shape.stroke} strokeWidth={shape.width} strokeLinecap="round" opacity={shape.opacity} />;
    }
}

export function ExtrudedChestArt(props: ExtrudedChestArtProps)
{
    const width = props.size ?? 200;
    return (
        <svg width={width} height={width * 0.9} viewBox="0 0 200 180" aria-hidden="true">
            {CHEST_SHAPES.map((shape, index) => <ChestShapeView key={index} shape={shape} />)}
        </svg>
    );
}
