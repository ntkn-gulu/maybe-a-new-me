import { useEffect } from 'react';
import { useFocusStore } from '../../stores/focus_store';

// While a session runs: tick once a second and report when the app is
// hidden or shown again. The rules themselves live in core/session_rules.

const TICK_INTERVAL_MS = 1000;

export function useFocusGuard(): void
{
    const is_running = useFocusStore((state) => state.session?.status === 'running');

    useEffect(() =>
    {
        if (!is_running)
        {
            return;
        }
        const { tick, appHidden, appVisible } = useFocusStore.getState();

        function handleVisibility(): void
        {
            if (document.visibilityState === 'hidden')
            {
                appHidden();
            }
            else
            {
                appVisible();
            }
        }

        // pagehide covers iOS cases where visibilitychange is skipped (app swiped away);
        // pageshow pairs with it so bfcache / cancelled swipe-aways never leave away_since stuck
        function handlePageHide(): void
        {
            appHidden();
        }

        function handlePageShow(): void
        {
            appVisible();
        }

        function guardedTick(): void
        {
            const current = useFocusStore.getState().session;
            if (current?.away_since !== null && document.visibilityState === 'visible')
            {
                appVisible();
                return;
            }
            tick();
        }

        const interval_id = window.setInterval(guardedTick, TICK_INTERVAL_MS);
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('pagehide', handlePageHide);
        window.addEventListener('pageshow', handlePageShow);
        guardedTick();

        return () =>
        {
            window.clearInterval(interval_id);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('pagehide', handlePageHide);
            window.removeEventListener('pageshow', handlePageShow);
        };
    }, [is_running]);
}
