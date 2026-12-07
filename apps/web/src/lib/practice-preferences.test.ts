import { describe, expect, it } from "vitest";
import {
  experienceToDifficulty,
  mapTargetTopicsToProblemSlugs,
  normalizePreferredLanguage,
} from "./use-practice-preferences";

describe("practice preferences helpers", () => {
  it("maps experienceLevel to Interview difficulty", () => {
    expect(experienceToDifficulty("Beginner")).toBe("EASY");
    expect(experienceToDifficulty("Intermediate")).toBe("MEDIUM");
    expect(experienceToDifficulty("Advanced")).toBe("HARD");
  });

  it("normalizes preferredLanguage variants to canonical Language keys", () => {
    expect(normalizePreferredLanguage("python")).toBe("PYTHON");
    expect(normalizePreferredLanguage("js")).toBe("JAVASCRIPT");
    expect(normalizePreferredLanguage("c++")).toBe("CPP");
    expect(normalizePreferredLanguage("JAVA")).toBe("JAVA");
    expect(normalizePreferredLanguage("unknown")).toBe("PYTHON");
  });

  it("maps Settings targetTopics to Problem Library topic slugs", () => {
    const slugs = mapTargetTopicsToProblemSlugs([
      "Arrays & Hashing",
      "Trees & Graphs",
      "Dynamic Programming",
    ]);
    expect(slugs.has("arrays")).toBe(true);
    expect(slugs.has("hash-tables")).toBe(true);
    expect(slugs.has("graphs")).toBe(true);
    expect(slugs.has("dynamic-programming")).toBe(true);
  });
});
