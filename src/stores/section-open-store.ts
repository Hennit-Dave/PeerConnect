import { create } from 'zustand';

/** The collapsible groups, each with a stable id. */
export type SectionKey =
  'sessions-upcoming' | 'sessions-past' | 'requests-own' | 'chats-active' | 'chats-closed';

/** Only the groups the user has opened or closed. Every other group follows its default. */
export type SectionOpenState = Partial<Record<SectionKey, boolean>>;

export function isSectionOpen(
  state: SectionOpenState,
  key: SectionKey,
  defaultOpen: boolean,
): boolean {
  return state[key] ?? defaultOpen;
}

export function toggleSection(
  state: SectionOpenState,
  key: SectionKey,
  defaultOpen: boolean,
): SectionOpenState {
  return { ...state, [key]: !isSectionOpen(state, key, defaultOpen) };
}

type SectionOpenStore = {
  openState: SectionOpenState;
  toggle: (key: SectionKey, defaultOpen: boolean) => void;
  reset: () => void;
};

/**
 * UI state only (B-04). It lives in memory, so a choice survives moving between pages and is
 * gone after a full reload. Sign-out resets it (CS-01).
 */
export const useSectionOpenStore = create<SectionOpenStore>()((set) => ({
  openState: {},
  toggle: (key, defaultOpen) =>
    set((store) => ({ openState: toggleSection(store.openState, key, defaultOpen) })),
  reset: () => set({ openState: {} }),
}));
