import {
  functionMetadataSchema,
  type FunctionMetadata,
  type FunctionValueType,
  type Language,
} from "@codementor/shared";

export const RESULT_MARKER = "__RESULT__:";

/**
 * Parses and validates problem function metadata from either the combined `functionMetadata`
 * JSON column or the top-level canonical columns (`functionName`, `parameters`, `returnType`).
 */
export function parseFunctionMetadata(
  raw: unknown,
  fallback?: { functionName?: string | null; parameters?: unknown; returnType?: string | null },
): FunctionMetadata | null {
  if (raw && typeof raw === "object") {
    const parsed = functionMetadataSchema.safeParse(raw);
    if (parsed.success) return parsed.data;
  }
  if (fallback?.functionName && fallback.returnType && Array.isArray(fallback.parameters)) {
    const parsed = functionMetadataSchema.safeParse({
      functionName: fallback.functionName,
      className: "Solution",
      returnType: fallback.returnType,
      parameters: fallback.parameters,
    });
    if (parsed.success) return parsed.data;
  }
  return null;
}

/**
 * Isolates student debug stdout (print / console.log / cout / System.out) from the driver's
 * `__RESULT__:` line so debug logging never corrupts test case verdict comparison.
 */
export function extractDriverResult(
  rawStdout: string,
  returnType: FunctionValueType,
): { actualOutput: string; debugStdout: string } {
  const normalized = rawStdout.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  let markerIdx = -1;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i]!.startsWith(RESULT_MARKER)) {
      markerIdx = i;
      break;
    }
  }
  if (markerIdx === -1) {
    return { actualOutput: "", debugStdout: normalized.replace(/\n+$/, "") };
  }

  const rawResult = lines[markerIdx]!.slice(RESULT_MARKER.length).trim();
  const debugLines = lines.slice(0, markerIdx);
  if (debugLines.length > 0 && debugLines[debugLines.length - 1] === "") {
    debugLines.pop();
  }
  const debugStdout = debugLines.join("\n");

  let actualOutput = rawResult;
  if (returnType === "string" && rawResult.startsWith('"') && rawResult.endsWith('"')) {
    try {
      const parsed = JSON.parse(rawResult) as unknown;
      if (typeof parsed === "string") actualOutput = parsed;
    } catch {
      // keep rawResult
    }
  } else if (returnType === "float" || returnType === "double") {
    const num = Number(rawResult);
    if (rawResult.length > 0 && Number.isFinite(num)) {
      actualOutput = String(Object.is(num, -0) ? 0 : num);
    }
  }
  return { actualOutput, debugStdout };
}

/**
 * Modular driver generator that wraps student solution code in a self-contained runnable program
 * for Piston / Judge0 across all supported languages.
 */
export class DriverGenerator {
  static generate(language: Language, userCode: string, metadata: FunctionMetadata): string {
    switch (language) {
      case "PYTHON":
        return generatePythonDriver(userCode, metadata);
      case "JAVASCRIPT":
        return generateJavaScriptDriver(userCode, metadata);
      case "JAVA":
        return generateJavaDriver(userCode, metadata);
      case "CPP":
        return generateCppDriver(userCode, metadata);
      case "C":
        return generateCDriver(userCode, metadata);
    }
  }
}

function usesLinkedListOrTree(metadata: FunctionMetadata): {
  hasList: boolean;
  hasTree: boolean;
} {
  const types = [metadata.returnType, ...metadata.parameters.map((p) => p.type)];
  return {
    hasList: types.includes("ListNode"),
    hasTree: types.includes("TreeNode"),
  };
}

// ---------------------------------------------------------------------------
// Python Driver
// ---------------------------------------------------------------------------

function generatePythonDriver(userCode: string, metadata: FunctionMetadata): string {
  const imports = metadata.imports?.PYTHON ?? [];
  const { hasList, hasTree } = usesLinkedListOrTree(metadata);
  const needListDef = hasList && !/\bclass\s+ListNode\b/.test(userCode);
  const needTreeDef = hasTree && !/\bclass\s+TreeNode\b/.test(userCode);

  const listDef = needListDef
    ? `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
`
    : "";

  const treeDef = needTreeDef
    ? `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
`
    : "";

  const argExprs = metadata.parameters.map((p, i) => {
    const rawAccess = `_cm_val(_cm_data, ${i}, ${JSON.stringify(p.name)})`;
    if (p.type === "ListNode") return `_cm_to_list(${rawAccess})`;
    if (p.type === "TreeNode") return `_cm_to_tree(${rawAccess})`;
    return rawAccess;
  });

  const retWrap =
    metadata.returnType === "ListNode"
      ? "_cm_from_list(_cm_res)"
      : metadata.returnType === "TreeNode"
        ? "_cm_from_tree(_cm_res)"
        : "_cm_res";

  const className = metadata.className || "Solution";

  return `${[
    "import json",
    "import sys",
    "from collections import deque",
    "from typing import List, Optional, Dict, Tuple, Set",
    ...imports,
  ].join("\n")}

${listDef}${treeDef}${userCode}

def _cm_val(data, idx, name):
    if isinstance(data, list):
        return data[idx]
    return data[name]

def _cm_to_list(arr):
    if not arr:
        return None
    dummy = ListNode(0)
    cur = dummy
    for v in arr:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next

def _cm_from_list(node):
    out = []
    while node is not None:
        out.append(node.val)
        node = node.next
    return out

def _cm_to_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    q = deque([root])
    i = 1
    while q and i < len(arr):
        node = q.popleft()
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root

def _cm_from_tree(root):
    if root is None:
        return []
    out = []
    q = deque([root])
    while q:
        node = q.popleft()
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            q.append(node.left)
            q.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out

if __name__ == "__main__":
    _cm_raw = sys.stdin.read().strip()
    _cm_data = json.loads(_cm_raw) if _cm_raw else {}
    _cm_args = [${argExprs.join(", ")}]
    if ${JSON.stringify(className)} in globals():
        _cm_res = globals()[${JSON.stringify(className)}]().${metadata.functionName}(*_cm_args)
    else:
        _cm_res = ${metadata.functionName}(*_cm_args)
    _cm_out = ${retWrap}
    print("\\n${RESULT_MARKER}" + json.dumps(_cm_out, separators=(",", ":")))
`;
}

// ---------------------------------------------------------------------------
// JavaScript Driver
// ---------------------------------------------------------------------------

function generateJavaScriptDriver(userCode: string, metadata: FunctionMetadata): string {
  const imports = metadata.imports?.JAVASCRIPT ?? [];
  const { hasList, hasTree } = usesLinkedListOrTree(metadata);
  const needListDef = hasList && !/\bfunction\s+ListNode\b|\bclass\s+ListNode\b/.test(userCode);
  const needTreeDef = hasTree && !/\bfunction\s+TreeNode\b|\bclass\s+TreeNode\b/.test(userCode);

  const listDef = needListDef
    ? `function ListNode(val, next) { this.val = val === undefined ? 0 : val; this.next = next === undefined ? null : next; }\n`
    : "";
  const treeDef = needTreeDef
    ? `function TreeNode(val, left, right) { this.val = val === undefined ? 0 : val; this.left = left === undefined ? null : left; this.right = right === undefined ? null : right; }\n`
    : "";

  const argExprs = metadata.parameters.map((p, i) => {
    const rawAccess = `_cmVal(_cmData, ${i}, ${JSON.stringify(p.name)})`;
    if (p.type === "ListNode") return `_cmToList(${rawAccess})`;
    if (p.type === "TreeNode") return `_cmToTree(${rawAccess})`;
    return rawAccess;
  });

  const retWrap =
    metadata.returnType === "ListNode"
      ? "_cmFromList(_cmRes)"
      : metadata.returnType === "TreeNode"
        ? "_cmFromTree(_cmRes)"
        : "_cmRes";

  const className = metadata.className || "Solution";

  return `${imports.length ? imports.join("\n") + "\n" : ""}${listDef}${treeDef}${userCode}

;(function() {
  function _cmVal(data, idx, name) {
    return Array.isArray(data) ? data[idx] : data[name];
  }
  function _cmToList(arr) {
    if (!arr || !arr.length) return null;
    const dummy = new ListNode(0);
    let cur = dummy;
    for (const v of arr) { cur.next = new ListNode(v); cur = cur.next; }
    return dummy.next;
  }
  function _cmFromList(node) {
    const out = [];
    while (node) { out.push(node.val); node = node.next; }
    return out;
  }
  function _cmToTree(arr) {
    if (!arr || !arr.length || arr[0] === null) return null;
    const root = new TreeNode(arr[0]);
    const q = [root];
    let i = 1;
    while (q.length && i < arr.length) {
      const node = q.shift();
      if (i < arr.length && arr[i] !== null) { node.left = new TreeNode(arr[i]); q.push(node.left); }
      i++;
      if (i < arr.length && arr[i] !== null) { node.right = new TreeNode(arr[i]); q.push(node.right); }
      i++;
    }
    return root;
  }
  function _cmFromTree(root) {
    if (!root) return [];
    const out = [];
    const q = [root];
    while (q.length) {
      const node = q.shift();
      if (!node) out.push(null);
      else { out.push(node.val); q.push(node.left || null, node.right || null); }
    }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  }

  const _cmFs = require("fs");
  const _cmRaw = _cmFs.readFileSync(0, "utf8").trim();
  const _cmData = _cmRaw ? JSON.parse(_cmRaw) : {};
  const _cmArgs = [${argExprs.join(", ")}];
  const _cmRes = typeof ${metadata.functionName} === "function"
    ? ${metadata.functionName}(..._cmArgs)
    : new ${className}().${metadata.functionName}(..._cmArgs);
  const _cmOut = ${retWrap};
  console.log("\\n${RESULT_MARKER}" + JSON.stringify(_cmOut === undefined ? null : _cmOut));
})();
`;
}

// ---------------------------------------------------------------------------
// Java Driver (public class Main MUST come first for Java 11+ single-file run)
// ---------------------------------------------------------------------------

function javaType(type: FunctionValueType): string {
  switch (type) {
    case "int":
      return "int";
    case "float":
      return "float";
    case "double":
      return "double";
    case "boolean":
      return "boolean";
    case "string":
      return "String";
    case "int[]":
      return "int[]";
    case "float[]":
      return "float[]";
    case "double[]":
      return "double[]";
    case "boolean[]":
      return "boolean[]";
    case "string[]":
      return "String[]";
    case "int[][]":
      return "int[][]";
    case "string[][]":
      return "String[][]";
    case "ListNode":
      return "ListNode";
    case "TreeNode":
      return "TreeNode";
  }
}

function javaExtractExpr(type: FunctionValueType, rawObjExpr: string): string {
  switch (type) {
    case "int":
      return `_cmAsInt(${rawObjExpr})`;
    case "float":
      return `_cmAsFloat(${rawObjExpr})`;
    case "double":
      return `_cmAsDouble(${rawObjExpr})`;
    case "boolean":
      return `_cmAsBool(${rawObjExpr})`;
    case "string":
      return `_cmAsStr(${rawObjExpr})`;
    case "int[]":
      return `_cmAsIntArr(${rawObjExpr})`;
    case "float[]":
      return `_cmAsFloatArr(${rawObjExpr})`;
    case "double[]":
      return `_cmAsDoubleArr(${rawObjExpr})`;
    case "boolean[]":
      return `_cmAsBoolArr(${rawObjExpr})`;
    case "string[]":
      return `_cmAsStrArr(${rawObjExpr})`;
    case "int[][]":
      return `_cmAsIntMat(${rawObjExpr})`;
    case "string[][]":
      return `_cmAsStrMat(${rawObjExpr})`;
    case "ListNode":
      return `_cmAsListNode(${rawObjExpr})`;
    case "TreeNode":
      return `_cmAsTreeNode(${rawObjExpr})`;
  }
}

function generateJavaDriver(userCode: string, metadata: FunctionMetadata): string {
  const userImports: string[] = [];
  const sanitizedUserCode = userCode
    .replace(/\bpublic\s+class\s+/g, "class ")
    .replace(/^\s*import\s+[^;]+;\s*$/gm, (m) => {
      userImports.push(m.trim());
      return "";
    });
  const extraImports = [...(metadata.imports?.JAVA ?? []), ...userImports].join("\n");
  const { hasList, hasTree } = usesLinkedListOrTree(metadata);
  const needListDef = hasList && !/\bclass\s+ListNode\b/.test(sanitizedUserCode);
  const needTreeDef = hasTree && !/\bclass\s+TreeNode\b/.test(sanitizedUserCode);

  const listDef = needListDef
    ? `class ListNode { int val; ListNode next; ListNode() {} ListNode(int v) { val = v; } ListNode(int v, ListNode n) { val = v; next = n; } }\n`
    : "";
  const treeDef = needTreeDef
    ? `class TreeNode { int val; TreeNode left, right; TreeNode() {} TreeNode(int v) { val = v; } TreeNode(int v, TreeNode l, TreeNode r) { val = v; left = l; right = r; } }\n`
    : "";

  const paramTypes = new Set(metadata.parameters.map((p) => p.type));
  const argLines: string[] = [];
  const callArgs: string[] = [];
  metadata.parameters.forEach((param, idx) => {
    const varName = `_arg${idx}`;
    callArgs.push(varName);
    const jType = javaType(param.type);
    const expr = javaExtractExpr(
      param.type,
      `_cmGetArg(_cmRoot, ${idx}, ${JSON.stringify(param.name)})`,
    );
    argLines.push(`        ${jType} ${varName} = ${expr};`);
  });

  const extractors: string[] = [];
  if (paramTypes.has("int"))
    extractors.push(`    static int _cmAsInt(Object o) { return ((Number) o).intValue(); }`);
  if (paramTypes.has("float"))
    extractors.push(`    static float _cmAsFloat(Object o) { return ((Number) o).floatValue(); }`);
  if (paramTypes.has("double"))
    extractors.push(
      `    static double _cmAsDouble(Object o) { return ((Number) o).doubleValue(); }`,
    );
  if (paramTypes.has("boolean"))
    extractors.push(`    static boolean _cmAsBool(Object o) { return (Boolean) o; }`);
  if (paramTypes.has("string"))
    extractors.push(`    static String _cmAsStr(Object o) { return o == null ? "" : (String) o; }`);
  if (paramTypes.has("int[]") || paramTypes.has("int[][]")) {
    extractors.push(
      `    static int[] _cmAsIntArr(Object o) { List<?> l = (List<?>) o; int[] a = new int[l.size()]; for (int i = 0; i < a.length; i++) a[i] = ((Number) l.get(i)).intValue(); return a; }`,
    );
  }
  if (paramTypes.has("float[]")) {
    extractors.push(
      `    static float[] _cmAsFloatArr(Object o) { List<?> l = (List<?>) o; float[] a = new float[l.size()]; for (int i = 0; i < a.length; i++) a[i] = ((Number) l.get(i)).floatValue(); return a; }`,
    );
  }
  if (paramTypes.has("double[]")) {
    extractors.push(
      `    static double[] _cmAsDoubleArr(Object o) { List<?> l = (List<?>) o; double[] a = new double[l.size()]; for (int i = 0; i < a.length; i++) a[i] = ((Number) l.get(i)).doubleValue(); return a; }`,
    );
  }
  if (paramTypes.has("boolean[]")) {
    extractors.push(
      `    static boolean[] _cmAsBoolArr(Object o) { List<?> l = (List<?>) o; boolean[] a = new boolean[l.size()]; for (int i = 0; i < a.length; i++) a[i] = (Boolean) l.get(i); return a; }`,
    );
  }
  if (paramTypes.has("string[]") || paramTypes.has("string[][]")) {
    extractors.push(
      `    static String[] _cmAsStrArr(Object o) { List<?> l = (List<?>) o; String[] a = new String[l.size()]; for (int i = 0; i < a.length; i++) a[i] = (String) l.get(i); return a; }`,
    );
  }
  if (paramTypes.has("int[][]")) {
    extractors.push(
      `    static int[][] _cmAsIntMat(Object o) { List<?> l = (List<?>) o; int[][] m = new int[l.size()][]; for (int i = 0; i < m.length; i++) m[i] = _cmAsIntArr(l.get(i)); return m; }`,
    );
  }
  if (paramTypes.has("string[][]")) {
    extractors.push(
      `    static String[][] _cmAsStrMat(Object o) { List<?> l = (List<?>) o; String[][] m = new String[l.size()][]; for (int i = 0; i < m.length; i++) m[i] = _cmAsStrArr(l.get(i)); return m; }`,
    );
  }
  if (paramTypes.has("ListNode")) {
    extractors.push(
      `    static ListNode _cmAsListNode(Object o) { if (o == null) return null; ListNode d = new ListNode(0), c = d; for (Object x : (List<?>) o) { c.next = new ListNode(((Number) x).intValue()); c = c.next; } return d.next; }`,
    );
  }
  if (paramTypes.has("TreeNode")) {
    extractors.push(
      `    static TreeNode _cmAsTreeNode(Object o) { if (o == null) return null; List<?> a = (List<?>) o; if (a.isEmpty() || a.get(0) == null) return null; TreeNode r = new TreeNode(((Number) a.get(0)).intValue()); Queue<TreeNode> q = new LinkedList<>(); q.add(r); int i = 1; while (!q.isEmpty() && i < a.size()) { TreeNode n = q.poll(); if (i < a.size() && a.get(i) != null) { n.left = new TreeNode(((Number) a.get(i)).intValue()); q.add(n.left); } i++; if (i < a.size() && a.get(i) != null) { n.right = new TreeNode(((Number) a.get(i)).intValue()); q.add(n.right); } i++; } return r; }`,
    );
  }

  let serializerHelper = "";
  let serializeExpr = "String.valueOf(_cmRes)";
  switch (metadata.returnType) {
    case "int":
    case "float":
    case "double":
      serializeExpr = "String.valueOf(_cmRes)";
      break;
    case "boolean":
      serializeExpr = `(_cmRes ? "true" : "false")`;
      break;
    case "string":
      serializerHelper = `    static String _cmEsc(String s) { if (s == null) return "null"; return "\\"" + s.replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"").replace("\\n", "\\\\n").replace("\\r", "\\\\r").replace("\\t", "\\\\t") + "\\""; }`;
      serializeExpr = "_cmEsc(_cmRes)";
      break;
    case "int[]":
      serializerHelper = `    static String _cmSer(int[] a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(","); sb.append(a[i]); } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "float[]":
      serializerHelper = `    static String _cmSer(float[] a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(","); sb.append(a[i]); } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "double[]":
      serializerHelper = `    static String _cmSer(double[] a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(","); sb.append(a[i]); } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "boolean[]":
      serializerHelper = `    static String _cmSer(boolean[] a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(","); sb.append(a[i] ? "true" : "false"); } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "string[]":
      serializerHelper = `    static String _cmSer(String[] a) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(","); sb.append("\\"").append(a[i].replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"")).append("\\""); } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "int[][]":
      serializerHelper = `    static String _cmSer(int[][] m) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < m.length; i++) { if (i > 0) sb.append(","); sb.append("["); for (int j = 0; j < m[i].length; j++) { if (j > 0) sb.append(","); sb.append(m[i][j]); } sb.append("]"); } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "string[][]":
      serializerHelper = `    static String _cmSer(String[][] m) { StringBuilder sb = new StringBuilder("["); for (int i = 0; i < m.length; i++) { if (i > 0) sb.append(","); sb.append("["); for (int j = 0; j < m[i].length; j++) { if (j > 0) sb.append(","); sb.append("\\"").append(m[i][j].replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"")).append("\\""); } sb.append("]"); } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "ListNode":
      serializerHelper = `    static String _cmSer(ListNode n) { StringBuilder sb = new StringBuilder("["); while (n != null) { if (sb.length() > 1) sb.append(","); sb.append(n.val); n = n.next; } return sb.append("]").toString(); }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
    case "TreeNode":
      serializerHelper = `    static String _cmSer(TreeNode r) { if (r == null) return "[]"; List<String> o = new ArrayList<>(); Queue<TreeNode> q = new LinkedList<>(); q.add(r); while (!q.isEmpty()) { TreeNode n = q.poll(); if (n == null) o.add("null"); else { o.add(String.valueOf(n.val)); q.add(n.left); q.add(n.right); } } while (!o.isEmpty() && o.get(o.size() - 1).equals("null")) o.remove(o.size() - 1); return "[" + String.join(",", o) + "]"; }`;
      serializeExpr = "_cmSer(_cmRes)";
      break;
  }

  const className = metadata.className || "Solution";
  const retType = javaType(metadata.returnType);

  return `import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
${extraImports ? extraImports + "\n" : ""}
public class Main {
    static String _s;
    static int _p;
    static void _ws() { while (_p < _s.length() && _s.charAt(_p) <= ' ') _p++; }
    static Object _parse() {
        _ws();
        if (_p >= _s.length()) return null;
        char c = _s.charAt(_p);
        if (c == '{') {
            _p++; Map<String, Object> m = new HashMap<>(); _ws();
            if (_p < _s.length() && _s.charAt(_p) == '}') { _p++; return m; }
            while (_p < _s.length()) { _ws(); String k = _str(); _ws(); _p++; m.put(k, _parse()); _ws(); if (_p < _s.length() && _s.charAt(_p) == ',') _p++; else { _p++; break; } }
            return m;
        }
        if (c == '[') {
            _p++; List<Object> l = new ArrayList<>(); _ws();
            if (_p < _s.length() && _s.charAt(_p) == ']') { _p++; return l; }
            while (_p < _s.length()) { l.add(_parse()); _ws(); if (_p < _s.length() && _s.charAt(_p) == ',') _p++; else { _p++; break; } }
            return l;
        }
        if (c == '"') return _str();
        if (c == 't') { _p += 4; return Boolean.TRUE; }
        if (c == 'f') { _p += 5; return Boolean.FALSE; }
        if (c == 'n') { _p += 4; return null; }
        int st = _p; boolean fl = false;
        if (_s.charAt(_p) == '-') _p++;
        while (_p < _s.length()) { char ch = _s.charAt(_p); if (ch == '.' || ch == 'e' || ch == 'E') fl = true; if ((ch >= '0' && ch <= '9') || ch == '.' || ch == 'e' || ch == 'E' || ch == '+' || ch == '-') _p++; else break; }
        String sub = _s.substring(st, _p);
        return fl ? (Number) Double.parseDouble(sub) : (Number) Long.parseLong(sub);
    }
    static String _str() {
        _p++; StringBuilder sb = new StringBuilder();
        while (_p < _s.length()) {
            char c = _s.charAt(_p++);
            if (c == '"') break;
            if (c == '\\\\' && _p < _s.length()) {
                char e = _s.charAt(_p++);
                if (e == 'n') sb.append('\\n'); else if (e == 'r') sb.append('\\r'); else if (e == 't') sb.append('\\t'); else sb.append(e);
            } else sb.append(c);
        }
        return sb.toString();
    }
    static Object _cmGetArg(Object r, int idx, String k) { return r instanceof List<?> ? ((List<?>) r).get(idx) : ((Map<?, ?>) r).get(k); }
${extractors.join("\n")}
${serializerHelper}

    public static void main(String[] args) throws Exception {
        _s = new String(System.in.readAllBytes(), StandardCharsets.UTF_8).trim();
        _p = 0;
        Object _cmRoot = _s.isEmpty() ? Collections.emptyMap() : _parse();
${argLines.join("\n")}
        ${retType} _cmRes = new ${className}().${metadata.functionName}(${callArgs.join(", ")});
        System.out.println("\\n${RESULT_MARKER}" + ${serializeExpr});
    }
}

${listDef}${treeDef}${sanitizedUserCode}
`;
}

// ---------------------------------------------------------------------------
// C++ Driver
// ---------------------------------------------------------------------------

function cppType(type: FunctionValueType): string {
  switch (type) {
    case "int":
      return "int";
    case "float":
      return "float";
    case "double":
      return "double";
    case "boolean":
      return "bool";
    case "string":
      return "string";
    case "int[]":
      return "vector<int>";
    case "float[]":
      return "vector<float>";
    case "double[]":
      return "vector<double>";
    case "boolean[]":
      return "vector<bool>";
    case "string[]":
      return "vector<string>";
    case "int[][]":
      return "vector<vector<int>>";
    case "string[][]":
      return "vector<vector<string>>";
    case "ListNode":
      return "ListNode*";
    case "TreeNode":
      return "TreeNode*";
  }
}

function cppExtractExpr(type: FunctionValueType, rawExpr: string): string {
  switch (type) {
    case "int":
      return `_cmAsInt(${rawExpr})`;
    case "float":
      return `_cmAsFloat(${rawExpr})`;
    case "double":
      return `_cmAsDouble(${rawExpr})`;
    case "boolean":
      return `_cmAsBool(${rawExpr})`;
    case "string":
      return `_cmAsStr(${rawExpr})`;
    case "int[]":
      return `_cmAsIntVec(${rawExpr})`;
    case "float[]":
      return `_cmAsFloatVec(${rawExpr})`;
    case "double[]":
      return `_cmAsDoubleVec(${rawExpr})`;
    case "boolean[]":
      return `_cmAsBoolVec(${rawExpr})`;
    case "string[]":
      return `_cmAsStrVec(${rawExpr})`;
    case "int[][]":
      return `_cmAsIntMat(${rawExpr})`;
    case "string[][]":
      return `_cmAsStrMat(${rawExpr})`;
    case "ListNode":
      return `_cmAsListNode(${rawExpr})`;
    case "TreeNode":
      return `_cmAsTreeNode(${rawExpr})`;
  }
}

function generateCppDriver(userCode: string, metadata: FunctionMetadata): string {
  const extraHeaders = (metadata.imports?.CPP ?? []).join("\n");
  const { hasList, hasTree } = usesLinkedListOrTree(metadata);
  const needListDef = hasList && !/\bstruct\s+ListNode\b|\bclass\s+ListNode\b/.test(userCode);
  const needTreeDef = hasTree && !/\bstruct\s+TreeNode\b|\bclass\s+TreeNode\b/.test(userCode);

  const listDef = needListDef
    ? `struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};\n`
    : "";

  const treeDef = needTreeDef
    ? `struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};\n`
    : "";

  const argLines: string[] = [];
  const callArgs: string[] = [];
  metadata.parameters.forEach((param, idx) => {
    const varName = `_arg${idx}`;
    callArgs.push(varName);
    const cType = cppType(param.type);
    const expr = cppExtractExpr(
      param.type,
      `_cmGetArg(_cmRoot, ${idx}, ${JSON.stringify(param.name)})`,
    );
    argLines.push(`    ${cType} ${varName} = ${expr};`);
  });

  const className = metadata.className || "Solution";

  return `#include <bits/stdc++.h>
${extraHeaders ? extraHeaders + "\n" : ""}using namespace std;

${listDef}${treeDef}${userCode}

struct _CmVal {
    enum Kind { JNULL, JBOOL, JNUM, JSTR, JARR, JOBJ } kind = JNULL;
    bool b = false;
    double d = 0.0;
    long long i = 0;
    bool isInt = false;
    string s;
    vector<_CmVal> arr;
    vector<pair<string, _CmVal>> obj;
};

struct _CmParser {
    const string& src;
    size_t p = 0;

    void skipWs() { while (p < src.size() && isspace((unsigned char)src[p])) p++; }

    _CmVal parse() {
        skipWs();
        if (p >= src.size()) return {};
        char c = src[p];
        if (c == '{') return parseObj();
        if (c == '[') return parseArr();
        if (c == '"') { _CmVal v; v.kind = _CmVal::JSTR; v.s = parseStr(); return v; }
        if (c == 't') { p += 4; _CmVal v; v.kind = _CmVal::JBOOL; v.b = true; return v; }
        if (c == 'f') { p += 5; _CmVal v; v.kind = _CmVal::JBOOL; v.b = false; return v; }
        if (c == 'n') { p += 4; return {}; }
        return parseNum();
    }

    string parseStr() {
        p++; // "
        string out;
        while (p < src.size()) {
            char c = src[p++];
            if (c == '"') break;
            if (c == '\\\\' && p < src.size()) {
                char e = src[p++];
                switch (e) {
                    case '"': out.push_back('"'); break;
                    case '\\\\': out.push_back('\\\\'); break;
                    case '/': out.push_back('/'); break;
                    case 'b': out.push_back('\\b'); break;
                    case 'f': out.push_back('\\f'); break;
                    case 'n': out.push_back('\\n'); break;
                    case 'r': out.push_back('\\r'); break;
                    case 't': out.push_back('\\t'); break;
                    default: out.push_back(e); break;
                }
            } else {
                out.push_back(c);
            }
        }
        return out;
    }

    _CmVal parseNum() {
        size_t start = p;
        bool isFloat = false;
        if (p < src.size() && src[p] == '-') p++;
        while (p < src.size()) {
            char c = src[p];
            if (c == '.' || c == 'e' || c == 'E') isFloat = true;
            if (isdigit((unsigned char)c) || c == '.' || c == 'e' || c == 'E' || c == '+' || c == '-') p++;
            else break;
        }
        string sub = src.substr(start, p - start);
        _CmVal v;
        v.kind = _CmVal::JNUM;
        if (isFloat) { v.d = stod(sub); v.i = (long long)v.d; v.isInt = false; }
        else { v.i = stoll(sub); v.d = (double)v.i; v.isInt = true; }
        return v;
    }

    _CmVal parseArr() {
        p++; // [
        _CmVal v; v.kind = _CmVal::JARR;
        skipWs();
        if (p < src.size() && src[p] == ']') { p++; return v; }
        while (p < src.size()) {
            v.arr.push_back(parse());
            skipWs();
            if (p < src.size() && src[p] == ',') { p++; continue; }
            if (p < src.size() && src[p] == ']') { p++; break; }
            break;
        }
        return v;
    }

    _CmVal parseObj() {
        p++; // {
        _CmVal v; v.kind = _CmVal::JOBJ;
        skipWs();
        if (p < src.size() && src[p] == '}') { p++; return v; }
        while (p < src.size()) {
            skipWs();
            string k = parseStr();
            skipWs();
            if (p < src.size() && src[p] == ':') p++;
            _CmVal val = parse();
            v.obj.push_back({move(k), move(val)});
            skipWs();
            if (p < src.size() && src[p] == ',') { p++; continue; }
            if (p < src.size() && src[p] == '}') { p++; break; }
            break;
        }
        return v;
    }
};

static const _CmVal& _cmGetArg(const _CmVal& root, size_t idx, const string& name) {
    static _CmVal empty;
    if (root.kind == _CmVal::JARR && idx < root.arr.size()) return root.arr[idx];
    if (root.kind == _CmVal::JOBJ) {
        for (const auto& kv : root.obj) if (kv.first == name) return kv.second;
    }
    return empty;
}

static int _cmAsInt(const _CmVal& v) { return (int)v.i; }
static float _cmAsFloat(const _CmVal& v) { return (float)v.d; }
static double _cmAsDouble(const _CmVal& v) { return v.d; }
static bool _cmAsBool(const _CmVal& v) { return v.b; }
static string _cmAsStr(const _CmVal& v) { return v.s; }
static vector<int> _cmAsIntVec(const _CmVal& v) {
    vector<int> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back((int)x.i);
    return r;
}
static vector<float> _cmAsFloatVec(const _CmVal& v) {
    vector<float> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back((float)x.d);
    return r;
}
static vector<double> _cmAsDoubleVec(const _CmVal& v) {
    vector<double> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(x.d);
    return r;
}
static vector<bool> _cmAsBoolVec(const _CmVal& v) {
    vector<bool> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(x.b);
    return r;
}
static vector<string> _cmAsStrVec(const _CmVal& v) {
    vector<string> r; r.reserve(v.arr.size());
    for (const auto& x : v.arr) r.push_back(x.s);
    return r;
}
static vector<vector<int>> _cmAsIntMat(const _CmVal& v) {
    vector<vector<int>> r; r.reserve(v.arr.size());
    for (const auto& row : v.arr) r.push_back(_cmAsIntVec(row));
    return r;
}
static vector<vector<string>> _cmAsStrMat(const _CmVal& v) {
    vector<vector<string>> r; r.reserve(v.arr.size());
    for (const auto& row : v.arr) r.push_back(_cmAsStrVec(row));
    return r;
}

${
  hasList
    ? `static ListNode* _cmAsListNode(const _CmVal& v) {
    if (v.kind != _CmVal::JARR || v.arr.empty()) return nullptr;
    ListNode dummy(0), *cur = &dummy;
    for (const auto& x : v.arr) { cur->next = new ListNode((int)x.i); cur = cur->next; }
    return dummy.next;
}
static string _cmToJson(ListNode* node) {
    string out = "[";
    bool first = true;
    while (node) {
        if (!first) out += ",";
        out += to_string(node->val);
        first = false;
        node = node->next;
    }
    return out + "]";
}
`
    : ""
}
${
  hasTree
    ? `static TreeNode* _cmAsTreeNode(const _CmVal& v) {
    if (v.kind != _CmVal::JARR || v.arr.empty() || v.arr[0].kind == _CmVal::JNULL) return nullptr;
    TreeNode* root = new TreeNode((int)v.arr[0].i);
    queue<TreeNode*> q;
    q.push(root);
    size_t i = 1;
    while (!q.empty() && i < v.arr.size()) {
        TreeNode* n = q.front(); q.pop();
        if (i < v.arr.size() && v.arr[i].kind != _CmVal::JNULL) {
            n->left = new TreeNode((int)v.arr[i].i);
            q.push(n->left);
        }
        i++;
        if (i < v.arr.size() && v.arr[i].kind != _CmVal::JNULL) {
            n->right = new TreeNode((int)v.arr[i].i);
            q.push(n->right);
        }
        i++;
    }
    return root;
}
static string _cmToJson(TreeNode* root) {
    if (!root) return "[]";
    vector<string> out;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        TreeNode* n = q.front(); q.pop();
        if (!n) out.push_back("null");
        else { out.push_back(to_string(n->val)); q.push(n->left); q.push(n->right); }
    }
    while (!out.empty() && out.back() == "null") out.pop_back();
    string s = "[";
    for (size_t i = 0; i < out.size(); ++i) { if (i) s += ","; s += out[i]; }
    return s + "]";
}
`
    : ""
}

static string _cmEscapeJson(const string& s) {
    string out = "\\"";
    for (char c : s) {
        if (c == '"') out += "\\\\\\"";
        else if (c == '\\\\') out += "\\\\\\\\";
        else if (c == '\\n') out += "\\\\n";
        else if (c == '\\r') out += "\\\\r";
        else if (c == '\\t') out += "\\\\t";
        else out.push_back(c);
    }
    return out + "\\"";
}

static string _cmToJson(int v) { return to_string(v); }
static string _cmToJson(long long v) { return to_string(v); }
static string _cmToJson(float v) { ostringstream os; os << v; return os.str(); }
static string _cmToJson(double v) { ostringstream os; os << v; return os.str(); }
static string _cmToJson(bool v) { return v ? "true" : "false"; }
static string _cmToJson(const string& v) { return _cmEscapeJson(v); }
template <typename T>
static string _cmToJson(const vector<T>& v) {
    string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i) out += ",";
        out += _cmToJson(v[i]);
    }
    return out + "]";
}
static string _cmToJson(const vector<bool>& v) {
    string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i) out += ",";
        out += (v[i] ? "true" : "false");
    }
    return out + "]";
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string _cmRaw((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());
    _CmParser _cmParser{_cmRaw, 0};
    _CmVal _cmRoot = _cmParser.parse();
${argLines.join("\n")}
    ${className} _cmSol;
    auto _cmRes = _cmSol.${metadata.functionName}(${callArgs.join(", ")});
    cout << "\\n${RESULT_MARKER}" << _cmToJson(_cmRes) << "\\n";
    return 0;
}
`;
}

// ---------------------------------------------------------------------------
// C Driver (parses JSON input directly from stdin)
// ---------------------------------------------------------------------------

function generateCDriver(userCode: string, metadata: FunctionMetadata): string {
  const extraHeaders = (metadata.imports?.C ?? []).join("\n");
  const readLines: string[] = [];
  const callArgs: string[] = [];
  const freeLines: string[] = [];

  metadata.parameters.forEach((param, idx) => {
    const varName = `_arg${idx}`;
    const keyExpr = JSON.stringify(param.name);
    switch (param.type) {
      case "int":
        readLines.push(`    int ${varName} = _cmGetInt(_cmRaw, ${keyExpr});`);
        callArgs.push(varName);
        break;
      case "float":
        readLines.push(`    float ${varName} = (float)_cmGetDouble(_cmRaw, ${keyExpr});`);
        callArgs.push(varName);
        break;
      case "double":
        readLines.push(`    double ${varName} = _cmGetDouble(_cmRaw, ${keyExpr});`);
        callArgs.push(varName);
        break;
      case "boolean":
        readLines.push(`    bool ${varName} = _cmGetBool(_cmRaw, ${keyExpr});`);
        callArgs.push(varName);
        break;
      case "string":
        readLines.push(`    char* ${varName} = _cmGetStr(_cmRaw, ${keyExpr});`);
        callArgs.push(varName);
        freeLines.push(`    free(${varName});`);
        break;
      case "int[]": {
        const sizeVar = `_arg${idx}Size`;
        readLines.push(`    int ${sizeVar} = 0;`);
        readLines.push(`    int* ${varName} = _cmGetIntArr(_cmRaw, ${keyExpr}, &${sizeVar});`);
        callArgs.push(varName, sizeVar);
        freeLines.push(`    free(${varName});`);
        break;
      }
      case "double[]":
      case "float[]": {
        const sizeVar = `_arg${idx}Size`;
        readLines.push(`    int ${sizeVar} = 0;`);
        readLines.push(
          `    double* ${varName} = _cmGetDoubleArr(_cmRaw, ${keyExpr}, &${sizeVar});`,
        );
        callArgs.push(varName, sizeVar);
        freeLines.push(`    free(${varName});`);
        break;
      }
      case "boolean[]": {
        const sizeVar = `_arg${idx}Size`;
        readLines.push(`    int ${sizeVar} = 0;`);
        readLines.push(`    bool* ${varName} = _cmGetBoolArr(_cmRaw, ${keyExpr}, &${sizeVar});`);
        callArgs.push(varName, sizeVar);
        freeLines.push(`    free(${varName});`);
        break;
      }
      case "string[]": {
        const sizeVar = `_arg${idx}Size`;
        readLines.push(`    int ${sizeVar} = 0;`);
        readLines.push(`    char** ${varName} = _cmGetStrArr(_cmRaw, ${keyExpr}, &${sizeVar});`);
        callArgs.push(varName, sizeVar);
        freeLines.push(`    for (int _fi = 0; _fi < ${sizeVar}; _fi++) free(${varName}[_fi]);`);
        freeLines.push(`    free(${varName});`);
        break;
      }
      case "int[][]": {
        const rowVar = `_arg${idx}Size`;
        const colVar = `_arg${idx}ColSize`;
        readLines.push(`    int ${rowVar} = 0;`);
        readLines.push(`    int* ${colVar} = NULL;`);
        readLines.push(
          `    int** ${varName} = _cmGetIntMat(_cmRaw, ${keyExpr}, &${rowVar}, &${colVar});`,
        );
        callArgs.push(varName, rowVar, colVar);
        freeLines.push(`    for (int _fi = 0; _fi < ${rowVar}; _fi++) free(${varName}[_fi]);`);
        freeLines.push(`    free(${varName}); free(${colVar});`);
        break;
      }
      case "string[][]": {
        const rowVar = `_arg${idx}Size`;
        const colVar = `_arg${idx}ColSize`;
        readLines.push(`    int ${rowVar} = 0;`);
        readLines.push(`    int* ${colVar} = NULL;`);
        readLines.push(
          `    char*** ${varName} = _cmGetStrMat(_cmRaw, ${keyExpr}, &${rowVar}, &${colVar});`,
        );
        callArgs.push(varName, rowVar, colVar);
        freeLines.push(
          `    for (int _fi = 0; _fi < ${rowVar}; _fi++) { for (int _fj = 0; _fj < ${colVar}[_fi]; _fj++) free(${varName}[_fi][_fj]); free(${varName}[_fi]); }`,
        );
        freeLines.push(`    free(${varName}); free(${colVar});`);
        break;
      }
      default:
        throw new Error(`Type ${param.type} is not supported for C function execution`);
    }
  });

  let callAndPrint: string;
  switch (metadata.returnType) {
    case "int":
      callAndPrint = `    int _cmRes = ${metadata.functionName}(${callArgs.join(", ")});\n    printf("\\n${RESULT_MARKER}%d\\n", _cmRes);`;
      break;
    case "double":
    case "float":
      callAndPrint = `    double _cmRes = ${metadata.functionName}(${callArgs.join(", ")});\n    printf("\\n${RESULT_MARKER}%g\\n", _cmRes);`;
      break;
    case "boolean":
      callAndPrint = `    bool _cmRes = ${metadata.functionName}(${callArgs.join(", ")});\n    printf("\\n${RESULT_MARKER}%s\\n", _cmRes ? "true" : "false");`;
      break;
    case "string":
      callAndPrint = `    char* _cmRes = ${metadata.functionName}(${callArgs.join(", ")});\n    printf("\\n${RESULT_MARKER}"); _cmPrintJsonStr(_cmRes ? _cmRes : ""); printf("\\n");`;
      break;
    case "int[]":
      callAndPrint = `    int _cmRetSize = 0;\n    int* _cmRes = ${metadata.functionName}(${callArgs.join(", ")}, &_cmRetSize);\n    printf("\\n${RESULT_MARKER}["); for (int i = 0; i < _cmRetSize; i++) { if (i) printf(","); printf("%d", _cmRes[i]); } printf("]\\n");\n    free(_cmRes);`;
      break;
    default:
      callAndPrint = `    int _cmRetSize = 0;\n    int* _cmRes = ${metadata.functionName}(${callArgs.join(", ")}, &_cmRetSize);\n    printf("\\n${RESULT_MARKER}["); for (int i = 0; i < _cmRetSize; i++) { if (i) printf(","); printf("%d", _cmRes[i]); } printf("]\\n");\n    free(_cmRes);`;
      break;
  }

  return `#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <string.h>
#include <ctype.h>
${extraHeaders ? extraHeaders + "\n" : ""}
${userCode}

static char* _cmReadStdinAll(void) {
    size_t cap = 4096, len = 0;
    char* buf = (char*)malloc(cap);
    if (!buf) exit(1);
    size_t n;
    while ((n = fread(buf + len, 1, cap - len - 1, stdin)) > 0) {
        len += n;
        if (cap - len - 1 == 0) {
            cap *= 2;
            buf = (char*)realloc(buf, cap);
            if (!buf) exit(1);
        }
    }
    buf[len] = '\\0';
    return buf;
}

static const char* _cmSkipWs(const char* p) {
    while (*p && isspace((unsigned char)*p)) p++;
    return p;
}

static const char* _cmSkipValue(const char* p);

static const char* _cmParseStrRaw(const char* p, char** out) {
    p++; /* skip opening quote */
    size_t cap = 64, len = 0;
    char* buf = (char*)malloc(cap);
    if (!buf) exit(1);
    while (*p && *p != '"') {
        char c = *p++;
        if (c == '\\\\' && *p) {
            char e = *p++;
            switch (e) {
                case 'n': c = '\\n'; break;
                case 'r': c = '\\r'; break;
                case 't': c = '\\t'; break;
                case 'b': c = '\\b'; break;
                case 'f': c = '\\f'; break;
                default: c = e; break;
            }
        }
        if (len + 2 >= cap) { cap *= 2; buf = (char*)realloc(buf, cap); if (!buf) exit(1); }
        buf[len++] = c;
    }
    if (*p == '"') p++;
    buf[len] = '\\0';
    if (out) *out = buf;
    else free(buf);
    return p;
}

static const char* _cmSkipValue(const char* p) {
    p = _cmSkipWs(p);
    if (*p == '"') return _cmParseStrRaw(p, NULL);
    if (*p == '[' || *p == '{') {
        char open = *p, close = (open == '[' ? ']' : '}');
        int depth = 1;
        p++;
        while (*p && depth > 0) {
            if (*p == '"') { p = _cmParseStrRaw(p, NULL); continue; }
            if (*p == open) depth++;
            else if (*p == close) depth--;
            p++;
        }
        return p;
    }
    while (*p && *p != ',' && *p != ']' && *p != '}') p++;
    return p;
}

static const char* _cmFindKey(const char* json, const char* key) {
    const char* p = _cmSkipWs(json);
    if (*p != '{') return NULL;
    p++;
    while (*p) {
        p = _cmSkipWs(p);
        if (*p == '}') return NULL;
        if (*p == ',') { p++; continue; }
        if (*p != '"') return NULL;
        char* k = NULL;
        p = _cmParseStrRaw(p, &k);
        p = _cmSkipWs(p);
        if (*p == ':') p++;
        p = _cmSkipWs(p);
        if (strcmp(k, key) == 0) { free(k); return p; }
        free(k);
        p = _cmSkipValue(p);
    }
    return NULL;
}

static int _cmGetInt(const char* json, const char* key) {
    const char* p = _cmFindKey(json, key);
    return p ? (int)strtol(p, NULL, 10) : 0;
}

static double _cmGetDouble(const char* json, const char* key) {
    const char* p = _cmFindKey(json, key);
    return p ? strtod(p, NULL) : 0.0;
}

static bool _cmGetBool(const char* json, const char* key) {
    const char* p = _cmFindKey(json, key);
    return p && *p == 't';
}

static char* _cmGetStr(const char* json, const char* key) {
    const char* p = _cmFindKey(json, key);
    if (!p || *p != '"') { char* e = (char*)malloc(1); e[0] = '\\0'; return e; }
    char* out = NULL;
    _cmParseStrRaw(p, &out);
    return out;
}

static int* _cmParseIntArrPtr(const char** pp, int* outSize) {
    const char* p = _cmSkipWs(*pp);
    int cap = 16, n = 0;
    int* arr = (int*)malloc((size_t)cap * sizeof(int));
    if (!arr) exit(1);
    if (*p == '[') {
        p++;
        while (*p) {
            p = _cmSkipWs(p);
            if (*p == ']') { p++; break; }
            if (*p == ',') { p++; continue; }
            char* endp = NULL;
            int val = (int)strtol(p, &endp, 10);
            if (n >= cap) { cap *= 2; arr = (int*)realloc(arr, (size_t)cap * sizeof(int)); if (!arr) exit(1); }
            arr[n++] = val;
            p = endp;
        }
    }
    *pp = p;
    *outSize = n;
    return arr;
}

static int* _cmGetIntArr(const char* json, const char* key, int* outSize) {
    const char* p = _cmFindKey(json, key);
    if (!p) { *outSize = 0; return (int*)malloc(sizeof(int)); }
    return _cmParseIntArrPtr(&p, outSize);
}

static double* _cmGetDoubleArr(const char* json, const char* key, int* outSize) {
    const char* p = _cmFindKey(json, key);
    int cap = 16, n = 0;
    double* arr = (double*)malloc((size_t)cap * sizeof(double));
    if (p && *p == '[') {
        p++;
        while (*p) {
            p = _cmSkipWs(p);
            if (*p == ']') { p++; break; }
            if (*p == ',') { p++; continue; }
            char* endp = NULL;
            double val = strtod(p, &endp);
            if (n >= cap) { cap *= 2; arr = (double*)realloc(arr, (size_t)cap * sizeof(double)); }
            arr[n++] = val;
            p = endp;
        }
    }
    *outSize = n;
    return arr;
}

static bool* _cmGetBoolArr(const char* json, const char* key, int* outSize) {
    const char* p = _cmFindKey(json, key);
    int cap = 16, n = 0;
    bool* arr = (bool*)malloc((size_t)cap * sizeof(bool));
    if (p && *p == '[') {
        p++;
        while (*p) {
            p = _cmSkipWs(p);
            if (*p == ']') { p++; break; }
            if (*p == ',') { p++; continue; }
            bool val = (*p == 't');
            p = _cmSkipValue(p);
            if (n >= cap) { cap *= 2; arr = (bool*)realloc(arr, (size_t)cap * sizeof(bool)); }
            arr[n++] = val;
        }
    }
    *outSize = n;
    return arr;
}

static char** _cmParseStrArrPtr(const char** pp, int* outSize) {
    const char* p = _cmSkipWs(*pp);
    int cap = 16, n = 0;
    char** arr = (char**)malloc((size_t)cap * sizeof(char*));
    if (*p == '[') {
        p++;
        while (*p) {
            p = _cmSkipWs(p);
            if (*p == ']') { p++; break; }
            if (*p == ',') { p++; continue; }
            if (*p == '"') {
                char* s = NULL;
                p = _cmParseStrRaw(p, &s);
                if (n >= cap) { cap *= 2; arr = (char**)realloc(arr, (size_t)cap * sizeof(char*)); }
                arr[n++] = s;
            } else {
                p = _cmSkipValue(p);
            }
        }
    }
    *pp = p;
    *outSize = n;
    return arr;
}

static char** _cmGetStrArr(const char* json, const char* key, int* outSize) {
    const char* p = _cmFindKey(json, key);
    if (!p) { *outSize = 0; return (char**)malloc(sizeof(char*)); }
    return _cmParseStrArrPtr(&p, outSize);
}

static int** _cmGetIntMat(const char* json, const char* key, int* outRows, int** outCols) {
    const char* p = _cmFindKey(json, key);
    int cap = 16, r = 0;
    int** mat = (int**)malloc((size_t)cap * sizeof(int*));
    int* cols = (int*)malloc((size_t)cap * sizeof(int));
    if (p && *p == '[') {
        p++;
        while (*p) {
            p = _cmSkipWs(p);
            if (*p == ']') { p++; break; }
            if (*p == ',') { p++; continue; }
            int c = 0;
            int* row = _cmParseIntArrPtr(&p, &c);
            if (r >= cap) {
                cap *= 2;
                mat = (int**)realloc(mat, (size_t)cap * sizeof(int*));
                cols = (int*)realloc(cols, (size_t)cap * sizeof(int));
            }
            mat[r] = row;
            cols[r] = c;
            r++;
        }
    }
    *outRows = r;
    *outCols = cols;
    return mat;
}

static char*** _cmGetStrMat(const char* json, const char* key, int* outRows, int** outCols) {
    const char* p = _cmFindKey(json, key);
    int cap = 16, r = 0;
    char*** mat = (char***)malloc((size_t)cap * sizeof(char**));
    int* cols = (int*)malloc((size_t)cap * sizeof(int));
    if (p && *p == '[') {
        p++;
        while (*p) {
            p = _cmSkipWs(p);
            if (*p == ']') { p++; break; }
            if (*p == ',') { p++; continue; }
            int c = 0;
            char** row = _cmParseStrArrPtr(&p, &c);
            if (r >= cap) {
                cap *= 2;
                mat = (char***)realloc(mat, (size_t)cap * sizeof(char**));
                cols = (int*)realloc(cols, (size_t)cap * sizeof(int));
            }
            mat[r] = row;
            cols[r] = c;
            r++;
        }
    }
    *outRows = r;
    *outCols = cols;
    return mat;
}

static void _cmPrintJsonStr(const char* s) {
    putchar('"');
    for (; *s; s++) {
        if (*s == '"') printf("\\\\\\"");
        else if (*s == '\\\\') printf("\\\\\\\\");
        else if (*s == '\\n') printf("\\\\n");
        else if (*s == '\\r') printf("\\\\r");
        else if (*s == '\\t') printf("\\\\t");
        else putchar(*s);
    }
    putchar('"');
}

int main(void) {
    char* _cmRaw = _cmReadStdinAll();
${readLines.join("\n")}
${callAndPrint}
${freeLines.join("\n")}
    free(_cmRaw);
    return 0;
}
`;
}
