import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
    addChests,
    addSessionShards,
    buyWithShards,
    createInventory,
    equipItem,
    forgeTarget,
    getForgeTarget,
    getOwnedSet,
    getBatchSize,
    openChestBatch,
    rewardKeptDay,
    sanitizeEquipped,
    setForgeTarget,
    type ChestBatch,
    type Inventory,
} from '../core/inventory';
import { EMPTY_PITY, type ExchangeResult } from '../core/gacha_engine';
import { REWARD_CATALOG, type RewardItem } from '../core/reward_catalog';
import type { ChestType, DayKey } from '../core/types';
import { IS_DEV_TOOLS_ENABLED, useSettingsStore } from './settings_store';
import { setSoundPack } from '../sound/sfx_engine';
import { getSoundPackForItem } from '../sound/sound_packs';

// The player's items, Flame Shards, pity and waiting chests (saved to
// localStorage). Every change goes through the pure functions in
// core/inventory.ts; randomness comes from Math.random here.
// Dev mode's "try every item" lets any item be equipped and shown as owned
// without adding it to the saved inventory.

interface InventoryState extends Inventory
{
    rewardKeptDay: (day_key: DayKey, prev_streak: number, new_streak: number) => void;
    addChests: (chests: ChestType[]) => void;
    openChests: (count: number) => ChestBatch | null;
    buyWithShards: (item_id: string) => ExchangeResult;
    equip: (item_id: string) => void;
    setForgeTarget: (item_id: string | null) => void;
    forge: () => ExchangeResult;
    addSessionShards: () => void;
}

export const INVENTORY_STORAGE_KEY = 'mnm-inventory';

// Only the data part of the state (no actions)
function pickInventory(state: InventoryState): Inventory
{
    return {
        owned_item_ids: state.owned_item_ids,
        shards: state.shards,
        pity: state.pity,
        pending_chests: state.pending_chests,
        rewarded_day_key: state.rewarded_day_key,
        claimed_milestone_tiers: state.claimed_milestone_tiers,
        forge_target_id: state.forge_target_id,
        equipped: state.equipped,
    };
}

export const useInventoryStore = create<InventoryState>()(
    persist(
        (set, get) => ({
            ...createInventory(),

            rewardKeptDay: (day_key, prev_streak, new_streak) =>
                set(rewardKeptDay(pickInventory(get()), day_key, prev_streak, new_streak)),
            addChests: (chests) => set(addChests(pickInventory(get()), chests)),
            openChests: (count) =>
            {
                const batch = openChestBatch(pickInventory(get()), count, Math.random);
                if (batch)
                {
                    set(batch.inventory);
                }
                return batch;
            },
            buyWithShards: (item_id) =>
            {
                const { inventory, result } = buyWithShards(pickInventory(get()), item_id);
                set(inventory);
                return result;
            },
            equip: (item_id) => set(equipItem(pickInventory(get()), item_id, !isDevUnlockAll())),
            setForgeTarget: (item_id) => set(setForgeTarget(pickInventory(get()), item_id)),
            forge: () =>
            {
                const { inventory, result } = forgeTarget(pickInventory(get()));
                set(inventory);
                return result;
            },
            addSessionShards: () => set(addSessionShards(pickInventory(get()))),
        }),
        {
            name: INVENTORY_STORAGE_KEY,
            merge: (persisted, current) =>
            {
                const defaults = createInventory();
                const saved = (persisted && typeof persisted === 'object' ? persisted : {}) as Partial<Inventory>;
                const saved_pity = saved.pity && typeof saved.pity === 'object' ? saved.pity : EMPTY_PITY;
                const since_epic = typeof saved_pity.since_epic === 'number' && Number.isFinite(saved_pity.since_epic)
                    ? saved_pity.since_epic
                    : 0;
                const since_legendary = typeof saved_pity.since_legendary === 'number' && Number.isFinite(saved_pity.since_legendary)
                    ? saved_pity.since_legendary
                    : 0;
                const saved_equipped = saved.equipped && typeof saved.equipped === 'object' ? saved.equipped : {};
                const inventory: Inventory = {
                    owned_item_ids: Array.isArray(saved.owned_item_ids) ? saved.owned_item_ids : defaults.owned_item_ids,
                    shards: typeof saved.shards === 'number' && Number.isFinite(saved.shards) && saved.shards >= 0
                        ? saved.shards
                        : defaults.shards,
                    pity: { since_epic, since_legendary },
                    pending_chests: Array.isArray(saved.pending_chests) ? saved.pending_chests : defaults.pending_chests,
                    rewarded_day_key: typeof saved.rewarded_day_key === 'string' ? saved.rewarded_day_key : null,
                    claimed_milestone_tiers: Array.isArray(saved.claimed_milestone_tiers) ? saved.claimed_milestone_tiers : [],
                    forge_target_id: typeof saved.forge_target_id === 'string' ? saved.forge_target_id : null,
                    equipped: { ...defaults.equipped, ...saved_equipped },
                };
                return { ...current, ...inventory };
            },
        },
    ),
);

// Persist the initial inventory right away so a fresh install exports a restorable backup
try
{
    if (localStorage.getItem(INVENTORY_STORAGE_KEY) === null)
    {
        useInventoryStore.setState({});
    }
}
catch
{
    // Storage may be unavailable in restricted browsing contexts
}

function isDevUnlockAll(): boolean
{
    if (!IS_DEV_TOOLS_ENABLED)
    {
        return false;
    }
    const settings = useSettingsStore.getState();
    return settings.is_dev_mode && settings.is_dev_unlock_all;
}

// Revert any unowned items equipped during dev unlock-all once dev preview is off
function enforceOwnedEquipment(): void
{
    if (isDevUnlockAll())
    {
        return;
    }
    const current = pickInventory(useInventoryStore.getState());
    const sanitized = sanitizeEquipped(current);
    if (sanitized !== current)
    {
        useInventoryStore.setState({ equipped: sanitized.equipped });
    }
}

enforceOwnedEquipment();
useSettingsStore.subscribe(enforceOwnedEquipment);

const ALL_ITEM_IDS = REWARD_CATALOG.map((item) => item.id);

// Items to treat as owned in the UI (every item while "try every item" is on in dev mode)
export function useOwnedItemIds(): Set<string>
{
    const owned_item_ids = useInventoryStore((state) => state.owned_item_ids);
    const is_unlock_all = useSettingsStore((state) => IS_DEV_TOOLS_ENABLED && state.is_dev_mode && state.is_dev_unlock_all);
    return useMemo(
        () => (is_unlock_all ? new Set(ALL_ITEM_IDS) : getOwnedSet({ ...createInventory(), owned_item_ids })),
        [is_unlock_all, owned_item_ids],
    );
}

// How many chests "open all" would open now (0 when none wait)
export function useBatchSize(): number
{
    return useInventoryStore((state) => getBatchSize(state));
}

// The sound engine plays the equipped sound pack (at startup and on every change)
function applySoundPack(state: Inventory): void
{
    setSoundPack(getSoundPackForItem(state.equipped.sound_pack));
}

applySoundPack(useInventoryStore.getState());
useInventoryStore.subscribe(applySoundPack);

// The item the forge is filling, or null (none picked, or it was owned meanwhile)
export function useForgeTarget(): RewardItem | null
{
    const forge_target_id = useInventoryStore((state) => state.forge_target_id);
    const owned_item_ids = useInventoryStore((state) => state.owned_item_ids);
    return useMemo(
        () => getForgeTarget({ ...createInventory(), owned_item_ids, forge_target_id }),
        [forge_target_id, owned_item_ids],
    );
}
