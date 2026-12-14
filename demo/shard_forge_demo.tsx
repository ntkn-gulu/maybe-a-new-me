import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion } from 'motion/react';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource/patrick-hand/400.css';
import '../src/styles/global.css';
import '../src/styles/palettes.css';
import '../src/styles/sketch_theme.css';
import { REWARD_CATALOG, type RewardItem } from '../src/core/reward_catalog';
import { SHARD_COST, SHARDS_FOR_DUPLICATE } from '../src/core/reward_config';
import { useSettingsStore } from '../src/stores/settings_store';
import { useInventoryStore, useOwnedItemIds } from '../src/stores/inventory_store';
import { useArtStyle } from '../src/stores/active_theme';
import { Screen } from '../src/ui/screen';
import { Ribbon } from '../src/ui/ribbon';
import { SegmentedSwitch } from '../src/ui/segmented_switch';
import { TactileButton } from '../src/ui/tactile_button';
import { ExtrudedChestArt } from '../src/features/rewards/extruded_chest_art';
import { SketchChestArt } from '../src/features/rewards/sketch_chest_art';
import { playSfx, unlockAudio } from '../src/sound/sfx_engine';
import { useT } from '../src/i18n/use_t';
import chest_styles from '../src/features/rewards/chest_screen.module.css';
import { FORGE_SHARDS_PER_SESSION } from './forge_config';
import { ForgeCard, type ShardGain } from './forge_card';
import { ForgePicker } from './forge_picker';
import { ForgeReveal } from './forge_reveal';
import { useForgeText } from './forge_text';
import './shard_forge_demo.css';

// Stand-alone preview of the shard forge (not part of the app build): the top
// of the Rewards tab with the forge card under the chest, the picker, the
// "forged" screen and a test panel that adds shards. Uses the real stores in
// memory (see shard_forge_entry.ts), the real buyWithShards rule and the real
// components, in every theme. Open with the dev server at /demo/shard_forge.html.

type DemoTheme = 'theme_classic' | 'theme_midnight' | 'theme_sketch';

const DEMO_THEMES: { value: DemoTheme; label: string }[] = [
    { value: 'theme_classic', label: '3D' },
    { value: 'theme_midnight', label: 'Night' },
    { value: 'theme_sketch', label: 'Sketch' },
];

// Starting point: a few shards, two themes owned (for the theme switch), a rare pick
const START_SHARDS = 42;
const START_OWNED = ['theme_sketch', 'theme_midnight', 'timer_retro_lcd'];
const START_TARGET_ID = 'theme_ocean';

function resetInventory(): void
{
    useInventoryStore.setState((state) => ({
        owned_item_ids: [...START_OWNED],
        shards: START_SHARDS,
        pending_chests: ['daily', 'daily'],
        equipped: { ...state.equipped, theme: 'theme_classic' },
    }));
}

useSettingsStore.setState({ language: 'vi', has_seen_onboarding: true });
resetInventory();

function findItem(item_id: string | null): RewardItem | null
{
    return REWARD_CATALOG.find((item) => item.id === item_id) ?? null;
}

function ForgeDemo()
{
    const t = useT();
    const text = useForgeText();
    const art_style = useArtStyle();
    const language = useSettingsStore((state) => state.language);
    const setLanguage = useSettingsStore((state) => state.setLanguage);
    const shards = useInventoryStore((state) => state.shards);
    const chest_count = useInventoryStore((state) => state.pending_chests.length);
    const equipped = useInventoryStore((state) => state.equipped);
    const owned = useOwnedItemIds();

    const [target_id, setTargetId] = useState<string | null>(START_TARGET_ID);
    const [is_picker_open, setIsPickerOpen] = useState(false);
    const [forged, setForged] = useState<RewardItem | null>(null);
    const [gain, setGain] = useState<ShardGain | null>(null);

    const target = findItem(target_id);

    function addShards(amount: number): void
    {
        unlockAudio();
        playSfx('sparkle');
        useInventoryStore.setState((state) => ({ shards: state.shards + amount }));
        setGain({ key: Date.now(), amount });
    }

    function fillForge(): void
    {
        const cost = target ? SHARD_COST[target.rarity] ?? 0 : 0;
        if (cost > shards)
        {
            addShards(cost - shards);
        }
    }

    function pick(item: RewardItem): void
    {
        setTargetId(item.id);
        setIsPickerOpen(false);
    }

    function forge(item: RewardItem): void
    {
        const result = useInventoryStore.getState().buyWithShards(item.id);
        if (!result.ok)
        {
            return;
        }
        playSfx('burst');
        setTargetId(null);
        setForged(item);
    }

    function equipForged(): void
    {
        if (forged)
        {
            useInventoryStore.getState().equip(forged.id);
            playSfx('chime');
        }
    }

    function reset(): void
    {
        resetInventory();
        setTargetId(START_TARGET_ID);
        setGain(null);
        playSfx('whoosh');
    }

    return (
        <div className="demo_page">
            <div className="demo_switches">
                <SegmentedSwitch
                    options={DEMO_THEMES}
                    value={(DEMO_THEMES.some((theme) => theme.value === equipped.theme) ? equipped.theme : 'theme_classic') as DemoTheme}
                    onChange={(theme) => useInventoryStore.getState().equip(theme)}
                    aria_label="Theme"
                />
                <SegmentedSwitch
                    options={[{ value: 'vi', label: 'VI' }, { value: 'en', label: 'EN' }]}
                    value={language}
                    onChange={setLanguage}
                    aria_label="Language"
                />
            </div>

            <Screen kicker={t('rewards_kicker')} title={t('rewards_title')}>
                <div className={chest_styles.hero}>
                    <div className={chest_styles.glow} />
                    <motion.div
                        className={chest_styles.chest_button}
                        animate={{ y: [0, -8, 0] }}
                        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    >
                        {art_style === 'extruded' ? <ExtrudedChestArt size={170} /> : <SketchChestArt size={170} />}
                    </motion.div>
                    <div className={chest_styles.shadow} />
                </div>
                <div className={chest_styles.ribbon_row}>
                    <Ribbon color={chest_count > 0 ? 'flame' : 'ink'}>{t('rewards_waiting', { n: chest_count })}</Ribbon>
                </div>

                <ForgeCard
                    target={target}
                    shards={shards}
                    gain={gain}
                    onPick={() => setIsPickerOpen(true)}
                    onForge={forge}
                />

                <p className="demo_rest">{text('demo_rest')}</p>

                <div className="demo_panel">
                    <span className="mono_label">{text('demo_title')} · {t('rewards_shards', { n: shards })}</span>
                    <div className="demo_buttons">
                        <TactileButton size="sm" onClick={() => addShards(FORGE_SHARDS_PER_SESSION)}>{text('demo_session')}</TactileButton>
                        <TactileButton size="sm" onClick={() => addShards(SHARDS_FOR_DUPLICATE.rare)}>{`${text('demo_duplicate_rare')} +${SHARDS_FOR_DUPLICATE.rare}`}</TactileButton>
                        <TactileButton size="sm" onClick={() => addShards(SHARDS_FOR_DUPLICATE.epic)}>{`${text('demo_duplicate_epic')} +${SHARDS_FOR_DUPLICATE.epic}`}</TactileButton>
                        <TactileButton size="sm" is_disabled={!target} onClick={fillForge}>{text('demo_fill')}</TactileButton>
                        <TactileButton size="sm" is_disabled={!target} onClick={() => setTargetId(null)}>{text('demo_clear')}</TactileButton>
                        <TactileButton size="sm" onClick={reset}>{text('demo_reset')}</TactileButton>
                    </div>
                    <p className="demo_note">{text('demo_note')}</p>
                </div>
            </Screen>

            <ForgePicker
                is_open={is_picker_open}
                owned_item_ids={owned}
                shards={shards}
                target_id={target_id}
                onPick={pick}
                onClose={() => setIsPickerOpen(false)}
            />
            <ForgeReveal
                item={forged}
                is_equipped={forged !== null && equipped[forged.slot] === forged.id}
                onEquip={equipForged}
                onNext={() =>
                {
                    setForged(null);
                    setIsPickerOpen(true);
                }}
                onClose={() => setForged(null)}
            />
        </div>
    );
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <MotionConfig reducedMotion="user">
            <ForgeDemo />
        </MotionConfig>
    </StrictMode>,
);
