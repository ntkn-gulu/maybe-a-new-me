// Entry of the shard forge demo. The demo reuses the real app stores, and the
// dev server shares localStorage with the real app on the same origin, so the
// stores are pointed at an in-memory storage BEFORE any store module loads:
// nothing the demo does can touch the real saved progress or inventory.

const memory = new Map<string, string>();

const MEMORY_STORAGE: Storage = {
    get length(): number
    {
        return memory.size;
    },
    clear: () => memory.clear(),
    getItem: (key) => memory.get(key) ?? null,
    key: (index) => [...memory.keys()][index] ?? null,
    removeItem: (key) =>
    {
        memory.delete(key);
    },
    setItem: (key, value) =>
    {
        memory.set(key, String(value));
    },
};

Object.defineProperty(window, 'localStorage', { value: MEMORY_STORAGE, configurable: true });

// Loaded only now, so every store sees the memory storage
void import('./shard_forge_demo');
