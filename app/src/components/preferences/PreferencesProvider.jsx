import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';

const PreferencesContext = createContext(null);
const stored = (key, values, fallback) => {
  const value = localStorage.getItem(`konvertin:${key}`);
  return values.includes(value) ? value : fallback;
};

export default function PreferencesProvider({ children }) {
  const { user, updateUser } = useAuth();
  const [language, setLanguage] = useState(() => stored('language', ['id', 'en'], 'id'));
  const [theme, setTheme] = useState(() => stored('theme', ['light', 'dark'], 'light'));
  useEffect(() => {
    if (['id', 'en'].includes(user?.ui_language)) setLanguage(user.ui_language);
    if (['light', 'dark'].includes(user?.ui_theme)) setTheme(user.ui_theme);
  }, [user?.id, user?.ui_language, user?.ui_theme]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    document.documentElement.lang = language;
    localStorage.setItem('konvertin:language', language);
    localStorage.setItem('konvertin:theme', theme);
  }, [language, theme]);
  useEffect(() => {
    const sync = event => {
      if (event.key === 'konvertin:language' && ['id', 'en'].includes(event.newValue)) setLanguage(event.newValue);
      if (event.key === 'konvertin:theme' && ['light', 'dark'].includes(event.newValue)) setTheme(event.newValue);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const change = async patch => {
    if (user) await updateUser(patch);
    if (['id', 'en'].includes(patch.ui_language)) setLanguage(patch.ui_language);
    if (['light', 'dark'].includes(patch.ui_theme)) setTheme(patch.ui_theme);
  };
  const t = (id, en) => language === 'en' ? en : id;
  return <PreferencesContext.Provider value={{ language, theme, change, t }}>{children}</PreferencesContext.Provider>;
}

export const usePreferences = () => useContext(PreferencesContext);