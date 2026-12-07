"use client";

import { useCallback, useSyncExternalStore } from "react";
import { LANGUAGES, type Difficulty, type Language } from "@codementor/shared";

export type ExperienceLevel = "Beginner" | "Intermediate" | "Advanced";

export interface PracticePreferences {
  experienceLevel: ExperienceLevel;
  preferredLanguage: Language;
  preparationGoal: string;
  targetTopics: string[];
}

export const PRACTICE_PREFERENCES_STORAGE_KEY = "onboarding:preferences";
export const PRACTICE_PREFERENCES_EVENT = "codementor:practice-preferences-updated";

export const DEFAULT_PRACTICE_PREFERENCES: PracticePreferences = {
  experienceLevel: "Intermediate",
  preferredLanguage: "PYTHON",
  preparationGoal: "Technical interview readiness",
  targetTopics: ["Arrays & Hashing"],
};

const TOPIC_TO_PROBLEM_SLUGS: Record<string, string[]> = {
  "Arrays & Hashing": ["arrays", "hash-tables"],
  "Two Pointers": ["two-pointers"],
  "Sliding Window": ["sliding-window"],
  "Trees & Graphs": ["graphs", "matrix"],
  "Dynamic Programming": ["dynamic-programming"],
  "System Design": [],
};

export function mapTargetTopicsToProblemSlugs(targetTopics: string[]): Set<string> {
  const out = new Set<string>();
  for (const t of targetTopics) {
    const mapped = TOPIC_TO_PROBLEM_SLUGS[t];
    if (mapped) {
      for (const s of mapped) out.add(s);
    } else {
      out.add(t.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
    }
  }
  return out;
}

export function experienceToDifficulty(level: ExperienceLevel): Difficulty {
  switch (level) {
    case "Beginner":
      return "EASY";
    case "Advanced":
      return "HARD";
    default:
      return "MEDIUM";
  }
}

export function normalizePreferredLanguage(raw: string | undefined | null): Language {
  if (!raw) return DEFAULT_PRACTICE_PREFERENCES.preferredLanguage;
  const upper = raw.trim().toUpperCase();
  if (upper === "C++") return "CPP";
  if (upper === "JS" || upper === "NODE" || upper === "NODEJS") return "JAVASCRIPT";
  if (upper === "PY" || upper === "PYTHON3") return "PYTHON";
  if ((LANGUAGES as readonly string[]).includes(upper)) return upper as Language;
  return DEFAULT_PRACTICE_PREFERENCES.preferredLanguage;
}

function parsePreferences(raw: string | null): PracticePreferences {
  if (!raw) return DEFAULT_PRACTICE_PREFERENCES;
  try {
    const parsed = JSON.parse(raw) as Partial<
      PracticePreferences & { learningGoal?: string; topics?: string[] }
    >;
    const level: ExperienceLevel =
      parsed.experienceLevel === "Beginner" ||
      parsed.experienceLevel === "Intermediate" ||
      parsed.experienceLevel === "Advanced"
        ? parsed.experienceLevel
        : DEFAULT_PRACTICE_PREFERENCES.experienceLevel;

    const preferredLanguage = normalizePreferredLanguage(parsed.preferredLanguage);

    const preparationGoal =
      typeof parsed.preparationGoal === "string" && parsed.preparationGoal.trim().length > 0
        ? parsed.preparationGoal
        : typeof parsed.learningGoal === "string" && parsed.learningGoal.trim().length > 0
          ? parsed.learningGoal
          : DEFAULT_PRACTICE_PREFERENCES.preparationGoal;

    const rawTopics = Array.isArray(parsed.targetTopics)
      ? parsed.targetTopics
      : Array.isArray(parsed.topics)
        ? parsed.topics
        : DEFAULT_PRACTICE_PREFERENCES.targetTopics;

    const targetTopics = rawTopics.filter(
      (t): t is string => typeof t === "string" && t.length > 0,
    );

    return {
      experienceLevel: level,
      preferredLanguage,
      preparationGoal,
      targetTopics,
    };
  } catch {
    return DEFAULT_PRACTICE_PREFERENCES;
  }
}

let cachedRaw: string | null = null;
let cachedSnapshot: PracticePreferences = DEFAULT_PRACTICE_PREFERENCES;

function getClientSnapshot(): PracticePreferences {
  if (typeof window === "undefined") return DEFAULT_PRACTICE_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PRACTICE_PREFERENCES_STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    cachedSnapshot = parsePreferences(raw);
    return cachedSnapshot;
  } catch {
    return DEFAULT_PRACTICE_PREFERENCES;
  }
}

function getServerSnapshot(): PracticePreferences {
  return DEFAULT_PRACTICE_PREFERENCES;
}

const listeners = new Set<() => void>();

export function savePracticePreferences(next: PracticePreferences): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify({
    experienceLevel: next.experienceLevel,
    preferredLanguage: normalizePreferredLanguage(next.preferredLanguage),
    preparationGoal: next.preparationGoal,
    targetTopics: next.targetTopics,
    // Keep legacy keys in sync for any older readers
    learningGoal: next.preparationGoal,
    topics: next.targetTopics,
  });
  try {
    window.localStorage.setItem(PRACTICE_PREFERENCES_STORAGE_KEY, serialized);
  } catch {
    // ignore storage quota errors
  }
  cachedRaw = serialized;
  cachedSnapshot = parsePreferences(serialized);
  listeners.forEach((notify) => notify());
  window.dispatchEvent(new CustomEvent(PRACTICE_PREFERENCES_EVENT, { detail: cachedSnapshot }));
}

export function usePracticePreferences(): {
  preferences: PracticePreferences;
  updatePreferences: (patch: Partial<PracticePreferences>) => void;
  setPreferences: (next: PracticePreferences) => void;
} {
  const subscribe = useCallback((onChange: () => void) => {
    listeners.add(onChange);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === PRACTICE_PREFERENCES_STORAGE_KEY) onChange();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(PRACTICE_PREFERENCES_EVENT, onChange);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(PRACTICE_PREFERENCES_EVENT, onChange);
    };
  }, []);

  const preferences = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const setPreferences = useCallback((next: PracticePreferences) => {
    savePracticePreferences(next);
  }, []);

  const updatePreferences = useCallback((patch: Partial<PracticePreferences>) => {
    const current = getClientSnapshot();
    savePracticePreferences({ ...current, ...patch });
  }, []);

  return { preferences, updatePreferences, setPreferences };
}
