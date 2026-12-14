import { useState } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { Screen } from '../../ui/screen';
import { Ribbon } from '../../ui/ribbon';
import { TypewriterText } from '../../ui/typewriter_text';
import { playSfx } from '../../sound/sfx_engine';
import { triggerHaptic } from '../../sound/haptic_hack';
import { useT } from '../../i18n/use_t';
import type { StringKey } from '../../i18n/strings';
import { SketchChestArt } from './sketch_chest_art';
import { ExtrudedChestArt } from './extruded_chest_art';
import { SketchRarityDoodles, SketchRarityGem, type RarityKey } from './sketch_rarity_gem';
import { useArtStyle } from '../../stores/active_theme';
import { getPressableProps } from '../../ui/pressable';
import { HapticOverlay } from '../../ui/haptic_overlay';
import { useBatchSize, useInventoryStore } from '../../stores/inventory_store';
import type { ChestBatch } from '../../core/inventory';
import type { RewardItem } from '../../core/reward_catalog';
import { useStreak } from '../../stores/progress_store';
import { TactileButton } from '../../ui/tactile_button';
import { BadgeIcon } from '../../ui/icons';
import { SketchBadgeIcon } from '../../ui/sketch_icons';
import { ChestOpeningOverlay } from './chest_opening';
import { ForgeCard } from './forge_card';
import { ForgePicker } from './forge_picker';
import { ForgeReveal } from './forge_reveal';
import styles from './chest_screen.module.css';

// Rewards tab: the chest and how many are waiting, then the forge (Flame
// Shards filling one picked item, see forge_card.tsx).
// With chests waiting, a tap opens the oldest one and ChestOpeningOverlay
// stages it (tap to crack, burst, the item rises out); with two or more,
// "Open N at once" opens a batch (up to MAX_CHESTS_PER_BATCH) the same way,
// then reveals the items one by one. With none, the chest rattles but stays
// locked.
// Below, the drop rates per rarity.
// Higher rarities get louder card effects: epic shimmers, legendary has a
// rotating gold border, glow, twinkling sparkles and shiny text.

interface RarityTeaser
{
    key: RarityKey;
    label_key: StringKey;
    example_key: StringKey;
    rate: string;
}

// Mirrors the daily chest rates in the plan (reward_config.ts in phase 1)
const RARITY_TEASERS: RarityTeaser[] = [
    { key: 'common', label_key: 'rarity_common', example_key: 'example_common', rate: '60%' },
    { key: 'rare', label_key: 'rarity_rare', example_key: 'example_rare', rate: '28%' },
    { key: 'epic', label_key: 'rarity_epic', example_key: 'example_epic', rate: '10%' },
    { key: 'legendary', label_key: 'rarity_legendary', example_key: 'example_legendary', rate: '2%' },
];

// Sparkle positions per rarity: [left %, top %, size px, delay s]
const SPARKLES: Record<RarityKey, [number, number, number, number][]> = {
    common: [],
    rare: [],
    epic: [[78, 58, 10, 0.4], [60, 20, 7, 1.6]],
    legendary: [[82, 52, 13, 0], [64, 18, 9, 0.7], [90, 80, 8, 1.3], [48, 70, 7, 1.9], [72, 84, 10, 2.4]],
};

const NUDGE_AFTER_TAPS = 3;

interface ChestScreenProps
{
    onOpenCollection?: () => void;
}

export function ChestScreen(props: ChestScreenProps)
{
    const t = useT();
    const chest_controls = useAnimationControls();
    const [tap_count, setTapCount] = useState(0);
    const art_style = useArtStyle();
    const chest_count = useInventoryStore((state) => state.pending_chests.length);
    const openChests = useInventoryStore((state) => state.openChests);
    const batch_size = useBatchSize();
    const [batch, setBatch] = useState<ChestBatch | null>(null);
    const [is_picker_open, setIsPickerOpen] = useState(false);
    const [forged, setForged] = useState<RewardItem | null>(null);
    const tier_index = useStreak().current_tier_index;

    function tapChest(): void
    {
        triggerHaptic();
        if (chest_count > 0)
        {
            setBatch(openChests(1));
            return;
        }
        playSfx('press');
        setTapCount((count) => count + 1);
        void chest_controls.start({
            rotate: [0, -7, 6, -4, 3, 0],
            y: [0, -10, 0, -4, 0],
            transition: { duration: 0.45 },
        });
    }

    // From a TactileButton, which already clicks and buzzes
    function openBatch(count: number): void
    {
        setBatch(openChests(count));
    }

    const is_nudging = chest_count === 0 && tap_count >= NUDGE_AFTER_TAPS;
    const words_key = chest_count > 0 ? 'rewards_tap_to_open' : (is_nudging ? 'rewards_nudge' : 'rewards_intro');

    const collection_action = props.onOpenCollection
        ? (
            <TactileButton size="sm" onClick={props.onOpenCollection} aria_label={t('collection_title')}>
                {art_style === 'sketch' ? <SketchBadgeIcon /> : <BadgeIcon />}
                <span>{t('collection_title')}</span>
            </TactileButton>
        )
        : undefined;

    return (
        <Screen kicker={t('rewards_kicker')} title={t('rewards_title')} action={collection_action}>
            <div className={styles.hero}>
                <div className={styles.glow} />
                <motion.div
                    {...getPressableProps(tapChest)}
                    className={styles.chest_button}
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    aria-label={t(chest_count > 0 ? 'rewards_open_label' : 'rewards_chest_label')}
                >
                    <motion.div animate={chest_controls}>
                        {art_style === 'extruded' ? <ExtrudedChestArt size={210} /> : <SketchChestArt size={210} />}
                    </motion.div>
                    <HapticOverlay />
                </motion.div>
                <div className={styles.shadow} />
            </div>

            <div className={styles.ribbon_row}>
                <Ribbon color={chest_count > 0 ? 'flame' : 'ink'}>{t('rewards_waiting', { n: chest_count })}</Ribbon>
            </div>
            {batch_size > 1 && (
                <div className={styles.batch_row}>
                    <TactileButton size="md" variant="ink" onClick={() => openBatch(batch_size)}>{t('chest_open_batch', { n: batch_size })}</TactileButton>
                </div>
            )}
            <ForgeCard tier_index={tier_index} onPick={() => setIsPickerOpen(true)} onForged={setForged} />

            <div className={styles.words}>
                <TypewriterText
                    key={words_key}
                    text={t(words_key)}
                    start_delay_ms={200}
                />
            </div>

            <span className={`mono_label ${styles.section_label}`}>{t('rewards_can_drop')}</span>
            <div className={styles.grid}>
                {RARITY_TEASERS.map((rarity, index) => (
                    <motion.div
                        key={rarity.key}
                        className={`${styles.card} ${styles[rarity.key]} sk-frame sk-flat`}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 0.15 + index * 0.06 }}
                    >
                        {art_style === 'sketch' && <SketchRarityDoodles rarity={rarity.key} />}
                        {art_style === 'sketch' ? <SketchRarityGem rarity={rarity.key} /> : <span className={styles.gem} />}
                        <span className={styles.card_label}>{t(rarity.label_key)}</span>
                        <span className={styles.card_example}>{t(rarity.example_key)}</span>
                        <span className={styles.card_rate}>{rarity.rate}</span>
                        {SPARKLES[rarity.key].map(([left, top, size, delay], sparkle_index) => (
                            <span
                                key={sparkle_index}
                                className={styles.sparkle}
                                style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }}
                            />
                        ))}
                    </motion.div>
                ))}
            </div>
            <ChestOpeningOverlay batch={batch} onOpenMore={openBatch} onClose={() => setBatch(null)} />
            <ForgePicker is_open={is_picker_open} tier_index={tier_index} onClose={() => setIsPickerOpen(false)} />
            <ForgeReveal
                item={forged}
                tier_index={tier_index}
                onNext={() =>
                {
                    setForged(null);
                    setIsPickerOpen(true);
                }}
                onClose={() => setForged(null)}
            />
        </Screen>
    );
}
