import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import type { RewardItem } from '../src/core/reward_catalog';
import { SHARD_COST } from '../src/core/reward_config';
import { ItemPreview } from '../src/features/rewards/item_preview';
import { RARITY_COLORS, Rays, SparkBurst } from '../src/features/rewards/chest_opening_effects';
import { Ribbon } from '../src/ui/ribbon';
import { TactileButton } from '../src/ui/tactile_button';
import { SPRING_POP } from '../src/ui/motion_presets';
import { useT } from '../src/i18n/use_t';
import { itemNameKey } from '../src/i18n/strings';
import { useArtStyle } from '../src/stores/active_theme';
import opening from '../src/features/rewards/chest_opening.module.css';
import { FORGE_REVEAL_ART_SIZE, FORGE_TIER_INDEX } from './forge_config';
import { useForgeText } from './forge_text';

// The "forged" moment, staged like a chest reveal: the rarity's sunburst
// turns behind the item, which slams in from small and tilted while sparks
// fly, then its name and the actions (equip, forge another, close).

interface ForgeRevealProps
{
    item: RewardItem | null;
    is_equipped: boolean;
    onEquip: () => void;
    onNext: () => void;
    onClose: () => void;
}

export function ForgeReveal(props: ForgeRevealProps)
{
    const t = useT();
    const text = useForgeText();
    const is_sketch = useArtStyle() === 'sketch';
    const item = props.item;

    return createPortal(
        <AnimatePresence>
            {item && (
                <motion.div
                    key={item.id}
                    className={`${opening.layer} ${opening[item.rarity]}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                >
                    <div className="reveal">
                        <motion.span
                            className="mono_label"
                            initial={{ y: -8, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ ...SPRING_POP, delay: 0.15 }}
                        >
                            {text('reveal_kicker', { n: SHARD_COST[item.rarity] ?? 0 })}
                        </motion.span>

                        <div className="reveal_stage">
                            <motion.div
                                className={opening.rays_box}
                                style={{ top: '50%' }}
                                initial={{ scale: 0.2, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: 0.5, ease: 'easeOut' }}
                            >
                                <Rays color={RARITY_COLORS[item.rarity]} is_sketch={is_sketch} />
                            </motion.div>
                            <SparkBurst rarity={item.rarity} seed={item.id.length * 13} is_sketch={is_sketch} />
                            <motion.div
                                className="reveal_art"
                                initial={{ scale: 0.3, rotate: -25, y: -40 }}
                                animate={{ scale: 1, rotate: 0, y: 0 }}
                                transition={SPRING_POP}
                            >
                                <ItemPreview item={item} is_owned tier_index={FORGE_TIER_INDEX} size={FORGE_REVEAL_ART_SIZE} />
                            </motion.div>
                        </div>

                        <motion.div
                            className="reveal_words"
                            initial={{ y: 16, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ ...SPRING_POP, delay: 0.35 }}
                        >
                            <span className="reveal_rarity">{t(`rarity_${item.rarity}`)}</span>
                            <h2 className="reveal_name">{t(itemNameKey(item.id))}</h2>
                            <Ribbon color="flame">{text('reveal_ribbon')}</Ribbon>
                        </motion.div>

                        <motion.div
                            className="reveal_actions"
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ ...SPRING_POP, delay: 0.6 }}
                        >
                            {props.is_equipped
                                ? <TactileButton size="md" is_full_width is_disabled>{t('reveal_equipped')}</TactileButton>
                                : <TactileButton size="md" variant="ink" is_full_width onClick={props.onEquip}>{t('reveal_equip')}</TactileButton>}
                            <TactileButton size="lg" variant="accent" is_full_width onClick={props.onNext}>{text('reveal_next')}</TactileButton>
                            <TactileButton size="md" is_full_width onClick={props.onClose}>{t('collection_close')}</TactileButton>
                        </motion.div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
}
