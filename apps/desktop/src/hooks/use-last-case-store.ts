import { create } from "zustand";

type LastCaseState = { id: string | null; setId: (id: string | null) => void };

/** Case the user came from; lets Settings/Accounts keep showing its menu. UI-only, not persisted. */
export const useLastCaseStore = create<LastCaseState>((set) => ({
  id: null,
  setId: (id) => set({ id }),
}));
