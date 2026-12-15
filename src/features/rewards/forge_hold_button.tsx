import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { playSfx } from '../../sound/sfx_engine';
import { triggerHaptic } from '../../sound/haptic_hack';
import { SPRING_PRESS } from '../../ui/motion_presets';
import { MarkerFill } from '../../ui/sketch_marks';
import { PRESSED_SHADOW_OPACITY, SELECTED_SINK_RATIO, SHADOW_FADE, TACTILE_DEPTH } from '../../ui/tactile_button';
import tactile from '../../ui/tactile_button.module.css';
import styles from './forge.module.css';

// The forge's big accent key, held instead of tapped: it is drawn like a
// large TactileButton, sinks while held and fills left to right; hammer
// strikes land at even steps during the hold. Letting go early cancels.

interface ForgeHoldButtonProps
{
    label: string;
    aria_label: string;
    hold_ms: number;
    strikes: number;
    onStrike: (index: number) => void;
    onConfirm: () => void;
}

// Same depth as a large TactileButton; held, it stays part-way sunk
const DEPTH = TACTILE_DEPTH.lg;
const HELD_SINK = DEPTH * SELECTED_SINK_RATIO;

export function ForgeHoldButton(props: ForgeHoldButtonProps)
{
    const [is_holding, setIsHolding] = useState(false);
    const strike_timers = useRef<number[]>([]);

    function clearStrikes(): void
    {
        strike_timers.current.forEach((timer) => window.clearTimeout(timer));
        strike_timers.current = [];
    }

    useEffect(() => clearStrikes, []);

    function begin(): void
    {
        if (is_holding)
        {
            return;
        }
        setIsHolding(true);
        playSfx('press');
        triggerHaptic();
        const step_ms = props.hold_ms / props.strikes;
        for (let index = 0; index < props.strikes; index++)
        {
            strike_timers.current.push(window.setTimeout(() => props.onStrike(index), index * step_ms + step_ms * 0.5));
        }
    }

    function cancel(): void
    {
        if (!is_holding)
        {
            return;
        }
        clearStrikes();
        setIsHolding(false);
        playSfx('release');
    }

    function handleFillDone(): void
    {
        if (!is_holding)
        {
            return;
        }
        clearStrikes();
        setIsHolding(false);
        props.onConfirm();
    }

    const class_names = [tactile.button, tactile.accent, tactile.lg, tactile.full_width, styles.hold].join(' ');

    return (
        <div
            role="button"
            tabIndex={0}
            aria-label={props.aria_label}
            className={class_names}
            style={{ paddingBottom: DEPTH }}
            onPointerDown={begin}
            onPointerUp={cancel}
            onPointerLeave={cancel}
            onPointerCancel={cancel}
            onBlur={cancel}
            onContextMenu={(event) => event.preventDefault()}
            onKeyDown={(event) =>
            {
                if ((event.key === ' ' || event.key === 'Enter') && !event.repeat)
                {
                    event.preventDefault();
                    begin();
                }
            }}
            onKeyUp={(event) =>
            {
                if (event.key === ' ' || event.key === 'Enter')
                {
                    event.preventDefault();
                    cancel();
                }
            }}
        >
            <motion.span
                className={tactile.shadow}
                style={{ top: DEPTH }}
                animate={{ opacity: is_holding ? PRESSED_SHADOW_OPACITY : 1 }}
                transition={SHADOW_FADE}
            />
            <span className={`${tactile.base} sk-hatch-block`} style={{ top: DEPTH }} />
            <motion.span
                className={`${tactile.face} sk-frame sk-flat sk-marker ${styles.hold_face}`}
                animate={{ y: is_holding ? HELD_SINK : 0 }}
                transition={SPRING_PRESS}
            >
                <MarkerFill />
                <motion.span
                    className={styles.hold_fill}
                    initial={false}
                    animate={{ scaleX: is_holding ? 1 : 0 }}
                    transition={is_holding ? { duration: props.hold_ms / 1000, ease: 'linear' } : { duration: 0.2 }}
                    onAnimationComplete={handleFillDone}
                />
                <span className={styles.hold_label}>{props.label}</span>
            </motion.span>
        </div>
    );
}
