import { useEffect, useState } from 'react';
import { DAY_START_HOUR, getDayKey } from '../core/day_key';
import type { DayKey, Device } from '../core/types';

// Browser-side helpers that feed real time / device info into the pure core.

const ROLLOVER_BUFFER_MS = 1000;

// App day for a moment, using this device's time zone at that moment
export function getDayKeyAt(epoch_ms: number): DayKey
{
    return getDayKey(epoch_ms, new Date(epoch_ms).getTimezoneOffset());
}

export function getTodayKey(): DayKey
{
    return getDayKeyAt(Date.now());
}

// Milliseconds until the next local 4:00 AM day rollover
function msUntilNextDayRollover(): number
{
    const now = new Date();
    const next = new Date(now);
    next.setHours(DAY_START_HOUR, 0, 0, 0);
    if (next.getTime() <= now.getTime())
    {
        next.setDate(next.getDate() + 1);
    }
    return Math.max(ROLLOVER_BUFFER_MS, next.getTime() - now.getTime() + ROLLOVER_BUFFER_MS);
}

// Reactive app day key: updates automatically at 4:00 AM and when returning to the tab
export function useTodayKey(): DayKey
{
    const [today, setToday] = useState<DayKey>(getTodayKey);

    useEffect(() =>
    {
        function refresh(): void
        {
            const next_today = getTodayKey();
            setToday((current) => (current === next_today ? current : next_today));
        }

        const timer = window.setTimeout(refresh, msUntilNextDayRollover());
        function handleVisibility(): void
        {
            if (document.visibilityState === 'visible')
            {
                refresh();
            }
        }
        document.addEventListener('visibilitychange', handleVisibility);
        return () =>
        {
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [today]);

    return today;
}

// Phones get the strict leave-the-app rule; desktops get extra presence checks
export function detectDevice(): Device
{
    const is_touch_first = window.matchMedia('(pointer: coarse)').matches;
    return is_touch_first ? 'phone' : 'desktop';
}

export function createId(): string
{
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
