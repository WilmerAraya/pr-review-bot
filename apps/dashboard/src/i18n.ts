import i18next from "i18next";
import { initReactI18next } from "react-i18next";

const STORAGE_KEY = "pr-review-bot-lang";

const resources = {
  es: {
    translation: {
      subtitle: "Historial de reviews",
      status: {
        label: "Estado",
        all: "Todos los estados",
        pending: "Pendiente",
        completed: "Completada",
        failed: "Falló",
      },
      table: {
        repo: "Repo",
        pr: "PR",
        provider: "Proveedor",
        status: "Estado",
        duration: "Duración",
        tokens: "Tokens",
        date: "Fecha",
        empty: "No hay reviews todavía.",
      },
      pagination: {
        previous: "← Anterior",
        next: "Siguiente →",
        rangeOf: "de",
      },
      detail: {
        error: "Error:",
        viewComment: "Ver comentario en GitHub →",
      },
      theme: {
        toggle: "Cambiar tema",
        light: "Claro",
        dark: "Oscuro",
        system: "Sistema",
      },
      language: {
        toggle: "Cambiar idioma",
      },
    },
  },
  en: {
    translation: {
      subtitle: "Review history",
      status: {
        label: "Status",
        all: "All statuses",
        pending: "Pending",
        completed: "Completed",
        failed: "Failed",
      },
      table: {
        repo: "Repo",
        pr: "PR",
        provider: "Provider",
        status: "Status",
        duration: "Duration",
        tokens: "Tokens",
        date: "Date",
        empty: "No reviews yet.",
      },
      pagination: {
        previous: "← Previous",
        next: "Next →",
        rangeOf: "of",
      },
      detail: {
        error: "Error:",
        viewComment: "View comment on GitHub →",
      },
      theme: {
        toggle: "Toggle theme",
        light: "Light",
        dark: "Dark",
        system: "System",
      },
      language: {
        toggle: "Toggle language",
      },
    },
  },
};

const savedLang = localStorage.getItem(STORAGE_KEY);

i18next.use(initReactI18next).init({
  resources,
  lng: savedLang ?? "es",
  fallbackLng: "es",
  interpolation: { escapeValue: false },
});

export function setLanguage(lang: "es" | "en") {
  localStorage.setItem(STORAGE_KEY, lang);
  i18next.changeLanguage(lang);
}

export default i18next;
