import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import type { RewardItem } from '../../core/reward_catalog';
import { FORGE_SHARDS_PER_SESSION, SHARD_COST } from '../../core/reward_config';
import { TactileButton } from '../../ui/tactile_button';
import { getPressableProps } from '../../ui/pressable';
import { playSfx } from '../../sound/sfx_engine';
import { SPRING_POP } from '../../ui/motion_presets';
import { useT } from '../../i18n/use_t';
import { itemNameKey } from '../../i18n/strings';
import { useArtStyle } from '../../stores/active_theme';
import { useForgeTarget, useInventoryStore } from '../../stores/inventory_store';
import { ItemPreview } from './item_preview';
import { SparkBurst } from './chest_opening_effects';
import { ForgeHoldButton } from './forge_hold_button';
import styles from './forge.module.css';

// The forge card on the Rewards tab. Empty: a cold forge asking for a pick.
// With a pick: the item as a faint blueprint that fills with color from the
// bottom up as Flame Shards come in, a bar of ten segments and about how many
// sessions are left. Once the shards cover the cost: a breathing rarity ring
// and a hold-to-forge key; each hammer strike shakes the item and throws sparks.
// The fill is two opposite translations inside an overflow box (transform
// only, no clip-path), so the item art is never repainted while it moves.

// Hold length and hammer strikes of the forge key
const FORGE_HOLD_MS = 1500;
const FORGE_STRIKES = 3;
// Segments in the progress bar (each one is a tenth of the cost)
const FORGE_SEGMENTS = 10;
// Item picture size on the card (px)
const FORGE_ART_SIZE = 76;
// How long a "+n" shard gain floats over the item
const GAIN_FLOAT_SECONDS = 1.1;

const FILL_SPRING = { type: 'spring', stiffness: 140, damping: 22 } as const;

interface ForgeCardProps
{
    tier_index: number;                 // the player's flame tier, for flame items
    onPick: () => void;
    onForged: (item: RewardItem) => void;
}

export function ForgeCard(props: ForgeCardProps)
{
    const t = useT();
    const target = useForgeTarget();
    if (!target)
    {
        return (
            <div className={`${styles.card} sk-frame`}>
                <span className="mono_label">{t('forge_kicker')}</span>
                <div className={styles.empty_row}>
                    <span className={styles.anvil} aria-hidden="true">
                        <AnvilGlyph />
                    </span>
                    <div>
                        <h3 className={styles.empty_title}>{t('forge_empty_title')}</h3>
                        <p className={styles.empty_words}>{t('forge_empty_words')}</p>
                    </div>
                </div>
                <TactileButton size="md" variant="ink" is_full_width onClick={props.onPick}>{t('forge_pick')}</TactileButton>
            </div>
        );
    }
    return <ForgeProgress target={target} tier_index={props.tier_index} onPick={props.onPick} onForged={props.onForged} />;
}

interface ForgeProgressProps extends ForgeCardProps
{
    target: RewardItem;
}

interface ShardGain
{
    key: number;
    amount: number;
}

function ForgeProgress(props: ForgeProgressProps)
{
    const t = useT();
    const is_sketch = useArtStyle() === 'sketch';
    const shards = useInventoryStore((state) => state.shards);
    const forge = useInventoryStore((state) => state.forge);
    const art_controls = useAnimationControls();
    const [strike_seed, setStrikeSeed] = useState(0);
    const [gain, setGain] = useState<ShardGain | null>(null);
    const previous_shards = useRef(shards);

    // Shards that arrive while the card is on screen float up as "+n"
    useEffect(() =>
    {
        const added = shards - previous_shards.current;
        previous_shards.current = shards;
        if (added > 0)
        {
            setGain({ key: Date.now(), amount: added });
        }
    }, [shards]);

    const item = props.target;
    const name = t(itemNameKey(item.id));
    const cost = SHARD_COST[item.rarity] ?? 0;
    const ratio = cost > 0 ? Math.min(1, shards / cost) : 0;
    const is_ready = shards >= cost;
    const lit_segments = Math.floor(ratio * FORGE_SEGMENTS);
    const sessions_left = Math.ceil(Math.max(0, cost - shards) / FORGE_SHARDS_PER_SESSION);

    function strike(): void
    {
        playSfx('crack');
        setStrikeSeed((seed) => seed + 1);
        void art_controls.start({
            rotate: [0, -7, 5, 0],
            y: [0, 4, 0],
            transition: { duration: 0.24 },
        });
    }

    function confirmForge(): void
    {
        const result = forge();
        if (result.ok)
        {
            playSfx('burst');
            props.onForged(item);
        }
    }

    return (
        <div className={`${styles.card} ${styles[item.rarity]} sk-frame`}>
            {is_ready && <span className={styles.ready_ring} aria-hidden="true" />}

            <div className={styles.head}>
                <span className="mono_label">{t('forge_kicker')}</span>
                <span {...getPressableProps(props.onPick)} className={styles.change}>{t('forge_change')}</span>
            </div>

            <div className={styles.body}>
                <motion.div className={styles.art} animate={art_controls}>
                    <ForgeFill item={item} ratio={ratio} tier_index={props.tier_index} />
                    {strike_seed > 0 && <SparkBurst key={strike_seed} rarity={item.rarity} seed={strike_seed * 7} is_sketch={is_sketch} />}
                    <AnimatePresence>
                        {gain && (
                            <motion.span
                                key={gain.key}
                                className={styles.gain}
                                initial={{ y: 6, opacity: 0, scale: 0.6 }}
                                animate={{ y: -34, opacity: [0, 1, 1, 0], scale: 1 }}
                                transition={{ duration: GAIN_FLOAT_SECONDS, ease: 'easeOut' }}
                            >
                                +{gain.amount}
                            </motion.span>
                        )}
                    </AnimatePresence>
                </motion.div>

                <div className={styles.info}>
                    <span className={styles.rarity}>{t(`rarity_${item.rarity}`)}</span>
                    <h3 className={styles.name}>{name}</h3>
                    <div className={styles.segments} aria-hidden="true">
                        {Array.from({ length: FORGE_SEGMENTS }, (_, index) => (index < lit_segments
                            ? (
                                <motion.span
                                    key={`lit_${index}`}
                                    className={`${styles.segment} ${styles.segment_lit}`}
                                    initial={{ scaleY: 0.3 }}
                                    animate={{ scaleY: 1 }}
                                    transition={{ ...SPRING_POP, delay: index * 0.02 }}
                                />
                            )
                            : <span key={`off_${index}`} className={styles.segment} />))}
                    </div>
                    <motion.span
                        key={shards}
                        className={styles.count}
                        initial={{ scale: 1.18 }}
                        animate={{ scale: 1 }}
                        transition={SPRING_POP}
                    >
                        {t('forge_progress', { n: Math.min(shards, cost), cost })}
                    </motion.span>
                </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
                {is_ready
                    ? (
                        <motion.div
                            key="ready"
                            initial={{ y: 10, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={SPRING_POP}
                        >
                            <p className={`${styles.words} ${styles.words_ready}`}>{t('forge_ready')}</p>
                            <ForgeHoldButton
                                label={t('forge_hold')}
                                aria_label={t('forge_hold_label', { name })}
                                hold_ms={FORGE_HOLD_MS}
                                strikes={FORGE_STRIKES}
                                onStrike={strike}
                                onConfirm={confirmForge}
                            />
                        </motion.div>
                    )
                    : (
                        <motion.p
                            key="progress"
                            className={styles.words}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            {t('forge_sessions_left', { n: sessions_left })}
                        </motion.p>
                    )}
            </AnimatePresence>
        </div>
    );
}

// The item twice: a faint blueprint, and the colored one seen through a
// window that rises from the bottom as the ratio grows (a hot edge on top)
function ForgeFill(props: { item: RewardItem; ratio: number; tier_index: number })
{
    const hidden_pct = (1 - props.ratio) * 100;
    const is_partial = props.ratio > 0 && props.ratio < 1;
    return (
        <div className={styles.fill} style={{ width: FORGE_ART_SIZE, height: FORGE_ART_SIZE }}>
            <div className={styles.ghost}>
                <ItemPreview item={props.item} is_owned tier_index={props.tier_index} size={FORGE_ART_SIZE} />
            </div>
            <motion.div className={styles.window} initial={false} animate={{ y: `${hidden_pct}%` }} transition={FILL_SPRING}>
                <motion.div className={styles.window_art} initial={false} animate={{ y: `${-hidden_pct}%` }} transition={FILL_SPRING}>
                    <ItemPreview item={props.item} is_owned tier_index={props.tier_index} size={FORGE_ART_SIZE} />
                </motion.div>
                <span className={styles.edge} style={{ opacity: is_partial ? 1 : 0 }} />
            </motion.div>
        </div>
    );
}

// A small anvil drawn with plain shapes (the cold forge's picture)
function AnvilGlyph()
{
    return (
        <svg viewBox="0 0 48 48" width="40" height="40">
            <path d="M8 16 H36 C40 16 43 18 44 21 H32 C30 25 27 27 24 27 V31 H30 V36 H12 V31 H18 V27 C13 27 9 23 8 16 Z" fill="currentColor" />
        </svg>
    );
}
