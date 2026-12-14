import { useEffect } from 'react';
import { addDays, compareDayKeys } from '../../core/day_key';
import { computeStreak, isDayKept } from '../../core/streak_engine';
import { useDayRecords, useTodayProgress } from '../../stores/progress_store';
import { useInventoryStore } from '../../stores/inventory_store';

// Gives the chests for keeping a day, once: as soon as yesterday (e.g. a late-night
// session finished after 4:00 AM) or today counts as kept, the inventory gets a daily
// chest, plus a silver one every 7th day in a row and a one-time milestone chest (with
// that tier's flame color) on a new flame tier. Renders nothing.

export function RewardGate()
{
    const records = useDayRecords();
    const today = useTodayProgress();
    const rewardKeptDay = useInventoryStore((state) => state.rewardKeptDay);

    useEffect(() =>
    {
        const candidates = [addDays(today.today, -1), today.today];
        for (const day_key of candidates)
        {
            const record = records.find((entry) => entry.day_key === day_key);
            if (!record || !isDayKept(record))
            {
                continue;
            }
            const up_to_day = records.filter((entry) => compareDayKeys(entry.day_key, day_key) <= 0);
            const day_streak = computeStreak(up_to_day, day_key).current_streak;
            if (day_streak > 0)
            {
                rewardKeptDay(day_key, day_streak - 1, day_streak);
            }
        }
    }, [records, today.today, rewardKeptDay]);

    return null;
}
