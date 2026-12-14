import type { DayKey } from './types';

// Backup file: everything the app saved (history, items, settings) in one
// JSON file the user keeps in Files / Drive, so changing phones or deleting
// the home screen app does not wipe the streak. Pure: the browser side reads
// and writes localStorage and the file; this only builds and checks the text.
//
// File shape: { app, format_version, exported_at, stores: { <storage key>: <saved store> } }
// where each saved store is what zustand persist wrote: { state, version }.

export const BACKUP_APP_ID = 'maybe-a-new-me';
export const BACKUP_FORMAT_VERSION = 1;
const MIN_BACKUP_YEAR = 2020;
const MAX_BACKUP_YEAR = 2100;
const DAY_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface BackupFile
{
    app: string;
    format_version: number;
    exported_at: string;              // ISO time
    stores: Record<string, unknown>;
}

// What a backup holds, shown before restoring it
export interface BackupSummary
{
    exported_at: string;
    session_count: number;          // finished focus sessions
    item_count: number;             // items won (defaults not counted)
}

export type BackupProblem = 'not_json' | 'not_backup' | 'newer_version' | 'missing_data';

export type BackupReadResult =
    | { ok: true; entries: Record<string, string>; summary: BackupSummary }
    | { ok: false; problem: BackupProblem };

export function getBackupFileName(day_key: DayKey): string
{
    return `new-me-backup-${day_key}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown>
{
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// A saved zustand store: an object with a `state` object inside (and optional finite version)
function isSavedStore(value: unknown): value is { state: Record<string, unknown>; version?: number }
{
    if (!isRecord(value) || !isRecord(value.state))
    {
        return false;
    }
    if (value.version !== undefined && (typeof value.version !== 'number' || !Number.isFinite(value.version)))
    {
        return false;
    }
    return true;
}

function isValidDayKey(value: unknown): value is DayKey
{
    if (typeof value !== 'string')
    {
        return false;
    }
    const match = DAY_KEY_PATTERN.exec(value);
    if (!match)
    {
        return false;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < MIN_BACKUP_YEAR || year > MAX_BACKUP_YEAR || month < 1 || month > 12 || day < 1 || day > 31)
    {
        return false;
    }
    const check = new Date(Date.UTC(year, month - 1, day));
    return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
}

function isScheduleArray(value: unknown): boolean
{
    return Array.isArray(value) && value.length > 0 && value.every((entry) => isRecord(entry) && isValidDayKey(entry.effective_day_key));
}

function isValidProgressStore(store: { state: Record<string, unknown> }): boolean
{
    const { state } = store;
    if (state.first_day_key !== undefined && !isValidDayKey(state.first_day_key))
    {
        return false;
    }
    if (state.sessions !== undefined && !Array.isArray(state.sessions))
    {
        return false;
    }
    if (state.sport_check_ins !== undefined && !Array.isArray(state.sport_check_ins))
    {
        return false;
    }
    if (state.goal_schedule !== undefined && !isScheduleArray(state.goal_schedule))
    {
        return false;
    }
    if (state.sport_weekday_schedule !== undefined && !isScheduleArray(state.sport_weekday_schedule))
    {
        return false;
    }
    return true;
}

function isValidInventoryStore(store: { state: Record<string, unknown> }): boolean
{
    const { state } = store;
    if (state.owned_item_ids !== undefined && (!Array.isArray(state.owned_item_ids) || !state.owned_item_ids.every((id) => typeof id === 'string')))
    {
        return false;
    }
    if (state.shards !== undefined && (typeof state.shards !== 'number' || !Number.isFinite(state.shards) || state.shards < 0))
    {
        return false;
    }
    if (state.pending_chests !== undefined && !Array.isArray(state.pending_chests))
    {
        return false;
    }
    if (state.equipped !== undefined && !isRecord(state.equipped))
    {
        return false;
    }
    if (state.pity !== undefined)
    {
        if (!isRecord(state.pity))
        {
            return false;
        }
        const { since_epic, since_legendary } = state.pity;
        if (typeof since_epic !== 'number' || !Number.isFinite(since_epic) || typeof since_legendary !== 'number' || !Number.isFinite(since_legendary))
        {
            return false;
        }
    }
    return true;
}

function isValidOptionalStore(key: string, store: { state: Record<string, unknown> }): boolean
{
    const { state } = store;
    if (key === 'mnm-ambient' && state.mix !== undefined)
    {
        if (!isRecord(state.mix) || !Array.isArray(state.mix.active) || !isRecord(state.mix.levels))
        {
            return false;
        }
    }
    if (key === 'mnm-music' && state.track_by_channel !== undefined && !isRecord(state.track_by_channel))
    {
        return false;
    }
    return true;
}

// Length of an array field of a saved store (0 when missing), counting only
// the entries `keep` accepts
function countArray(store: unknown, field: string, keep: (entry: unknown) => boolean = () => true): number
{
    if (!isSavedStore(store))
    {
        return 0;
    }
    const value = store.state[field];
    return Array.isArray(value) ? value.filter(keep).length : 0;
}

function isCompletedSession(entry: unknown): boolean
{
    return isRecord(entry) && entry.status === 'completed';
}

// `saved` = storage key → the raw text in storage (unreadable entries are skipped)
export function createBackup(saved: Record<string, string>, exported_at: string): BackupFile
{
    const stores: Record<string, unknown> = {};
    for (const [key, text] of Object.entries(saved))
    {
        try
        {
            const value: unknown = JSON.parse(text);
            if (isSavedStore(value))
            {
                stores[key] = value;
            }
        }
        catch
        {
            // A broken entry is left out rather than breaking the whole backup
        }
    }
    return { app: BACKUP_APP_ID, format_version: BACKUP_FORMAT_VERSION, exported_at, stores };
}

// Checks a chosen file. `required_keys` must all be there (the history and
// the items), others are taken when present. `session_key` / `item_key`
// point at the stores the summary counts from.
export function readBackup(text: string, required_keys: readonly string[], counts_from: { session_key: string; item_key: string }): BackupReadResult
{
    let parsed: unknown;
    try
    {
        parsed = JSON.parse(text);
    }
    catch
    {
        return { ok: false, problem: 'not_json' };
    }
    if (!isRecord(parsed) || parsed.app !== BACKUP_APP_ID || typeof parsed.format_version !== 'number' || !isRecord(parsed.stores))
    {
        return { ok: false, problem: 'not_backup' };
    }
    if (parsed.format_version > BACKUP_FORMAT_VERSION)
    {
        return { ok: false, problem: 'newer_version' };
    }

    const stores = parsed.stores;
    if (required_keys.some((key) => !isSavedStore(stores[key])))
    {
        return { ok: false, problem: 'missing_data' };
    }
    const progress_store = stores[counts_from.session_key];
    const inventory_store = stores[counts_from.item_key];
    if (isSavedStore(progress_store) && !isValidProgressStore(progress_store))
    {
        return { ok: false, problem: 'missing_data' };
    }
    if (isSavedStore(inventory_store) && !isValidInventoryStore(inventory_store))
    {
        return { ok: false, problem: 'missing_data' };
    }

    const entries: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const [key, value] of Object.entries(stores))
    {
        if (isSavedStore(value) && isValidOptionalStore(key, value))
        {
            entries[key] = JSON.stringify(value);
        }
    }
    return {
        ok: true,
        entries,
        summary: {
            exported_at: typeof parsed.exported_at === 'string' ? parsed.exported_at : '',
            session_count: countArray(stores[counts_from.session_key], 'sessions', isCompletedSession),
            item_count: countArray(stores[counts_from.item_key], 'owned_item_ids'),
        },
    };
}
