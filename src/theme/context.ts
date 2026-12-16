import { createContext } from 'react';

import type { ThemeContextValue } from './types';

/**
 * Context obyekti alohida faylda — `AmbientBackground` ham, `ThemeProvider`
 * ham shundan import qiladi. Bitta faylda bo‘lsa aylanma import (require
 * cycle) chiqadi: ThemeContext -> AmbientBackground -> ThemeContext.
 * Release bundle’da import tartibiga qarab `glass` undefined bo‘lishi mumkin.
 */
export const ThemeContext = createContext<ThemeContextValue | null>(null);
