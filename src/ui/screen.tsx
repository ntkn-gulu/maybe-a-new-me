import type { ReactNode } from 'react';
import styles from './screen.module.css';

// Common page frame: safe-area padding, mono kicker + big display title,
// scrollable body that leaves room for the floating tab bar.

interface ScreenProps
{
    kicker?: string;        // small mono label above the title
    title?: string;         // big condensed uppercase title
    action?: ReactNode;     // optional shortcut button aligned to the header's right edge
    align?: 'left' | 'center';
    onKickerTap?: () => void;
    children: ReactNode;
}

export function Screen(props: ScreenProps)
{
    const align = props.align ?? 'left';
    return (
        <section className={styles.screen}>
            {(props.kicker || props.title || props.action) && (
                <header className={align === 'center' ? `${styles.header} ${styles.center}` : styles.header}>
                    <div className={props.action ? styles.header_row : styles.header_text}>
                        <div className={styles.header_text}>
                            {props.kicker && <span className="mono_label" onClick={props.onKickerTap}>{props.kicker}</span>}
                            {props.title && <h1 className={styles.title}>{props.title}</h1>}
                        </div>
                        {props.action && <div className={styles.header_action}>{props.action}</div>}
                    </div>
                </header>
            )}
            <div className={styles.body}>{props.children}</div>
        </section>
    );
}
