import { useState } from 'react';
import { motion } from 'motion/react';
import { REWARD_CATALOG } from '../../core/reward_catalog';
import { SHARD_COST } from '../../core/reward_config';
import { canForge, createInventory } from '../../core/inventory';
import type { Rarity } from '../../core/types';
import { ModalCard } from '../../ui/modal_card';
import { SegmentedSwitch } from '../../ui/segmented_switch';
import { TactileButton } from '../../ui/tactile_button';
import { getPressableProps } from '../../ui/pressable';
import { HapticOverlay } from '../../ui/haptic_overlay';
import { playSfx } from '../../sound/sfx_engine';
import { SPRING_POP } from '../../ui/motion_presets';
import { useT } from '../../i18n/use_t';
import { itemNameKey } from '../../i18n/strings';
import { useInventoryStore } from '../../stores/inventory_store';
import { ItemPreview } from './item_preview';
import styles from './forge.module.css';

// Picks the forge's target: every missing item that can be bought with
// shards (the Collection's "for sale" items), one rarity at a time so the
// card stays short. The current pick is outlined; a tap picks and closes.

type ForgeRarity = Exclude<Rarity, 'common'>;

const PICKER_RARITIES: ForgeRarity[] = ['rare', 'epic', 'legendary'];
const PICKER_ART_SIZE = 52;

interface ForgePickerProps
{
    is_open: boolean;
    tier_index: number;
    onClose: () => void;
}

export function ForgePicker(props: ForgePickerProps)
{
    const t = useT();
    const owned_item_ids = useInventoryStore((state) => state.owned_item_ids);
    const target_id = useInventoryStore((state) => state.forge_target_id);
    const setForgeTarget = useInventoryStore((state) => state.setForgeTarget);
    const target = REWARD_CATALOG.find((item) => item.id === target_id);
    const [rarity, setRarity] = useState<ForgeRarity>(target && target.rarity !== 'common' ? target.rarity : 'rare');

    const inventory = { ...createInventory(), owned_item_ids };
    const items = REWARD_CATALOG.filter((item) => item.rarity === rarity && canForge(inventory, item.id));

    function pick(item_id: string): void
    {
        playSfx('tab');
        setForgeTarget(item_id);
        props.onClose();
    }

    return (
        <ModalCard is_open={props.is_open} onClose={props.onClose} aria_label={t('forge_picker_title')}>
            <div className={styles.picker}>
                <h2 className={styles.picker_title}>{t('forge_picker_title')}</h2>
                <p className={styles.picker_words}>{t('forge_picker_words')}</p>
                <SegmentedSwitch
                    options={PICKER_RARITIES.map((value) => ({ value, label: t(`rarity_${value}`) }))}
                    value={rarity}
                    onChange={setRarity}
                    aria_label={t('forge_picker_title')}
                />
                <span className={`mono_label ${styles.picker_cost}`}>{t('forge_picker_cost', { n: SHARD_COST[rarity] ?? 0 })}</span>
                {items.length === 0
                    ? <p className={styles.picker_words}>{t('forge_picker_empty')}</p>
                    : (
                        <div className={styles.picker_grid}>
                            {items.map((item, index) => (
                                <motion.div
                                    key={item.id}
                                    {...getPressableProps(() => pick(item.id))}
                                    className={[
                                        styles.picker_item,
                                        styles[item.rarity],
                                        item.id === target_id ? styles.picker_item_on : '',
                                        'sk-frame sk-flat',
                                    ].join(' ')}
                                    initial={{ y: 12, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ ...SPRING_POP, delay: index * 0.03 }}
                                >
                                    <ItemPreview item={item} is_owned tier_index={props.tier_index} size={PICKER_ART_SIZE} />
                                    <span className={styles.picker_name}>{t(itemNameKey(item.id))}</span>
                                    <HapticOverlay />
                                </motion.div>
                            ))}
                        </div>
                    )}
                <TactileButton size="md" is_full_width onClick={props.onClose}>{t('collection_close')}</TactileButton>
            </div>
        </ModalCard>
    );
}
