import { SAVE_STORAGE_KEY } from './types';

export type SaveStore = Pick<Storage, 'getItem' | 'setItem'>;
let provider: SaveStore | undefined;
let protectedSave = false;
let restoring = false;
let unavailable = false;

export function useSaveStore(store?: SaveStore) {
  provider = store;
  protectedSave = restoring = unavailable = false;
}

export function readProgress(): string | null {
  return (provider ?? window.localStorage).getItem(SAVE_STORAGE_KEY);
}

// Never overwrite an unreadable or newer save during autosave or teardown.
export function protectProgress() {
  protectedSave = true;
}

export function saveUnavailable() {
  return protectedSave || unavailable;
}

export function writeProgress(json: string, action: 'save' | 'restore' | 'reset' = 'save'): boolean {
  if (restoring || (protectedSave && action === 'save')) return false;
  try {
    const store = provider ?? window.localStorage;
    store.setItem(SAVE_STORAGE_KEY, json);
    restoring = action === 'restore';
    protectedSave = unavailable = false;
    return true;
  } catch {
    unavailable = true;
    return false;
  }
}
