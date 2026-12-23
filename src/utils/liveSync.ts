const CHANNEL_NAME = 'tls_live_sync';
const STORAGE_KEY = 'tls_live_sync_ts';
const DOM_EVENT_NAME = 'tls:live-sync';

type LiveSyncListener = () => void;

let sharedChannel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!sharedChannel) {
    try {
      sharedChannel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return sharedChannel;
}

/**
 * Memberi tahu semua tab/komponen publik bahwa pengelola web baru saja
 * menyimpan atau menerbitkan perubahan, sehingga data langsung diperbarui
 * tanpa user harus refresh halaman.
 */
export function notifyLiveContentUpdated(scope = 'all'): void {
  if (typeof window === 'undefined') return;
  const payload = { scope, ts: Date.now() };

  try {
    window.dispatchEvent(new CustomEvent(DOM_EVENT_NAME, { detail: payload }));
  } catch {
    // Ignore CustomEvent issues in restricted environments
  }

  try {
    const channel = getChannel();
    channel?.postMessage(payload);
  } catch {
    // Ignore BroadcastChannel failures
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export function subscribeLiveContentUpdates(
  listener: LiveSyncListener,
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleDomEvent = () => listener();
  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener(DOM_EVENT_NAME, handleDomEvent);
  window.addEventListener('storage', handleStorageEvent);

  const channel = getChannel();
  const handleMessage = () => listener();
  channel?.addEventListener('message', handleMessage);

  return () => {
    window.removeEventListener(DOM_EVENT_NAME, handleDomEvent);
    window.removeEventListener('storage', handleStorageEvent);
    channel?.removeEventListener('message', handleMessage);
  };
}
