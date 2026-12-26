'use client'

import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import { useNetwork } from './network-context'
import { createInitialState, reducer, type Action } from './reducer'
import type { BusMindState } from './types'
export type { Action } from './reducer'

interface BusMindContextValue {
  state: BusMindState
  dispatch: Dispatch<Action>
}

const BusMindContext = createContext<BusMindContextValue | null>(null)

export function BusMindProvider({ children }: { children: ReactNode }) {
  const { snapshot } = useNetwork()
  const [state, dispatch] = useReducer((state: BusMindState, action: Action) => action.type === 'RESET_DEMO' ? { ...createInitialState(snapshot), view: state.view, corridorId: state.corridorId } : reducer(state, action), snapshot, createInitialState)
  return <BusMindContext.Provider value={{ state, dispatch }}>{children}</BusMindContext.Provider>
}

export function useBusMind() {
  const context = useContext(BusMindContext)
  if (!context) throw new Error('useBusMind must be used inside BusMindProvider')
  return context
}
