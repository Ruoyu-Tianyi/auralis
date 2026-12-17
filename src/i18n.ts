import english from "./en.json";

const preference = "auralis-language";
type Language = "zh-CN" | "en";

function currentLanguage(): Language {
  if (typeof window === "undefined") return "zh-CN";
  const requested = new URLSearchParams(window.location.search).get("lang");
  if (requested === "en" || requested === "zh-CN") return requested;
  try {
    if (localStorage.getItem(preference) === "en") return "en";
  } catch {
    // Private browsing may allow URL preferences only.
  }
  return "zh-CN";
}

export const language = currentLanguage();

export function switchLanguage() {
  const url = new URL(window.location.href);
  const next = language === "en" ? "zh-CN" : "en";
  url.searchParams.set("lang", next);
  try {
    localStorage.setItem(preference, next);
  } catch {
    // The URL still works when storage is blocked.
  }
  window.location.assign(url.href);
}

// Chinese is the source language. The JSON keys make missing translations
// a compile-time error. Substitute once so user text is never reinterpreted.
export function t(key: keyof typeof english, ...values: unknown[]): string {
  const message = language === "en" ? english[key] : key;
  return values.length
    ? message.replace(/\{(\d+)\}/g, (_, i) => String(values[i]))
    : message;
}

// The optional local Audiveris service returns plain Chinese error messages.
export function translateServiceError(detail: string) {
  const key = detail.trim();
  return Object.hasOwn(english, key) ? t(key as keyof typeof english) : detail;
}
