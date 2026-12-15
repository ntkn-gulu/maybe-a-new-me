import { motion, useTransform, type MotionValue } from 'motion/react';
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
import { arcPath, useDialMinutes } from './skin_dial';
import styles from './skin_dial.module.css';

// "Neon" timer skin, sketch version: the same neon sign as the 3D skin, drawn
// on a board colored in with dark marker and outlined in ink. The tube is a
// faint double pencil line; the lit part from 12 o'clock to the session
// length is wide pink marker with a thin pale pen core, and the minutes are
// cyan marker under a pale pen line (the glow, without SVG filters).
// Static lines are computed once; only the lit arc follows the dial.
// viewBox 0 0 200 200.

const CENTER = 100;
const RING_RADIUS = 66;
const MARKER_SLIP = 'translate(4 3)';
const BOARD_MARKER = '#2b2236';
const PINK = '#ff4fae';
const PINK_CORE = '#ffe0f0';
const CYAN = '#4de8f5';
const CYAN_CORE = '#e8feff';

// ---------- Drawn once when the module loads ----------

const BOARD: Point[] = roundedRectPoints(6, 6, 188, 180, 30, 5);
const BOARD_SHADOW = hatchLines(BOARD.map(([x, y]) => [x + 5, y + 7] as Point), { angle: 45, gap: 4.5, seed: 501 });
const BOARD_FILL = smoothPath(wobblePoints(densifyPolygon(BOARD, 9), { amplitude: 1.4, seed: 503 }), true);
const BOARD_INK = sketchOutline(densifyPolygon(BOARD, 9), 1, 505, 3);
const BOARD_SHINE = 'M34 13 C70 11.5 130 12.5 166 13.5';

// The unlit glass tube: two faint pencil rings, a little apart
const TUBE_RINGS = [RING_RADIUS - 2.5, RING_RADIUS + 2.5]
    .map((radius, index) => sketchOutline(ellipsePoints(CENTER, CENTER - 4, radius, radius, 36), 0.7, 511 + index, 2))
    .join(' ');

// Screws: a small pale disc with a slot
const SCREWS = [[24, 24], [176, 24], [24, 168], [176, 168]].map(([x, y], index) => ({
    disc: smoothPath(wobblePoints(ellipsePoints(x, y, 4, 4, 8), { amplitude: 0.4, seed: 521 + index }), true),
    slot: `M${x - 2.4} ${y + 1.2}L${x + 2.4} ${y - 1.2}`,
}));

const NUMBER_TEXT = {
    x: CENTER,
    y: 112,
    textAnchor: 'middle' as const,
    fontFamily: 'var(--font-display)',
    fontSize: 60,
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
};

interface SketchNeonDialProps
{
    sweep_degrees: MotionValue<number>;
}

export function SketchNeonDial(props: SketchNeonDialProps)
{
    const minutes = Math.min(Math.max(useDialMinutes(props.sweep_degrees), 0), 99);
    const arc_d = useTransform(props.sweep_degrees, (degrees) => arcPath(CENTER, RING_RADIUS, degrees));

    return (
        <div className={styles.dial}>
            <svg viewBox="0 0 200 200" aria-hidden="true">
                <g strokeLinecap="round" strokeLinejoin="round">
                    {/* Board: hatched shadow, dark marker, a pale edge, ink */}
                    <path d={BOARD_SHADOW} fill="none" stroke={SKETCH_INK} strokeWidth="1.1" opacity="0.45" />
                    <path d={BOARD_FILL} transform={MARKER_SLIP} fill={BOARD_MARKER} />
                    <path d={BOARD_SHINE} fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.25" />
                    <path d={BOARD_INK} fill="none" stroke={SKETCH_INK} strokeWidth="2.6" />
                    {SCREWS.map((screw) => (
                        <g key={screw.slot}>
                            <path d={screw.disc} fill="#5d4f70" />
                            <path d={screw.slot} stroke="#1a1422" strokeWidth="1.2" />
                        </g>
                    ))}

                    {/* The unlit tube */}
                    <path d={TUBE_RINGS} fill="none" stroke={PINK} strokeWidth="1.2" opacity="0.35" />

                    {/* The lit part: wide pink marker, pale pen core */}
                    <g transform="translate(0 -4)">
                        <motion.path d={arc_d} fill="none" stroke={PINK} strokeWidth="11" opacity="0.35" />
                        <motion.path d={arc_d} fill="none" stroke={PINK} strokeWidth="5.5" opacity="0.9" />
                        <motion.path d={arc_d} fill="none" stroke={PINK_CORE} strokeWidth="1.8" />
                    </g>
                </g>

                {/* Minutes in cyan marker with a pale pen core */}
                <g transform="translate(0 -4)">
                    <text {...NUMBER_TEXT} stroke={CYAN} strokeWidth="8" opacity="0.4">{minutes}</text>
                    <text {...NUMBER_TEXT} stroke={CYAN} strokeWidth="3.6" opacity="0.9">{minutes}</text>
                    <text {...NUMBER_TEXT} stroke={CYAN_CORE} strokeWidth="1.3">{minutes}</text>
                    <text x={CENTER} y="140" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="14" letterSpacing="3" fill={CYAN} opacity="0.85">MIN</text>
                </g>
            </svg>
        </div>
    );
}
