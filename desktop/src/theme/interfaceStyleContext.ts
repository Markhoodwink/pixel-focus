import { createContext, useContext } from 'react';
import { InterfaceStyle } from '@pixel-focus/shared';

export const InterfaceStyleContext = createContext<InterfaceStyle>('glass');

export function useInterfaceStyle(): InterfaceStyle {
  return useContext(InterfaceStyleContext);
}
