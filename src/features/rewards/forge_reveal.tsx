import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import type { RewardItem } from '../../core/reward_catalog';
import { SHARD_COST } from '../../core/reward_config';
import { Ribbon } from '../../ui/ribbon';
import { TactileButton } from '../../ui/tactile_button';
import { SPRING_POP } from '../../ui/motion_presets';
import { useT } from '../../i18n/use_t';
import { itemNameKey } from '../../i18n/strings';
import { useArtStyle } from '../../stores/active_theme';
import { useInventoryStore } from '../../stores/inventory_store';
import { canEquipNow } from './item_usable';
import { ItemPreview } from './item_preview';
import { RARITY_COLORS, Rays, SparkBurst } from './chest_opening_effects';
import opening from './chest_opening.module.css';
import styles from './forge.module.css';

// The "forged" moment, staged like a chest reveal: the rarity's sunburst
// turns behind the item, which slams in from small and tilted while sparks
// fly, then its name and the actions (equip, forge another, close).

const REVEAL_ART_SIZE = 150;

interface ForgeRevealProps
{
    item: RewardItem | null;
    tier_index: number;
    onNext: () => void;
    onClose: () => void;
}

export function ForgeReveal(props: ForgeRevealProps)
{
    const t = useT();
    const is_sketch = useArtStyle() === 'sketch';
    const equipped = useInventoryStore((state) => state.equipped);
    const equip = useInventoryStore((state) => state.equip);
    const item = props.item;

    return createPortal(
        <AnimatePresence>
            {item && (
                <motion.div
                    key={item.id}
                    className={`${opening.layer} ${opening[item.rarity]}`}
                    role="dialog"
                    aria-modal="true"
                    aria-label={t(itemNameKey(item.id))}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                >
                    <div className={styles.reveal}>
                        <motion.span
                            className="mono_label"
                            initial={{ y: -8, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ ...SPRING_POP, delay: 0.15 }}
                        >
                            {t('forge_reveal_kicker', { n: SHARD_COST[item.rarity] ?? 0 })}
                        </motion.span>

                        <div className={styles.reveal_stage}>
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
                                className={styles.reveal_art}
                                initial={{ scale: 0.3, rotate: -25, y: -40 }}
                                animate={{ scale: 1, rotate: 0, y: 0 }}
                                transition={SPRING_POP}
                            >
                                <ItemPreview item={item} is_owned tier_index={props.tier_index} size={REVEAL_ART_SIZE} />
                            </motion.div>
                        </div>

                        <motion.div
                            className={styles.reveal_words}
                            initial={{ y: 16, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ ...SPRING_POP, delay: 0.35 }}
                        >
                            <span className={styles.reveal_rarity}>{t(`rarity_${item.rarity}`)}</span>
                            <h2 className={styles.reveal_name}>{t(itemNameKey(item.id))}</h2>
                            <Ribbon color="flame">{t('forge_reveal_ribbon')}</Ribbon>
                        </motion.div>

                        <motion.div
                            className={styles.reveal_actions}
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ ...SPRING_POP, delay: 0.6 }}
                        >
                            {canEquipNow(item) && (equipped[item.slot] === item.id
                                ? <TactileButton size="md" is_full_width is_disabled>{t('reveal_equipped')}</TactileButton>
                                : <TactileButton size="md" variant="ink" is_full_width onClick={() => equip(item.id)}>{t('reveal_equip')}</TactileButton>)}
                            <TactileButton size="lg" variant="accent" is_full_width onClick={props.onNext}>{t('forge_reveal_next')}</TactileButton>
                            <TactileButton size="md" is_full_width onClick={props.onClose}>{t('collection_close')}</TactileButton>
                        </motion.div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
}
