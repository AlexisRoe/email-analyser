import { create } from "zustand";
import { type Filters, NO_FILTERS } from "./cases";

type InboxState = Filters & {
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  reset: () => void;
};

/** Filter choices of the home page (UI state only). */
export const useInboxStore = create<InboxState>((set) => ({
  ...NO_FILTERS,
  setFilter: (key, value) => set({ [key]: value } as Pick<Filters, typeof key>),
  reset: () => set(NO_FILTERS),
}));
