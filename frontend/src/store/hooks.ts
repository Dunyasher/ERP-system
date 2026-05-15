import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import { useMemo } from 'react';
import type { RootState, AppDispatch } from './index';
import { toggleTheme, setLightMode, setDarkMode, setTheme } from './slices/themeSlice';

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// Custom hooks for common selectors
export const useAuth = () => {
  const auth = useAppSelector((state) => state.auth);
  return useMemo(() => ({
    user: auth.user,
    token: auth.token,
    loading: auth.loading,
    error: auth.error,
    isAuthenticated: !!auth.user && !!auth.token,
  }), [auth.user, auth.token, auth.loading, auth.error]);
};

export const useTheme = () => {
  const { theme } = useAppSelector((state) => state.theme);
  const dispatch = useAppDispatch();
  
  return useMemo(() => ({
    theme,
    toggleTheme: () => dispatch(toggleTheme()),
    setLightMode: () => dispatch(setLightMode()),
    setDarkMode: () => dispatch(setDarkMode()),
    setTheme: (newTheme: string) => dispatch(setTheme(newTheme)),
  }), [theme, dispatch]);
};
