// store/ui-store.ts — Zustand store for ephemeral UI state

import { create } from 'zustand';
import type { ReconcileEvent } from '@/types/hcm';

export interface PendingMutation {
  locationId: string;
  days: number;
  startedAt: number;
}

export interface ReconcileWarning {
  id: string;
  locationId: string;
  locationName: string;
  cachedValue: number;
  actualValue: number;
  delta: number;
  isBonus: boolean;
}

interface UIState {
  // In-flight mutations keyed by locationId
  pendingMutations: Map<string, PendingMutation>;
  setPendingMutation: (locId: string, mutation: PendingMutation) => void;
  clearPendingMutation: (locId: string) => void;

  // Last fetch timestamps keyed by 'empId:locId'
  lastFetched: Map<string, number>;
  setLastFetched: (key: string, ts: number) => void;

  // Reconcile warnings
  reconcileWarnings: ReconcileWarning[];
  addReconcileWarning: (warning: Omit<ReconcileWarning, 'id'>) => void;
  dismissReconcileWarning: (id: string) => void;

  // Modal state
  requestModalOpen: boolean;
  requestModalLocationId: string | null;
  openRequestModal: (locationId: string) => void;
  closeRequestModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  pendingMutations: new Map(),
  setPendingMutation: (locId, mutation) =>
    set(state => {
      const next = new Map(state.pendingMutations);
      next.set(locId, mutation);
      return { pendingMutations: next };
    }),
  clearPendingMutation: (locId) =>
    set(state => {
      const next = new Map(state.pendingMutations);
      next.delete(locId);
      return { pendingMutations: next };
    }),

  lastFetched: new Map(),
  setLastFetched: (key, ts) =>
    set(state => {
      const next = new Map(state.lastFetched);
      next.set(key, ts);
      return { lastFetched: next };
    }),

  reconcileWarnings: [],
  addReconcileWarning: (warning) =>
    set(state => ({
      reconcileWarnings: [...state.reconcileWarnings, { ...warning, id: `warn-${Date.now()}` }],
    })),
  dismissReconcileWarning: (id) =>
    set(state => ({
      reconcileWarnings: state.reconcileWarnings.filter(w => w.id !== id),
    })),

  requestModalOpen: false,
  requestModalLocationId: null,
  openRequestModal: (locationId) => set({ requestModalOpen: true, requestModalLocationId: locationId }),
  closeRequestModal: () => set({ requestModalOpen: false, requestModalLocationId: null }),
}));
