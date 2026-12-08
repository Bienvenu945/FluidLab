import { createContext, ReactNode, useContext, useEffect } from 'react';
import { FluidLabLocale, FluidLabMessages, getMessages } from './translations';

const I18nContext = createContext<FluidLabMessages>(getMessages('fr'));

export function I18nProvider({
  locale = 'fr',
  children,
}: {
  locale?: FluidLabLocale;
  children: ReactNode;
}) {
  const messages = getMessages(locale);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = messages.locale;
    }
  }, [messages.locale]);

  return <I18nContext.Provider value={messages}>{children}</I18nContext.Provider>;
}

export function useI18n(): FluidLabMessages {
  return useContext(I18nContext);
}
