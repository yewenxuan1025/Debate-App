import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { DebateRecord } from '../types'

const MAX_HISTORY = 20

export interface HistoryState {
  records: DebateRecord[]
  add: (r: DebateRecord) => void
  remove: (id: string) => void
  clear: () => void
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      records: [],
      add: (r) =>
        set((s) => ({
          records: [r, ...s.records.filter((x) => x.id !== r.id)].slice(0, MAX_HISTORY),
        })),
      remove: (id) => set((s) => ({ records: s.records.filter((x) => x.id !== id) })),
      clear: () => set({ records: [] }),
    }),
    { name: 'debate.history.v1' },
  ),
)
