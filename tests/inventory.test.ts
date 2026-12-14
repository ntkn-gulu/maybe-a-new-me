import { describe, expect, it } from 'vitest';
import {
    addChests,
    addSessionShards,
    buyWithShards,
    createInventory,
    equipItem,
    forgeTarget,
    getBatchSize,
    getForgeTarget,
    getBestRarity,
    getOwnedSet,
    openChestBatch,
    openNextChest,
    sanitizeEquipped,
    sortPullsForReveal,
    rewardKeptDay,
    setForgeTarget,
    type Inventory,
} from '../src/core/inventory';
import { FORGE_SHARDS_PER_SESSION, MAX_CHESTS_PER_BATCH, RARITIES, WELCOME_CHESTS, SHARD_COST } from '../src/core/reward_config';
import { getDefaultItemIds } from '../src/core/reward_catalog';
import { createSeededRandom } from '../src/core/rng';

describe('createInventory', () =>
{
    it('starts with the welcome chests, no shards and the defaults equipped', () =>
    {
        const inventory = createInventory();
        expect(inventory.pending_chests).toEqual(WELCOME_CHESTS);
        expect(inventory.shards).toBe(0);
        expect(inventory.equipped.theme).toBe('theme_classic');
        expect(inventory.equipped.flame).toBe('flame_follow_tier');
        expect(Object.keys(inventory.equipped).sort()).toEqual(['flame', 'sound_pack', 'theme', 'timer_skin', 'title']);
    });

    it('owns every default item', () =>
    {
        const owned = getOwnedSet(createInventory());
        for (const id of getDefaultItemIds())
        {
            expect(owned.has(id)).toBe(true);
        }
    });
});

describe('rewardKeptDay', () =>
{
    const empty: Inventory = { ...createInventory(), pending_chests: [] };

    it('gives a daily chest once per day', () =>
    {
        const once = rewardKeptDay(empty, '2026-11-17', 1, 2);
        expect(once.pending_chests).toEqual(['daily']);
        expect(once.rewarded_day_key).toBe('2026-11-17');
        expect(rewardKeptDay(once, '2026-11-17', 1, 2)).toBe(once);
        expect(rewardKeptDay(once, '2026-11-16', 0, 1)).toBe(once);
    });

    it('adds a silver chest on the 7th day and a milestone chest with the tier color on a new tier', () =>
    {
        const day_7 = rewardKeptDay(empty, '2026-11-17', 6, 7);
        expect(day_7.pending_chests).toEqual(['daily', 'silver', 'milestone']);
        expect(day_7.owned_item_ids).toContain('flame_tier_2');

        const day_3 = rewardKeptDay(empty, '2026-11-17', 2, 3);
        expect(day_3.pending_chests).toEqual(['daily', 'milestone']);
        expect(day_3.owned_item_ids).toEqual(['flame_tier_1']);
        expect(day_3.claimed_milestone_tiers).toContain(1);
    });

    it('gives each tier milestone chest only once even after a streak reset', () =>
    {
        const first_tier_1 = rewardKeptDay(empty, '2026-11-17', 2, 3);
        expect(first_tier_1.pending_chests).toEqual(['daily', 'milestone']);

        // Break on day 4, reach day 3 again: only a daily chest, no second milestone chest
        const second_tier_1 = rewardKeptDay({ ...first_tier_1, pending_chests: [] }, '2026-11-21', 2, 3);
        expect(second_tier_1.pending_chests).toEqual(['daily']);

        // Legacy save owning flame_tier_1 without claimed_milestone_tiers still blocks re-farming
        const legacy: Inventory = { ...empty, owned_item_ids: ['flame_tier_1'], claimed_milestone_tiers: [] };
        expect(rewardKeptDay(legacy, '2026-11-22', 2, 3).pending_chests).toEqual(['daily']);
    });
});

describe('openNextChest', () =>
{
    it('returns null when no chest is waiting', () =>
    {
        expect(openNextChest({ ...createInventory(), pending_chests: [] }, createSeededRandom(1))).toBeNull();
    });

    it('opens the oldest chest and keeps the item or turns a duplicate into shards', () =>
    {
        let inventory = addChests({ ...createInventory(), pending_chests: [] }, Array(60).fill('daily'));
        const random = createSeededRandom(42);
        let duplicates = 0;
        let legendary = 0;
        for (let index = 0; index < 60; index++)
        {
            const opening = openNextChest(inventory, random);
            expect(opening).not.toBeNull();
            const { result } = opening!;
            const before_shards = inventory.shards;
            inventory = opening!.inventory;
            expect(getOwnedSet(inventory).has(result.item_id)).toBe(true);
            if (result.is_duplicate)
            {
                duplicates++;
                expect(inventory.shards).toBe(before_shards + result.shards_gained);
            }
            if (result.rarity === 'legendary')
            {
                legendary++;
            }
        }
        expect(inventory.pending_chests).toHaveLength(0);
        expect(duplicates).toBeGreaterThan(0);
        expect(legendary).toBeGreaterThan(0);       // pity guarantees one within 50 chests
    });
});

describe('openChestBatch', () =>
{
    it('matches opening the same chests one by one', () =>
    {
        const start = addChests({ ...createInventory(), pending_chests: [] }, Array(8).fill('daily'));
        const batch = openChestBatch(start, 5, createSeededRandom(7))!;

        const random = createSeededRandom(7);
        let inventory = start;
        for (const pull of batch.pulls)
        {
            const opening = openNextChest(inventory, random)!;
            expect(opening.result).toEqual(pull.result);
            inventory = opening.inventory;
        }
        expect(batch.pulls).toHaveLength(5);
        expect(batch.inventory).toEqual(inventory);
        expect(batch.inventory.pending_chests).toHaveLength(3);
    });

    it('stops when the chests run out, and is null with none waiting', () =>
    {
        const start = addChests({ ...createInventory(), pending_chests: [] }, ['daily', 'silver']);
        expect(openChestBatch(start, 10, createSeededRandom(3))!.pulls).toHaveLength(2);
        expect(openChestBatch({ ...start, pending_chests: [] }, 10, createSeededRandom(3))).toBeNull();
    });

    it('caps "open all" at the batch size', () =>
    {
        const many = addChests({ ...createInventory(), pending_chests: [] }, Array(MAX_CHESTS_PER_BATCH + 4).fill('daily'));
        expect(getBatchSize(many)).toBe(MAX_CHESTS_PER_BATCH);
        expect(getBatchSize({ ...many, pending_chests: ['daily', 'daily'] })).toBe(2);
    });

    it('finds the best rarity and reveals it last', () =>
    {
        const batch = openChestBatch(addChests({ ...createInventory(), pending_chests: [] }, Array(10).fill('daily')), 10, createSeededRandom(11))!;
        const order = sortPullsForReveal(batch.pulls).map((pull) => RARITIES.indexOf(pull.result.rarity));
        expect(order).toEqual([...order].sort((first, second) => first - second));
        expect(RARITIES.indexOf(getBestRarity(batch.pulls))).toBe(order[order.length - 1]);
    });
});

describe('buyWithShards', () =>
{
    it('buys a missing item and refuses when shards are short', () =>
    {
        const cost = SHARD_COST.legendary!;
        const rich = { ...createInventory(), shards: cost + 5 };
        const bought = buyWithShards(rich, 'theme_sketch');
        expect(bought.result.ok).toBe(true);
        expect(bought.inventory.shards).toBe(5);
        expect(getOwnedSet(bought.inventory).has('theme_sketch')).toBe(true);

        const poor = buyWithShards({ ...createInventory(), shards: 10 }, 'theme_sketch');
        expect(poor.result.ok).toBe(false);
        expect(poor.inventory.shards).toBe(10);
    });
});

describe('equipItem', () =>
{
    it('equips owned items only', () =>
    {
        const base = createInventory();
        expect(equipItem(base, 'theme_sketch')).toBe(base);
        const owner = { ...base, owned_item_ids: ['theme_sketch'] };
        expect(equipItem(owner, 'theme_sketch').equipped.theme).toBe('theme_sketch');
        expect(equipItem(owner, 'not_an_item')).toBe(owner);
        expect(equipItem(base, 'theme_sketch', false).equipped.theme).toBe('theme_sketch');
        expect(equipItem(base, 'not_an_item', false)).toBe(base);
    });

    it('sanitizes unowned items back to defaults', () =>
    {
        const base = createInventory();
        const dev_equipped = equipItem(base, 'theme_sketch', false);
        expect(dev_equipped.equipped.theme).toBe('theme_sketch');

        const cleaned = sanitizeEquipped(dev_equipped);
        expect(cleaned.equipped.theme).toBe('theme_classic');

        const owned = equipItem({ ...base, owned_item_ids: ['theme_sketch'] }, 'theme_sketch');
        expect(sanitizeEquipped(owned)).toBe(owned);
    });
});

describe('forge', () =>
{
    const base = createInventory();

    it('accepts only missing items that have a shard price', () =>
    {
        expect(setForgeTarget(base, 'theme_ocean').forge_target_id).toBe('theme_ocean');
        expect(setForgeTarget(base, 'title_night_owl')).toBe(base);          // common: chest only
        expect(setForgeTarget(base, 'flame_tier_4')).toBe(base);             // milestone
        expect(setForgeTarget(base, 'not_an_item')).toBe(base);
        const owner = { ...base, owned_item_ids: ['theme_ocean'] };
        expect(setForgeTarget(owner, 'theme_ocean')).toBe(owner);
        expect(setForgeTarget(setForgeTarget(base, 'theme_ocean'), null).forge_target_id).toBeNull();
    });

    it('forgets a target that was owned meanwhile', () =>
    {
        const picked = setForgeTarget(base, 'theme_ocean');
        expect(getForgeTarget(picked)?.id).toBe('theme_ocean');
        expect(getForgeTarget({ ...picked, owned_item_ids: ['theme_ocean'] })).toBeNull();
    });

    it('adds shards for every completed session', () =>
    {
        expect(addSessionShards(addSessionShards(base)).shards).toBe(2 * FORGE_SHARDS_PER_SESSION);
    });

    it('buys the target once the shards cover it and empties the forge', () =>
    {
        const cost = SHARD_COST.rare ?? 0;
        const short = { ...setForgeTarget(base, 'theme_ocean'), shards: cost - 1 };
        expect(forgeTarget(short).result).toEqual({ ok: false, reason: 'not_enough_shards' });

        const { inventory, result } = forgeTarget({ ...short, shards: cost + 5 });
        expect(result).toEqual({ ok: true, shards_left: 5 });
        expect(inventory.owned_item_ids).toContain('theme_ocean');
        expect(inventory.forge_target_id).toBeNull();

        expect(forgeTarget(base).result.ok).toBe(false);
    });
});
