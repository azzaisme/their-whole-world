// Pause and focus: the game stops its story clock and sound while the tab is hidden, and
// resuming does not replay the missed time. Kept tiny on purpose.

let paused = document.hidden;
const listeners = new Set();
document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    listeners.forEach(f => f({ paused, hostMuted: false }));
});

export const platform = {
    get paused() {
        return paused;
    },
    onChange(f) {
        listeners.add(f);
        f({ paused, hostMuted: false });
        return () => listeners.delete(f);
    }
};
