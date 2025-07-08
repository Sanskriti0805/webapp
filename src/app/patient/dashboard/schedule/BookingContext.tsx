import React, { createContext, useReducer, useContext, ReactNode, Dispatch } from 'react'

interface BookingState {
  guestName: string
  guestEmail: string
  guestPhone: string
}

const initialState: BookingState = {
  guestName: '',
  guestEmail: '',
  guestPhone: '',
}

type BookingAction =
  | { type: 'SET_GUEST_INFO'; payload: { guestName: string; guestEmail: string; guestPhone: string } }
  | { type: 'RESET' }

function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  switch (action.type) {
    case 'SET_GUEST_INFO':
      return { ...state, ...action.payload }
    case 'RESET':
      return initialState
    default:
      return state
  }
}

const BookingContext = createContext<{
  state: BookingState
  dispatch: Dispatch<BookingAction>
}>({ state: initialState, dispatch: () => undefined })

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(bookingReducer, initialState)
  return (
    <BookingContext.Provider value={{ state, dispatch }}>
      {children}
    </BookingContext.Provider>
  )
}

export function useBookingContext() {
  return useContext(BookingContext)
} 