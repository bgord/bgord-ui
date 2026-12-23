import { createContext, use, useCallback, useMemo } from "react";

// Apps must augment it with `key`, otherwise no translation key typechecks
export interface TranslationsRegistry {}

export type TranslationsKeyType = TranslationsRegistry extends { key: infer Key extends string }
  ? Key
  : "Register translation keys in TranslationsRegistry";

export type TranslationsValueType = string;

export type TranslationsType = Record<string, TranslationsValueType>;

type TranslationPlaceholderType = string;

type TranslationPlaceholderValueType = string | number;

type TranslationVariableType = Record<TranslationPlaceholderType, TranslationPlaceholderValueType>;

export type TranslateType = (key: TranslationsKeyType, variables?: TranslationVariableType) => string;

export type TranslationsContextValueType = {
  translations: TranslationsType;
  language: string;
  supportedLanguages: Record<string, string>;
};

export const TranslationsContext = createContext<TranslationsContextValueType>({
  translations: {},
  language: "en",
  supportedLanguages: { en: "en" },
});

// {{name}}
const TranslationPlaceholder = /\{\{(\w+)\}\}/g;
// {{count|one=article|other=articles}} - captures the name and everything after the first pipe
const TranslationPluralBlock = /\{\{(\w+)\|([^{}]*)\}\}/g;
// one=article - splits on the first equals sign only
const TranslationPluralForm = /=(.*)/s;

export function useTranslations(): TranslateType {
  const value = use(TranslationsContext);

  const plurals = useMemo(() => new Intl.PluralRules(value.language), [value.language]);

  const translate = useCallback<TranslateType>(
    (key, variables) => {
      const translation = value.translations[key];

      if (!translation) {
        // eslint-disable-next-line no-console
        console.warn(`[@bgord/ui] missing translation for key: ${key}`);
        return key;
      }

      if (!variables) return translation;

      const pluralized = translation.replaceAll(
        TranslationPluralBlock,
        (block, placeholder: TranslationPlaceholderType, forms: string) => {
          const variable = variables[placeholder];

          if (variable === undefined) return block;

          const category = plurals.select(Number(variable));
          const candidates = new Map(
            forms.split("|").map((form) => form.split(TranslationPluralForm) as [string, string]),
          );
          const form = candidates.get(category) ?? candidates.get("other");

          if (form === undefined) {
            // eslint-disable-next-line no-console
            console.warn(`[@bgord/ui] missing plural form: ${category} for key: ${key}`);
            return block;
          }

          return form;
        },
      );

      return pluralized.replaceAll(TranslationPlaceholder, (block, placeholder: TranslationPlaceholderType) =>
        String(variables[placeholder] ?? block),
      );
    },
    [value.translations, plurals],
  );

  return translate;
}

export function useLanguage(): TranslationsContextValueType["language"] {
  return use(TranslationsContext).language;
}

export function useSupportedLanguages(): TranslationsContextValueType["supportedLanguages"] {
  return use(TranslationsContext).supportedLanguages;
}
