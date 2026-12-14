import { useSettingsStore } from '../src/stores/settings_store';

// Texts the shard forge adds (VI + EN). Kept with the demo for now; when the
// forge moves into the app every key goes into src/i18n/strings.ts.

const VI = {
    forge_kicker: 'Lò rèn',
    forge_change: 'Đổi',
    forge_empty_title: 'Lò đang nguội',
    forge_empty_words: 'Chọn một món bạn muốn. Mảnh Lửa từ phiên học và đồ trùng sẽ đổ thẳng vào nó.',
    forge_pick: 'Chọn món để rèn',
    forge_progress: '{n} / {cost} mảnh',
    forge_sessions_left: 'Còn khoảng {n} phiên học',
    forge_ready: 'Đủ mảnh rồi, rèn thôi!',
    forge_hold: 'Giữ để rèn',
    forge_gain_session: '+{n}',
    picker_title: 'Chọn món để rèn',
    picker_words: 'Đổi món lúc nào cũng được, Mảnh Lửa vẫn giữ nguyên.',
    picker_cost: '{n} mảnh',
    picker_empty: 'Bạn đã có hết món ở độ hiếm này.',
    reveal_kicker: 'Rèn từ {n} Mảnh Lửa',
    reveal_ribbon: 'Rèn xong!',
    reveal_next: 'Rèn món tiếp',
    demo_title: 'Bảng thử',
    demo_session: '+1 phiên học',
    demo_duplicate_rare: 'Trùng Hiếm',
    demo_duplicate_epic: 'Trùng Sử Thi',
    demo_fill: 'Đầy lò',
    demo_clear: 'Bỏ món',
    demo_reset: 'Làm lại',
    demo_note: 'Demo chạy trong bộ nhớ, không đụng dữ liệu thật của app.',
    demo_rest: 'Phần còn lại của tab Phần thưởng giữ nguyên',
};

const EN: Record<keyof typeof VI, string> = {
    forge_kicker: 'The forge',
    forge_change: 'Change',
    forge_empty_title: 'The forge is cold',
    forge_empty_words: 'Pick something you want. Flame Shards from sessions and duplicates go straight into it.',
    forge_pick: 'Pick something to forge',
    forge_progress: '{n} / {cost} shards',
    forge_sessions_left: 'About {n} {n|session|sessions} to go',
    forge_ready: 'Enough shards, let’s forge!',
    forge_hold: 'Hold to forge',
    forge_gain_session: '+{n}',
    picker_title: 'Pick what to forge',
    picker_words: 'Switch any time, your Flame Shards stay.',
    picker_cost: '{n} shards',
    picker_empty: 'You already own everything of this rarity.',
    reveal_kicker: 'Forged from {n} Flame Shards',
    reveal_ribbon: 'Forged!',
    reveal_next: 'Forge another',
    demo_title: 'Test panel',
    demo_session: '+1 session',
    demo_duplicate_rare: 'Rare duplicate',
    demo_duplicate_epic: 'Epic duplicate',
    demo_fill: 'Fill it',
    demo_clear: 'Clear pick',
    demo_reset: 'Reset',
    demo_note: 'The demo runs in memory and never touches the app’s real data.',
    demo_rest: 'The rest of the Rewards tab stays the same',
};

export type ForgeTextKey = keyof typeof VI;

// Same placeholder rules as translate(): {name} and {name|singular|plural}
function fill(text: string, params?: Record<string, number>): string
{
    if (!params)
    {
        return text;
    }
    let result = text.replace(/\{(\w+)\|([^|{}]*)\|([^{}]*)\}/g, (_, name: string, one: string, many: string) =>
        (params[name] === 1 ? one : many));
    for (const [name, value] of Object.entries(params))
    {
        result = result.replaceAll(`{${name}}`, String(value));
    }
    return result;
}

export function useForgeText(): (key: ForgeTextKey, params?: Record<string, number>) => string
{
    const language = useSettingsStore((state) => state.language);
    const table = language === 'vi' ? VI : EN;
    return (key, params) => fill(table[key], params);
}
