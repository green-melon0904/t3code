import { create } from "zustand";

/** The tag the thread list is narrowed to. Not saved, so a restart always lists every thread. */
export const useSidebarTagFilterStore = create<{ readonly tag: string | null }>(() => ({
  tag: null,
}));
