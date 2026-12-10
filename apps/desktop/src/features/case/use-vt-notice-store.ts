import { create } from "zustand";

type VtNoticeState = { acknowledged: boolean; acknowledge: () => void };

/** Whether the VirusTotal notice was confirmed this session; shown before the first lookup. */
export const useVtNoticeStore = create<VtNoticeState>((set) => ({
  acknowledged: false,
  acknowledge: () => set({ acknowledged: true }),
}));
