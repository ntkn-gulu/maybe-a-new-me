import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import { App } from './app';
import { unlockAudio } from './sound/sfx_engine';
import { isAudioStale } from './sound/audio_context';
// Fonts and stylesheets load before active_theme so --color-bg is ready on startup.
// Fonts are bundled (not loaded from Google) so the PWA works offline.
// Each file includes the Vietnamese subset.
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource/patrick-hand/400.css';         // handwriting for the sketch theme
import './styles/global.css';
import './styles/palettes.css';
import './styles/sketch_theme.css';
import './stores/settings_store';
import './stores/active_theme';                  // keeps <html data-theme / data-palette> in sync
import { useFocusStore } from './stores/focus_store';

// iOS only allows audio after a real user activation. On touch screens that is
// touchend/click (not pointerdown), so listen to all of them; also re-unlock
// whenever the context goes stale after returning from the background.
let has_unlocked_once = false;
function handleAudioUnlock(): void
{
    if (!has_unlocked_once || isAudioStale())
    {
        has_unlocked_once = true;
        unlockAudio();
    }
}

const UNLOCK_EVENTS = ['pointerdown', 'touchend', 'click'] as const;
for (const event_name of UNLOCK_EVENTS)
{
    window.addEventListener(event_name, handleAudioUnlock, { passive: true });
}

// A session that was running when the app closed is judged now (time closed = time away)
useFocusStore.getState().recoverAfterReload();

// The service worker is registered automatically by vite-plugin-pwa (registerType: autoUpdate).
createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <MotionConfig reducedMotion="user">
            <App />
        </MotionConfig>
    </StrictMode>,
);
