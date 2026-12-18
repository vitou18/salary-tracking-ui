import '@fontsource-variable/inter';
import '@fontsource/noto-sans-khmer/400.css';
import '@fontsource/noto-sans-khmer/500.css';
import '@fontsource/noto-sans-khmer/600.css';
import '@fontsource/noto-sans-khmer/700.css';
import '../src/styles/tailwind.css';
import { withThemeByClassName } from '@storybook/addon-themes';
import type { Decorator, Preview } from '@storybook/react';
import { useEffect, type ReactNode } from 'react';
import i18n from '../src/i18n';

/** Toolbar language switch: renders every story in English or Khmer. */
function LanguageFrame({ lng, children }: { lng: string; children: ReactNode }) {
  useEffect(() => {
    void i18n.changeLanguage(lng);
  }, [lng]);
  return children;
}

const withLanguage: Decorator = (Story, context) => (
  <LanguageFrame lng={context.globals.locale as string}>
    <Story />
  </LanguageFrame>
);

const preview: Preview = {
  globalTypes: {
    locale: {
      description: 'Language',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'km', title: 'ខ្មែរ' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: 'en' },
  decorators: [
    withThemeByClassName({
      themes: { light: '', dark: 'dark' },
      defaultTheme: 'light',
      parentSelector: 'html',
    }),
    withLanguage,
  ],
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true }, // the page colour comes from the theme
    controls: { matchers: { color: /(background|color)$/i } },
    a11y: { element: '#storybook-root' },
  },
};

export default preview;
