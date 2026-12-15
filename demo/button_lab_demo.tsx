import { StrictMode, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { motion } from 'motion/react';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '../src/styles/global.css';
import '../src/styles/palettes.css';
import { TactileButton, type TactileSize, type TactileVariant } from '../src/ui/tactile_button';
import { HeadphonesIcon } from '../src/ui/icons';
import { SPRING_PRESS } from '../src/ui/motion_presets';
import { playSfx } from '../src/sound/sfx_engine';
import './button_lab_demo.css';

// Stand-alone preview (not part of the app build): the same small screen
// drawn with three button styles side by side, so they can be pressed and
// compared on a phone before any change lands in the app.
//   A: the current TactileButton (the real component)
//   B: a thinner, quieter 3D key whose shadow tightens when pressed
//   C: no side at all, a soft lift that shrinks a little under the finger
// Open with the dev server at /demo/button_lab.html.

type LabStyle = 'current' | 'refined' | 'soft';

// Visible face height and side thickness per size, in px
const REFINED_FACE: Record<TactileSize, number> = { sm: 34, md: 42, lg: 50 };
const REFINED_DEPTH: Record<TactileSize, number> = { sm: 3, md: 4, lg: 5 };
const SOFT_FACE: Record<TactileSize, number> = { sm: 36, md: 44, lg: 52 };
const CURRENT_FACE: Record<TactileSize, number> = { sm: 40, md: 52, lg: 68 };
const CURRENT_DEPTH: Record<TactileSize, number> = { sm: 5, md: 7, lg: 10 };

// How much a soft button shrinks while held, and how far its shadow fades
const SOFT_PRESS_SCALE = 0.97;
const PRESSED_SHADOW_OPACITY = 0.35;

// How far a selected 3D key stays sunk, as a share of its depth
const SELECTED_SINK_RATIO = 0.6;

const TEXT = {
    title: 'Phòng thử nút',
    words: 'Cùng một màn hình, ba kiểu nút. Bấm thử từng cái (có tiếng), nhất là trên iPhone.',
    palette_paper: 'Giấy',
    palette_night: 'Đêm',
    styles: {
        current: { name: 'A · Hiện tại', words: 'Gờ dày, bóng to, chữ in hoa.' },
        refined: { name: 'B · 3D gọn', words: 'Vẫn là phím 3D nhưng mỏng, bóng ôm sát và co lại khi nhấn.' },
        soft: { name: 'C · Nhấn mềm', words: 'Không có gờ: nút nổi nhẹ, nhấn thì thu nhỏ và bóng tắt dần.' },
    },
    sounds: 'Âm thanh',
    min_25: '25 phút',
    min_50: '50 phút',
    open_all: 'Mở 3 rương một lần',
    close: 'Đóng',
    start: 'Bắt đầu',
    start_current: 'BẮT ĐẦU',
} as const;

interface LabButtonProps
{
    lab_style: LabStyle;
    variant?: TactileVariant;
    size?: TactileSize;
    is_selected?: boolean;
    is_full_width?: boolean;
    children: ReactNode;
}

// Visible height (face + side) for the caption under each button
function getVisibleHeight(lab_style: LabStyle, size: TactileSize): string
{
    if (lab_style === 'current')
    {
        return `${CURRENT_FACE[size]} + ${CURRENT_DEPTH[size]} = ${CURRENT_FACE[size] + CURRENT_DEPTH[size]}px`;
    }
    if (lab_style === 'refined')
    {
        return `${REFINED_FACE[size]} + ${REFINED_DEPTH[size]} = ${REFINED_FACE[size] + REFINED_DEPTH[size]}px`;
    }
    return `${SOFT_FACE[size]}px`;
}

function LabButton(props: LabButtonProps)
{
    const variant = props.variant ?? 'neutral';
    const size = props.size ?? 'md';
    const [is_pressed, setIsPressed] = useState(false);

    if (props.lab_style === 'current')
    {
        return (
            <TactileButton variant={variant} size={size} is_selected={props.is_selected} is_full_width={props.is_full_width}>
                {props.children}
            </TactileButton>
        );
    }

    function press(): void
    {
        setIsPressed(true);
        playSfx('press');
    }

    function release(): void
    {
        if (!is_pressed)
        {
            return;
        }
        setIsPressed(false);
        playSfx('release');
    }

    const is_refined = props.lab_style === 'refined';
    const depth = is_refined ? REFINED_DEPTH[size] : 0;
    const face_height = is_refined ? REFINED_FACE[size] : SOFT_FACE[size];

    let sink = 0;
    if (is_refined && is_pressed)
    {
        sink = depth;
    }
    else if (is_refined && props.is_selected)
    {
        sink = depth * SELECTED_SINK_RATIO;
    }

    // A selected soft button sits flat on the page (no lift, no shadow)
    let shadow_opacity = 1;
    if (is_pressed)
    {
        shadow_opacity = PRESSED_SHADOW_OPACITY;
    }
    else if (props.is_selected)
    {
        shadow_opacity = is_refined ? 0.6 : 0;
    }

    const class_names = [
        'lab_button',
        is_refined ? 'refined' : 'soft',
        variant,
        size,
        props.is_selected ? 'selected' : '',
        props.is_full_width ? 'full_width' : '',
    ].join(' ');

    return (
        <motion.div
            className={class_names}
            style={{ '--depth': `${depth}px`, '--face': `${face_height}px` } as CSSProperties}
            role="button"
            tabIndex={0}
            onPointerDown={press}
            onPointerUp={release}
            onPointerLeave={release}
            onPointerCancel={release}
            animate={{ scale: !is_refined && is_pressed ? SOFT_PRESS_SCALE : 1 }}
            transition={SPRING_PRESS}
        >
            <motion.span className="lab_shadow" animate={{ opacity: shadow_opacity }} transition={{ duration: 0.12 }} />
            {is_refined && <span className="lab_base" />}
            <motion.span className="lab_face" animate={{ y: sink }} transition={SPRING_PRESS}>
                {props.children}
                <motion.span className="lab_dim" animate={{ opacity: !is_refined && is_pressed ? 1 : 0 }} transition={{ duration: 0.08 }} />
            </motion.span>
        </motion.div>
    );
}

function Caption(props: { lab_style: LabStyle; size: TactileSize })
{
    return <p className="lab_caption">{props.size} · {getVisibleHeight(props.lab_style, props.size)}</p>;
}

// One phone-wide column: the same small screen in one button style
function PhoneColumn(props: { lab_style: LabStyle })
{
    const lab_style = props.lab_style;
    const [minutes, setMinutes] = useState(25);
    const info = TEXT.styles[lab_style];

    return (
        <section className="lab_phone">
            <h2 className="lab_name">{info.name}</h2>
            <p className="lab_words">{info.words}</p>

            <div className="lab_row lab_row_end">
                <span onClick={() => playSfx('tab')}>
                    <LabButton lab_style={lab_style} size="sm">
                        <HeadphonesIcon size={lab_style === 'current' ? 22 : 18} />
                        {TEXT.sounds}
                    </LabButton>
                </span>
            </div>
            <Caption lab_style={lab_style} size="sm" />

            <div className="lab_row lab_row_center">
                <span onClick={() => setMinutes(25)}>
                    <LabButton lab_style={lab_style} size="sm" is_selected={minutes === 25}>{TEXT.min_25}</LabButton>
                </span>
                <span onClick={() => setMinutes(50)}>
                    <LabButton lab_style={lab_style} size="sm" is_selected={minutes === 50}>{TEXT.min_50}</LabButton>
                </span>
            </div>

            <div className="lab_row lab_row_center">
                <LabButton lab_style={lab_style} variant="ink" size="md">{TEXT.open_all}</LabButton>
            </div>
            <Caption lab_style={lab_style} size="md" />

            <div className="lab_stack">
                <LabButton lab_style={lab_style} variant="accent" size="lg" is_full_width>
                    {lab_style === 'current' ? TEXT.start_current : TEXT.start}
                </LabButton>
                <Caption lab_style={lab_style} size="lg" />
                <LabButton lab_style={lab_style} size="md" is_full_width>{TEXT.close}</LabButton>
            </div>
        </section>
    );
}

function Demo()
{
    const [is_night, setIsNight] = useState(false);

    useEffect(() =>
    {
        if (is_night)
        {
            document.documentElement.dataset.palette = 'midnight';
        }
        else
        {
            delete document.documentElement.dataset.palette;
        }
    }, [is_night]);

    return (
        <main className="lab">
            <header className="lab_head">
                <h1>{TEXT.title}</h1>
                <p>{TEXT.words}</p>
                <div className="lab_toggle">
                    <button type="button" className={is_night ? '' : 'on'} onClick={() => setIsNight(false)}>{TEXT.palette_paper}</button>
                    <button type="button" className={is_night ? 'on' : ''} onClick={() => setIsNight(true)}>{TEXT.palette_night}</button>
                </div>
            </header>
            <div className="lab_columns">
                <PhoneColumn lab_style="current" />
                <PhoneColumn lab_style="refined" />
                <PhoneColumn lab_style="soft" />
            </div>
        </main>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Demo />
    </StrictMode>,
);
