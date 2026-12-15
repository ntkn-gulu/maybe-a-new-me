import type { MotionValue } from 'motion/react';
import {
    SKETCH_INK,
    densifyPolygon,
    ellipsePoints,
    hatchLines,
    roundedRectPoints,
    sketchOutline,
    smoothPath,
    wobblePoints,
    type Point,
} from '../../ui/sketch_draw';
import { useDialMinutes } from './skin_dial';
import styles from './skin_dial.module.css';

// "Nixie" timer skin, sketch version: the same two glass tubes on a wooden
// base as the 3D skin, drawn in marker + ink. Pencil hatching darkens the
// glass, an unlit "8" stays faintly penciled behind each number, and the
// lit number is a wide orange marker stroke under a thin dark-orange pen
// line (the glow, without SVG filters). The wood is marker with hatching on
// its shaded edge. Geometry computed once; a minute change only swaps the
// two numerals. viewBox 0 0 200 200.

const TUBE_TOP = 26;
const TUBE_BOTTOM = 150;
const TUBE_WIDTH = 56;
const TUBE_CENTERS = [70, 130];
const DIGIT_BASELINE = 118;
const DIGIT_SIZE = 76;
const MARKER_SLIP = 'translate(4 3)';
const GLOW_MARKER = '#ffa14d';
const GLOW_PEN = '#c94a0c';
const WOOD_MARKER = '#c98a52';
const SOCKET_MARKER = '#a9a49d';
const PAPER = 'var(--tile-face, #fbf7ef)';

// ---------- Drawn once when the module loads ----------

// A tube: straight sides with a round dome on top
function tubePoints(center_x: number): Point[]
{
    const half = TUBE_WIDTH / 2;
    const dome = ellipsePoints(center_x, TUBE_TOP + half, half, half, 24)
        .filter(([, y]) => y <= TUBE_TOP + half + 0.01)
        .sort((a, b) => a[0] - b[0]);
    return [[center_x - half, TUBE_BOTTOM], ...dome, [center_x + half, TUBE_BOTTOM]];
}

const TUBES = TUBE_CENTERS.map((center_x, index) =>
{
    const points = tubePoints(center_x);
    return {
        center_x,
        fill: smoothPath(points, true),
        glass_hatch: hatchLines(points, { angle: 70, gap: 5.5, seed: 401 + index }),
        ink: sketchOutline(densifyPolygon(points, 8), 0.8, 405 + index, 3),
        shine: `M${center_x - 18} 138 C${center_x - 19.5} 110 ${center_x - 19.5} 80 ${center_x - 17} 56`,
    };
});

const BASE: Point[] = roundedRectPoints(14, 148, 172, 30, 10, 3);
const BASE_FILL = smoothPath(wobblePoints(densifyPolygon(BASE, 9), { amplitude: 1.2, seed: 411 }), true);
const BASE_INK = sketchOutline(densifyPolygon(BASE, 9), 0.9, 413, 3);
const BASE_HATCH = hatchLines(roundedRectPoints(18, 166, 164, 10, 4, 2), { angle: 30, gap: 4.4, seed: 415 });
const SOCKETS = [44, 104].map((x) => roundedRectPoints(x, 142, 52, 10, 3, 2));
const SOCKET_FILLS = SOCKETS.map((points, index) => smoothPath(wobblePoints(points, { amplitude: 0.5, seed: 421 + index }), true));
const SOCKET_INK = SOCKETS.map((points, index) => sketchOutline(densifyPolygon(points, 7), 0.5, 425 + index, 2)).join(' ');
const LAMP = smoothPath(wobblePoints(ellipsePoints(100, 163, 3.6, 3.6, 8), { amplitude: 0.4, seed: 431 }), true);
const LIGHT_SPILL = smoothPath(wobblePoints(ellipsePoints(100, 146, 78, 9, 24), { amplitude: 1.5, seed: 433 }), true);

const DIGIT_TEXT = {
    y: DIGIT_BASELINE,
    textAnchor: 'middle' as const,
    fontFamily: 'var(--font-display)',
    fontSize: DIGIT_SIZE,
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
};

interface SketchNixieDialProps
{
    sweep_degrees: MotionValue<number>;
}

export function SketchNixieDial(props: SketchNixieDialProps)
{
    const minutes = Math.min(Math.max(useDialMinutes(props.sweep_degrees), 0), 99);
    const digits = [Math.floor(minutes / 10), minutes % 10];

    return (
        <div className={styles.dial}>
            <svg viewBox="0 0 200 200" aria-hidden="true">
                <g strokeLinecap="round" strokeLinejoin="round">
                    {/* Warm light spilling onto the base, in orange marker */}
                    <path d={LIGHT_SPILL} fill={GLOW_MARKER} opacity="0.3" />

                    {TUBES.map((tube, index) => (
                        <g key={tube.center_x}>
                            {/* Paper glass darkened with pencil hatching */}
                            <path d={tube.fill} fill={PAPER} />
                            <path d={tube.glass_hatch} fill="none" stroke={SKETCH_INK} strokeWidth="1" opacity="0.28" />

                            {/* The unlit 8 behind, then the lit number: wide marker glow, thin pen core */}
                            <text {...DIGIT_TEXT} x={tube.center_x} stroke={SKETCH_INK} strokeWidth="1.2" opacity="0.18">8</text>
                            <text {...DIGIT_TEXT} x={tube.center_x} stroke={GLOW_MARKER} strokeWidth="9" opacity="0.6">{digits[index]}</text>
                            <text {...DIGIT_TEXT} x={tube.center_x} stroke={GLOW_PEN} strokeWidth="2.2">{digits[index]}</text>

                            {/* Glass: white marker highlight, ink outline */}
                            <path d={tube.shine} fill="none" stroke="#ffffff" strokeWidth="3.5" opacity="0.8" />
                            <path d={tube.ink} fill="none" stroke={SKETCH_INK} strokeWidth="2.4" />
                        </g>
                    ))}

                    {/* Metal sockets, then the wooden base: marker, hatching, ink */}
                    {SOCKET_FILLS.map((d) => <path key={d} d={d} transform={MARKER_SLIP} fill={SOCKET_MARKER} />)}
                    <path d={SOCKET_INK} fill="none" stroke={SKETCH_INK} strokeWidth="2" />
                    <path d={BASE_FILL} transform={MARKER_SLIP} fill={WOOD_MARKER} />
                    <path d={BASE_HATCH} fill="none" stroke={SKETCH_INK} strokeWidth="1.1" opacity="0.55" />
                    <path d={BASE_INK} fill="none" stroke={SKETCH_INK} strokeWidth="2.6" />
                    <path d={LAMP} fill={GLOW_MARKER} />
                    <path d={LAMP} fill="none" stroke={SKETCH_INK} strokeWidth="1.4" />
                </g>
            </svg>
        </div>
    );
}
