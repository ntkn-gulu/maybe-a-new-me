import { useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import type { RewardItem } from '../src/core/reward_catalog';
import { SHARD_COST } from '../src/core/reward_config';
import { ItemPreview } from '../src/features/rewards/item_preview';
import { SparkBurst } from '../src/features/rewards/chest_opening_effects';
import { TactileButton } from '../src/ui/tactile_button';
import { playSfx } from '../src/sound/sfx_engine';
import { SPRING_POP } from '../src/ui/motion_presets';
import { useT } from '../src/i18n/use_t';
import { itemNameKey } from '../src/i18n/strings';
import { useArtStyle } from '../src/stores/active_theme';
import { FORGE_ART_SIZE, FORGE_HOLD_MS, FORGE_SEGMENTS, FORGE_SHARDS_PER_SESSION, FORGE_STRIKES, FORGE_TIER_INDEX } from './forge_config';
import { ForgeHoldButton } from './forge_hold_button';
import { useForgeText } from './forge_text';

// The forge card on the Rewards tab. Empty: a cold forge asking for a pick.
// With a pick: the item as a faint blueprint that fills with color from the
// bottom up as Flame Shards come in, a bar of ten segments and an estimate of
// sessions left. Once the shards cover the cost: a pulsing rarity ring and a
// hold-to-forge key; each hammer strike shakes the item and throws sparks.
// The fill is two opposite translations inside an overflow box (transform
// only, no clip-path), so the item art is never repainted while it moves.

export interface ShardGain
{
    key: number;          // a new key for every gain, so the "+n" floats again
    amount: number;
}

interface ForgeCardProps
{
    target: RewardItem | null;
    shards: number;
    gain: ShardGain | null;
    onPick: () => void;
    onForge: (item: RewardItem) => void;
}

const FILL_SPRING = { type: 'spring', stiffness: 140, damping: 22 } as const;

export function ForgeCard(props: ForgeCardProps)
{
    const text = useForgeText();
    if (!props.target)
    {
        return (
            <div className="forge_card forge_card_empty sk-frame">
                <span className="mono_label">{text('forge_kicker')}</span>
                <div className="forge_empty_row">
                    <span className="forge_anvil" aria-hidden="true">
                        <AnvilGlyph />
                    </span>
                    <div className="forge_empty_text">
                        <h3 className="forge_empty_title">{text('forge_empty_title')}</h3>
                        <p className="forge_empty_words">{text('forge_empty_words')}</p>
                    </div>
                </div>
                <TactileButton size="md" variant="ink" is_full_width onClick={props.onPick}>{text('forge_pick')}</TactileButton>
            </div>
        );
    }
    return <ForgeProgress {...props} target={props.target} />;
}

function ForgeProgress(props: ForgeCardProps & { target: RewardItem })
{
    const t = useT();
    const text = useForgeText();
    const is_sketch = useArtStyle() === 'sketch';
    const art_controls = useAnimationControls();
    const [strike_seed, setStrikeSeed] = useState(0);

    const item = props.target;
    const cost = SHARD_COST[item.rarity] ?? 0;
    const ratio = cost > 0 ? Math.min(1, props.shards / cost) : 0;
    const is_ready = props.shards >= cost;
    const lit_segments = Math.floor(ratio * FORGE_SEGMENTS);
    const sessions_left = Math.ceil(Math.max(0, cost - props.shards) / FORGE_SHARDS_PER_SESSION);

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

    return (
        <div className={`forge_card forge_${item.rarity} sk-frame`}>
            {is_ready && <span className="forge_ready_ring" aria-hidden="true" />}

            <div className="forge_head">
                <span className="mono_label">{text('forge_kicker')}</span>
                <span className="forge_change" role="button" tabIndex={0} onClick={props.onPick}>{text('forge_change')}</span>
            </div>

            <div className="forge_body">
                <motion.div className="forge_art" animate={art_controls}>
                    <ForgeFill item={item} ratio={ratio} />
                    {strike_seed > 0 && <SparkBurst key={strike_seed} rarity={item.rarity} seed={strike_seed * 7} is_sketch={is_sketch} />}
                    <AnimatePresence>
                        {props.gain && (
                            <motion.span
                                key={props.gain.key}
                                className="forge_gain"
                                initial={{ y: 6, opacity: 0, scale: 0.6 }}
                                animate={{ y: -34, opacity: [0, 1, 1, 0], scale: 1 }}
                                transition={{ duration: 1.1, ease: 'easeOut' }}
                            >
                                {text('forge_gain_session', { n: props.gain.amount })}
                            </motion.span>
                        )}
                    </AnimatePresence>
                </motion.div>

                <div className="forge_info">
                    <span className="forge_rarity">{t(`rarity_${item.rarity}`)}</span>
                    <h3 className="forge_name">{t(itemNameKey(item.id))}</h3>
                    <div className="forge_segments" aria-hidden="true">
                        {Array.from({ length: FORGE_SEGMENTS }, (_, index) => (index < lit_segments
                            ? (
                                <motion.span
                                    key={`lit_${index}`}
                                    className="forge_seg forge_seg_lit"
                                    initial={{ scaleY: 0.3 }}
                                    animate={{ scaleY: 1 }}
                                    transition={{ ...SPRING_POP, delay: index * 0.02 }}
                                />
                            )
                            : <span key={`off_${index}`} className="forge_seg" />))}
                    </div>
                    <motion.span
                        key={props.shards}
                        className="forge_count"
                        initial={{ scale: 1.18 }}
                        animate={{ scale: 1 }}
                        transition={SPRING_POP}
                    >
                        {text('forge_progress', { n: Math.min(props.shards, cost), cost })}
                    </motion.span>
                </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
                {is_ready
                    ? (
                        <motion.div
                            key="ready"
                            className="forge_footer"
                            initial={{ y: 10, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={SPRING_POP}
                        >
                            <p className="forge_words forge_words_ready">{text('forge_ready')}</p>
                            <ForgeHoldButton
                                label={text('forge_hold')}
                                hold_ms={FORGE_HOLD_MS}
                                strikes={FORGE_STRIKES}
                                onStrike={strike}
                                onConfirm={() => props.onForge(item)}
                            />
                        </motion.div>
                    )
                    : (
                        <motion.p
                            key="progress"
                            className="forge_words"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            {text('forge_sessions_left', { n: sessions_left })}
                        </motion.p>
                    )}
            </AnimatePresence>
        </div>
    );
}

// The item twice: a faint blueprint, and the colored one seen through a
// window that rises from the bottom as the ratio grows (a hot edge on top)
function ForgeFill(props: { item: RewardItem; ratio: number })
{
    const hidden_pct = (1 - props.ratio) * 100;
    const is_partial = props.ratio > 0 && props.ratio < 1;
    return (
        <div className="forge_fill" style={{ width: FORGE_ART_SIZE, height: FORGE_ART_SIZE }}>
            <div className="forge_ghost">
                <ItemPreview item={props.item} is_owned tier_index={FORGE_TIER_INDEX} size={FORGE_ART_SIZE} />
            </div>
            <motion.div className="forge_window" initial={false} animate={{ y: `${hidden_pct}%` }} transition={FILL_SPRING}>
                <motion.div initial={false} animate={{ y: `${-hidden_pct}%` }} transition={FILL_SPRING}>
                    <ItemPreview item={props.item} is_owned tier_index={FORGE_TIER_INDEX} size={FORGE_ART_SIZE} />
                </motion.div>
                <span className="forge_edge" style={{ opacity: is_partial ? 1 : 0 }} />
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
