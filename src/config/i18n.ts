import i18n from 'i18next';
import Backend from 'i18next-fs-backend';
import { LanguageDetector } from 'i18next-http-middleware';

i18n
  .use(Backend)
  .use(LanguageDetector)
  .init({
    fallbackLng: 'en',
    supportedLngs: ['en', 'bn'],
    backend: {
      loadPath: './src/locales/{{lng}}/translation.json',
    },
    detection: {
      order: ['header', 'querystring', 'cookie'],
      lookupQuerystring: 'lang',
      lookupCookie: 'lang',
      lookupHeader: 'accept-language',
    },
  });

export default i18n;