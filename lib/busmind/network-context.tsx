'use client'
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { findCorridor, type NetworkSnapshot } from './network'

const NetworkContext = createContext<NetworkSnapshot | null>(null)

export function NetworkProvider({ snapshot, children }: { snapshot: NetworkSnapshot; children: ReactNode }) {
  return <NetworkContext.Provider value={snapshot}>{children}</NetworkContext.Provider>
}

export function useNetwork() {
  const snapshot = useContext(NetworkContext)
  if (!snapshot) throw new Error('NetworkProvider missing')
  return useMemo(() => ({
    snapshot,
    CORRIDORS: snapshot.corridors,
    getCorridor: (id: string) => findCorridor(snapshot.corridors, id),
  }), [snapshot])
}
