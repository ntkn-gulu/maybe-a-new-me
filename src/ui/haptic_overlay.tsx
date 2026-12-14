import { useSettingsStore } from '../stores/settings_store';
import styles from './haptic_overlay.module.css';

// A real (but nearly invisible) iOS switch stretched over a tap area.
// iOS gives a haptic tick when the user's finger actually toggles a
// <input type="checkbox" switch>; clicking one from code does not work on
// newer iOS. So the finger lands on this switch, iOS buzzes, and the click
// still bubbles up to the parent's onClick as usual.
//
// The parent must be position: relative and must NOT be a <button>
// (use getPressableProps on a div instead).

// Safari 17.4+ on iOS renders <input type="checkbox" switch> as a native haptic switch.
// Desktop and Android do not benefit from it (Android uses navigator.vibrate) and rendering
// the checkbox overlay there causes a faint tint artifact and steals pointer focus.
const SWITCH_ATTRIBUTE = { switch: '' } as Record<string, string>;

const IS_IOS_TOUCH = typeof navigator !== 'undefined'
    && (/iPhone|iPad|iPod/.test(navigator.userAgent)
        || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

interface HapticOverlayProps
{
    is_disabled?: boolean;
}

export function HapticOverlay(props: HapticOverlayProps)
{
    const is_haptic_enabled = useSettingsStore((state) => state.is_haptic_enabled);
    if (!IS_IOS_TOUCH || !is_haptic_enabled || props.is_disabled)
    {
        return null;
    }
    return (
        <input
            type="checkbox"
            {...SWITCH_ATTRIBUTE}
            className={styles.overlay}
            tabIndex={-1}
            aria-hidden="true"
        />
    );
}
