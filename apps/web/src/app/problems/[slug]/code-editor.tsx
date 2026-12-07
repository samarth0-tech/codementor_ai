"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { OnMount } from "@monaco-editor/react";
import { useTheme } from "@/components/theme-provider";

const Monaco = dynamic(() => import("@monaco-editor/react").then((m) => m.default), {
  ssr: false,
  loading: () => (
    <div className="flex h-[460px] items-center justify-center bg-card text-sm text-fg-muted">
      Loading editor...
    </div>
  ),
});

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  monacoLanguage: string;
  fontSize?: number;
  height?: string;
  onRun: () => void;
  onSubmit?: () => void;
}

export function CodeEditor({
  value,
  onChange,
  monacoLanguage,
  fontSize = 14,
  height = "460px",
  onRun,
  onSubmit,
}: CodeEditorProps) {
  const { resolvedTheme } = useTheme();

  const runRef = useRef(onRun);
  const submitRef = useRef(onSubmit);
  useEffect(() => {
    runRef.current = onRun;
    submitRef.current = onSubmit;
  });

  const handleMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Shift | monaco.KeyCode.Enter, () =>
      submitRef.current?.(),
    );
  };

  return (
    <Monaco
      height={height}
      language={monacoLanguage}
      value={value}
      theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
      onChange={(next) => onChange(next ?? "")}
      onMount={handleMount}
      options={{
        minimap: { enabled: false },
        fontSize,
        tabSize: 4,
        automaticLayout: true,
        scrollBeyondLastLine: false,
        padding: { top: 12 },
        ariaLabel: "Code editor",
      }}
    />
  );
}
