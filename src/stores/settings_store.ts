import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setSfxEnabled, setSfxVolume } from '../sound/sfx_engine';
import { setHapticEnabled } from '../sound/haptic_hack';
import type { Language } from '../i18n/strings';
import { DEFAULT_DATE_FORMAT, type DateFormat } from '../i18n/date_format';
import type { AppTheme } from './active_theme';
import type { DayKey } from '../core/types';

// User preferences that survive app restarts (saved to localStorage).

interface SettingsState
{
    language: Language;
    is_sound_enabled: boolean;
    sfx_volume: number;          // 0..1
    is_haptic_enabled: boolean;  // experimental iOS switch haptic
    is_dev_mode: boolean;        // hidden: sessions run 25x faster for testing
    date_format: DateFormat;     // dd/mm or mm/dd
    dev_theme: AppTheme | null;  // dev mode only: preview a theme without owning it (null = the equipped one)
    is_dev_unlock_all: boolean;  // dev mode only: every item can be equipped, owned or not (nothing is added to the inventory)
    has_seen_onboarding: boolean; // the first-run walkthrough was finished (Settings can replay it)
    is_replaying_onboarding: boolean; // true only while replaying from Settings (not persisted)
    last_backup_day: DayKey | null; // day the last backup file was saved (null = never)

    setLanguage: (language: Language) => void;
    setSoundEnabled: (enabled: boolean) => void;
    setSfxVolume: (volume: number) => void;
    setHapticEnabled: (enabled: boolean) => void;
    toggleDevMode: () => void;
    setDateFormat: (format: DateFormat) => void;
    setDevTheme: (theme: AppTheme | null) => void;
    toggleDevUnlockAll: () => void;
    finishOnboarding: () => void;
    replayOnboarding: () => void;
    cancelOnboardingReplay: () => void;
    markBackupSaved: (day_key: DayKey) => void;
}

export const SETTINGS_STORAGE_KEY = 'mnm-settings';
// Dev tools (25x timer, free chests, unlock all) only exist in development builds
export const IS_DEV_TOOLS_ENABLED = import.meta.env.DEV;
// 1: the old "paper_ink" theme no longer exists
// 2: the theme comes from the equipped item; the old setting becomes the dev preview
// 3: onboarding exists; people who already use the app skip it
const SETTINGS_STORAGE_VERSION = 3;

function clampVolume(volume: number): number
{
    return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.8;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set) => ({
            language: 'en',               // new installs start in English (Settings switches to Vietnamese)
            is_sound_enabled: true,
            sfx_volume: 0.8,
            is_haptic_enabled: true,
            is_dev_mode: false,
            date_format: DEFAULT_DATE_FORMAT,
            dev_theme: null,
            is_dev_unlock_all: false,
            has_seen_onboarding: false,
            is_replaying_onboarding: false,
            last_backup_day: null,

            setLanguage: (language) => set({ language }),
            setSoundEnabled: (enabled) => set({ is_sound_enabled: enabled }),
            setSfxVolume: (volume) => set({ sfx_volume: clampVolume(volume) }),
            setHapticEnabled: (enabled) => set({ is_haptic_enabled: enabled }),
            toggleDevMode: () => set((state) => (IS_DEV_TOOLS_ENABLED ? { is_dev_mode: !state.is_dev_mode } : { is_dev_mode: false })),
            setDateFormat: (format) => set({ date_format: format }),
            setDevTheme: (theme) => set({ dev_theme: IS_DEV_TOOLS_ENABLED ? theme : null }),
            toggleDevUnlockAll: () => set((state) => (IS_DEV_TOOLS_ENABLED ? { is_dev_unlock_all: !state.is_dev_unlock_all } : { is_dev_unlock_all: false })),
            finishOnboarding: () => set({ has_seen_onboarding: true, is_replaying_onboarding: false }),
            replayOnboarding: () => set({ has_seen_onboarding: false, is_replaying_onboarding: true }),
            cancelOnboardingReplay: () => set({ has_seen_onboarding: true, is_replaying_onboarding: false }),
            markBackupSaved: (day_key) => set({ last_backup_day: day_key }),
        }),
        {
            name: SETTINGS_STORAGE_KEY,
            version: SETTINGS_STORAGE_VERSION,
            migrate: migrateSettings,
            partialize: (state) => ({
                language: state.language,
                is_sound_enabled: state.is_sound_enabled,
                sfx_volume: state.sfx_volume,
                is_haptic_enabled: state.is_haptic_enabled,
                is_dev_mode: state.is_dev_mode,
                date_format: state.date_format,
                dev_theme: state.dev_theme,
                is_dev_unlock_all: state.is_dev_unlock_all,
                has_seen_onboarding: state.has_seen_onboarding,
                last_backup_day: state.last_backup_day,
            }),
            merge: (persisted, current) =>
            {
                const saved = (persisted && typeof persisted === 'object' ? persisted : {}) as Partial<SettingsState>;
                const merged: SettingsState = {
                    ...current,
                    ...saved,
                    sfx_volume: clampVolume(saved.sfx_volume ?? current.sfx_volume),
                };
                if (!IS_DEV_TOOLS_ENABLED)
                {
                    merged.is_dev_mode = false;
                    merged.dev_theme = null;
                    merged.is_dev_unlock_all = false;
                }
                return merged;
            },
        },
    ),
);

// Saved settings from older versions:
// - before 2: a previewed sketch theme stays as the dev preview, any other old theme value is dropped
// - before 3: saved settings mean the app is already in use, so onboarding is skipped
function migrateSettings(persisted: unknown, version: number): SettingsState
{
    if (!persisted || typeof persisted !== 'object')
    {
        return {} as SettingsState;
    }
    const state = { ...(persisted as SettingsState & { theme?: string }) };
    if (version < 2)
    {
        state.dev_theme = state.theme === 'sketch' ? 'sketch' : null;
        delete state.theme;
    }
    if (version < 3)
    {
        state.has_seen_onboarding = true;
    }
    return state;
}

// Keep engines and the <html lang> attribute in sync with the store
// (runs once at startup and again on every change).
function applySettings(state: SettingsState): void
{
    setSfxEnabled(state.is_sound_enabled);
    setSfxVolume(state.sfx_volume);
    setHapticEnabled(state.is_haptic_enabled);
    document.documentElement.lang = state.language;
}

applySettings(useSettingsStore.getState());
useSettingsStore.subscribe(applySettings);
