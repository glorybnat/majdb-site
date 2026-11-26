"use client";
import React from "react";
import { LuCopy, LuCheck } from "react-icons/lu";

/**
 * Recursively extract plain text from a React node tree.
 * Used to get copyable text from shiki-highlighted token spans.
 */
type ReactLikeNode =
  | string
  | number
  | boolean
  | null
  | undefined
  | { props?: { children?: ReactLikeNode | ReactLikeNode[] } }
  | Array<ReactLikeNode>;

function toText(node: ReactLikeNode): string {
  if (node == null || node === false) return "";
  if (typeof node === "string") return node;
  if (typeof node === "number" || typeof node === "boolean") return String(node);
  if (Array.isArray(node)) return node.map(toText).join("");
  if (typeof node === "object" && "props" in node) {
    return toText(
      (node as { props?: { children?: ReactLikeNode } }).props?.children as ReactLikeNode
    );
  }
  return "";
}

type PreProps = React.HTMLAttributes<HTMLPreElement> & {
  "data-language"?: string;
  "data-theme"?: string;
};

export function CodeBlock(props: PreProps) {
  const {
    children,
    className,
    "data-language": dataLang,
    "data-theme": dataTheme,
    ...rest
  } = props;

  const lang = dataLang ?? "text";

  // Extract plain text from already-highlighted React tree for clipboard
  const codeText = React.useMemo(
    () => toText(children as ReactLikeNode).replace(/\n$/, ""),
    [children]
  );

  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCopy = React.useCallback(async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(codeText);
      } else {
        const ta = document.createElement("textarea");
        ta.value = codeText;
        ta.style.cssText = "position:fixed;left:-9999px;top:-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore copy errors
    }
  }, [codeText]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <figure className="code-card ht not-prose my-8 rounded-[var(--radius)]">
      {/* Header bar */}
      <div className="code-head flex items-center gap-3 pl-4 pr-2.5 py-2">
        <span className="flex-1 select-none font-mono text-[11px] leading-none" style={{ color: "var(--fg-muted)" }}>
          {lang}
        </span>

        {/* Copy button: fixed width so the label swap never shifts layout */}
        <span className="relative shrink-0">
          {copied && (
            <span className="copied-note hand" aria-hidden="true">
              copied
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "Copied" : "Copy code"}
            aria-live="polite"
            className="code-copy inline-flex items-center justify-center gap-1 w-[64px] rounded-[var(--radius-golden)] px-1.5 py-1 text-[10.5px] font-medium"
            data-copied={copied || undefined}
          >
            {copied ? <LuCheck size={11} /> : <LuCopy size={11} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </span>
      </div>

      {/* Syntax-highlighted code */}
      <pre
        {...rest}
        data-language={dataLang}
        data-theme={dataTheme}
        className={[
          "overflow-x-auto py-5 text-sm leading-[1.72]",
          "[&_code]:block [&_code]:font-[var(--font-geist-mono)]",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </pre>
    </figure>
  );
}

export default CodeBlock;
