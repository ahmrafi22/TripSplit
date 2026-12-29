'use client';

import { createContext, useContext } from 'react';
import { TripType } from './types';

const TripTypeContext = createContext<TripType | null>(null);

/** Tells everything inside which type of trip it belongs to. */
export const TripTypeProvider = TripTypeContext.Provider;

export const useTripType = () => useContext(TripTypeContext);
