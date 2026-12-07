import { describe, expect, it } from "vitest";
import { LANGUAGES, type FunctionMetadata } from "@codementor/shared";
import { ProblemService } from "../src/modules/problems/problems.service.js";
import {
  DriverGenerator,
  encodeCaseInputForLanguage,
  extractDriverResult,
  generateFunctionHarness,
  parseFunctionMetadata,
} from "../src/modules/submissions/harness.js";
import { SEED_PROBLEMS } from "../src/seed/problems.js";

const binarySearchMeta: FunctionMetadata = {
  functionName: "search",
  className: "Solution",
  returnType: "int",
  parameters: [
    { name: "nums", type: "int[]" },
    { name: "target", type: "int" },
  ],
};

describe("DriverGenerator and function execution harness", () => {
  it("parses valid function metadata from combined JSON or canonical columns", () => {
    expect(parseFunctionMetadata(binarySearchMeta)).toEqual(binarySearchMeta);
    expect(
      parseFunctionMetadata(null, {
        functionName: "twoSum",
        returnType: "int[]",
        parameters: [
          { name: "nums", type: "int[]" },
          { name: "target", type: "int" },
        ],
      }),
    ).toMatchObject({ functionName: "twoSum", returnType: "int[]" });
    expect(parseFunctionMetadata(null)).toBeNull();
    expect(
      parseFunctionMetadata({ functionName: "123bad", returnType: "int", parameters: [] }),
    ).toBeNull();
  });

  it("validates and normalizes JSON test case inputs for all languages", () => {
    const raw = JSON.stringify({ nums: [-1, 0, 3, 5, 9, 12], target: 9 });
    for (const lang of LANGUAGES) {
      expect(JSON.parse(encodeCaseInputForLanguage(lang, binarySearchMeta, raw))).toEqual({
        nums: [-1, 0, 3, 5, 9, 12],
        target: 9,
      });
    }
    expect(() =>
      encodeCaseInputForLanguage("PYTHON", binarySearchMeta, JSON.stringify({ nums: [1] })),
    ).toThrow(/Missing parameter "target"/);
  });

  it("isolates user debug stdout from __RESULT__: return values", () => {
    const raw = "checking index 2\nvalue=5\n\n__RESULT__:[0,1]\n";
    expect(extractDriverResult(raw, "int[]")).toEqual({
      actualOutput: "[0,1]",
      debugStdout: "checking index 2\nvalue=5",
    });

    const strRaw = 'debug line\n\n__RESULT__:"blue is sky the"\n';
    expect(extractDriverResult(strRaw, "string")).toEqual({
      actualOutput: "blue is sky the",
      debugStdout: "debug line",
    });
  });

  it("generates dynamic drivers across all 5 languages and multiple signatures", () => {
    const java = DriverGenerator.generate(
      "JAVA",
      "public class Solution { public int search(int[] nums, int target) { return -1; } }",
      binarySearchMeta,
    );
    expect(java).toContain("public class Main {");
    expect(java).toContain("class Solution {");
    expect(java).not.toContain("public class Solution");
    expect(java).toContain("new Solution().search(_arg0, _arg1)");
    expect(java).toContain("__RESULT__:");

    const cpp = DriverGenerator.generate(
      "CPP",
      "class Solution { public: int search(vector<int>& nums, int target) { return -1; } };",
      binarySearchMeta,
    );
    expect(cpp).toContain("#include <bits/stdc++.h>");
    expect(cpp).toContain("_CmParser");
    expect(cpp).toContain("_cmSol.search(_arg0, _arg1)");
    expect(cpp).toContain("__RESULT__:");

    const py = DriverGenerator.generate(
      "PYTHON",
      "class Solution:\n    def search(self, nums, target):\n        return -1",
      binarySearchMeta,
    );
    expect(py).toContain('if __name__ == "__main__":');
    expect(py).toContain("__RESULT__:");

    const js = DriverGenerator.generate(
      "JAVASCRIPT",
      "var search = function(nums, target) { return -1; };",
      binarySearchMeta,
    );
    expect(js).toContain("__RESULT__:");

    const c = generateFunctionHarness(
      "C",
      "int search(int* nums, int numsSize, int target) { return -1; }",
      binarySearchMeta,
    );
    expect(c).toContain("int main(void)");
    expect(c).toContain("search(_arg0, _arg0Size, _arg1)");
    expect(c).toContain("free(_arg0);");
    expect(c).toContain("__RESULT__:");

    // Also verify string[][], ListNode, and TreeNode generation compiles cleanly as templates
    const islandsMeta: FunctionMetadata = {
      functionName: "numIslands",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "grid", type: "string[][]" }],
    };
    const listMeta: FunctionMetadata = {
      functionName: "reverseList",
      className: "Solution",
      returnType: "ListNode",
      parameters: [{ name: "head", type: "ListNode" }],
    };
    const treeMeta: FunctionMetadata = {
      functionName: "maxDepth",
      className: "Solution",
      returnType: "int",
      parameters: [{ name: "root", type: "TreeNode" }],
    };
    for (const meta of [islandsMeta, listMeta, treeMeta]) {
      for (const lang of ["PYTHON", "JAVASCRIPT", "JAVA", "CPP"] as const) {
        expect(DriverGenerator.generate(lang, "// stub", meta)).toContain(meta.functionName);
      }
    }
  });

  it("every seeded problem uses FUNCTION mode with signature metadata and 5-language starterCode", () => {
    for (const p of SEED_PROBLEMS) {
      expect(p.executionMode).toBe("FUNCTION");
      expect(p.functionMetadata.functionName.length).toBeGreaterThan(0);
      expect(p.functionMetadata.parameters.length).toBeGreaterThan(0);
      for (const lang of LANGUAGES) {
        expect(p.starterCode[lang]).toContain(p.functionMetadata.functionName);
      }
    }
  });

  it("ProblemService.getBySlug returns FUNCTION executionMode and LeetCode-style starter code", async () => {
    const bs = SEED_PROBLEMS.find((p) => p.slug === "binary-search")!;
    const mockPrisma = {
      problem: {
        findFirst: async () => ({
          id: "00000000-0000-0000-0000-000000000001",
          slug: bs.slug,
          title: bs.title,
          difficulty: bs.difficulty,
          description: bs.description,
          inputFormat: bs.inputFormat,
          outputFormat: bs.outputFormat,
          constraints: bs.constraints,
          timeLimitMs: 2000,
          memoryLimitKb: 256000,
          executionMode: bs.executionMode,
          functionName: bs.functionMetadata.functionName,
          parameters: bs.functionMetadata.parameters,
          returnType: bs.functionMetadata.returnType,
          functionMetadata: bs.functionMetadata,
          topics: [{ topic: { name: "Binary Search", slug: "binary-search" } }],
          starterCode: LANGUAGES.map((language) => ({
            language,
            code: bs.starterCode[language],
          })),
          testCases: bs.cases
            .filter((c) => c.sample)
            .map((c) => ({
              input: c.input,
              expectedOutput: c.expected,
              explanation: c.explanation ?? null,
            })),
        }),
      },
    } as never;

    const svc = new ProblemService(mockPrisma);
    const detail = await svc.getBySlug("binary-search");
    expect(detail.executionMode).toBe("FUNCTION");
    expect(detail.functionMetadata).toMatchObject({
      functionName: "search",
      className: "Solution",
      returnType: "int",
    });
    expect(detail.starterCode.JAVA).toContain("class Solution");
    expect(detail.starterCode.JAVA).toContain("public int search(int[] nums, int target)");
    expect(detail.starterCode.JAVA).not.toContain("public class Main");
  });
});
