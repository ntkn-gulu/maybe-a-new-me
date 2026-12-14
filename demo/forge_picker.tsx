import { useState } from 'react';
import { motion } from 'motion/react';
import { REWARD_CATALOG, type RewardItem } from '../src/core/reward_catalog';
import { SHARD_COST } from '../src/core/reward_config';
import { getItemOffer } from '../src/core/collection';
import type { Rarity } from '../src/core/types';
import { ItemPreview } from '../src/features/rewards/item_preview';
import { ModalCard } from '../src/ui/modal_card';
import { SegmentedSwitch } from '../src/ui/segmented_switch';
import { TactileButton } from '../src/ui/tactile_button';
import { getPressableProps } from '../src/ui/pressable';
import { HapticOverlay } from '../src/ui/haptic_overlay';
import { playSfx } from '../src/sound/sfx_engine';
import { SPRING_POP } from '../src/ui/motion_presets';
import { useT } from '../src/i18n/use_t';
import { itemNameKey } from '../src/i18n/strings';
import { FORGE_TIER_INDEX } from './forge_config';
import { useForgeText } from './forge_text';

// Picks the forge's target: every item still missing that can be bought with
// shards (the Collection's "for sale" items), one rarity at a time so the
// card stays short. The current pick is latched; a tap picks and closes.

type ForgeRarity = Exclude<Rarity, 'common'>;

const PICKER_RARITIES: ForgeRarity[] = ['rare', 'epic', 'legendary'];
const PICKER_ART_SIZE = 52;

interface ForgePickerProps
{
    is_open: boolean;
    owned_item_ids: ReadonlySet<string>;
    shards: number;
    target_id: string | null;
    onPick: (item: RewardItem) => void;
    onClose: () => void;
}

export function ForgePicker(props: ForgePickerProps)
{
    const t = useT();
    const text = useForgeText();
    const target = REWARD_CATALOG.find((item) => item.id === props.target_id);
    const [rarity, setRarity] = useState<ForgeRarity>(target && target.rarity !== 'common' ? target.rarity : 'rare');

    const items = REWARD_CATALOG.filter((item) =>
        item.rarity === rarity && getItemOffer(item, props.owned_item_ids, props.shards).status === 'for_sale');

    return (
        <ModalCard is_open={props.is_open} onClose={props.onClose} aria_label={text('picker_title')}>
            <div className="picker">
                <h2 className="picker_title">{text('picker_title')}</h2>
                <p className="picker_words">{text('picker_words')}</p>
                <SegmentedSwitch
                    options={PICKER_RARITIES.map((value) => ({ value, label: t(`rarity_${value}`) }))}
                    value={rarity}
                    onChange={setRarity}
                    aria_label={text('picker_title')}
                />
                <span className="mono_label picker_cost_label">{text('picker_cost', { n: SHARD_COST[rarity] ?? 0 })}</span>
                {items.length === 0
                    ? <p className="picker_words">{text('picker_empty')}</p>
                    : (
                        <div className="picker_grid">
                            {items.map((item, index) => (
                                <motion.div
                                    key={item.id}
                                    {...getPressableProps(() =>
                                    {
                                        playSfx('tab');
                                        props.onPick(item);
                                    })}
                                    className={item.id === props.target_id ? `picker_item picker_item_on picker_${item.rarity} sk-frame sk-flat` : `picker_item picker_${item.rarity} sk-frame sk-flat`}
                                    initial={{ y: 12, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ ...SPRING_POP, delay: index * 0.03 }}
                                >
                                    <ItemPreview item={item} is_owned tier_index={FORGE_TIER_INDEX} size={PICKER_ART_SIZE} />
                                    <span className="picker_name">{t(itemNameKey(item.id))}</span>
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
