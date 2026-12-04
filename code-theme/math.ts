import { HighlightStyle } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { typstTags } from "codemirror-lang-typst/lezer";

export const mathTheme = EditorView.theme(
  {
    "&": {
      height: "100%",
      fontSize: "13.5px",
      backgroundColor: "transparent",
      color: "var(--code-variable)",
    },
    ".cm-content": {
      fontFamily: "var(--font-mono)",
      padding: "14px 0",
      caretColor: "var(--brand)",
    },
    ".cm-cursor": { borderLeftColor: "var(--brand)" },
    ".cm-gutters": {
      backgroundColor: "transparent",
      border: "none",
      color: "var(--line-dashed)",
    },
    ".cm-activeLine": { backgroundColor: "transparent" },
    ".cm-activeLineGutter": { backgroundColor: "transparent" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
      backgroundColor: "var(--brand-tint)",
    },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "inherit", lineHeight: "22px" },
  },
  { dark: true },
);

const commentHighlight = {
  tag: tags.comment,
  color: "var(--dim)",
  fontStyle: "italic",
};

export const latexHighlight = HighlightStyle.define([
  { tag: tags.tagName, color: "var(--brand)" },
  { tag: tags.atom, color: "var(--code-string)" },
  { tag: tags.keyword, color: "var(--code-punctuation)" },
  { tag: tags.bracket, color: "var(--muted-text)" },
  { tag: tags.number, color: "var(--code-string)" },
  commentHighlight,
]);

export const typstHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--brand)" },
  { tag: tags.function(tags.variableName), color: "var(--brand)" },
  { tag: typstTags.interpolated, color: "var(--brand)" },
  { tag: typstTags.listMarker, color: "var(--brand)" },
  { tag: typstTags.mathDelimiter, color: "var(--code-punctuation)" },
  { tag: tags.escape, color: "var(--code-punctuation)" },
  { tag: tags.labelName, color: "var(--code-punctuation)" },
  { tag: [tags.string, tags.number], color: "var(--code-string)" },
  { tag: [tags.atom, tags.bool, tags.null], color: "var(--code-string)" },
  { tag: tags.monospace, color: "var(--code-string)" },
  { tag: tags.propertyName, color: "var(--code-string)" },
  {
    tag: [tags.operator, tags.punctuation, tags.paren],
    color: "var(--muted-text)",
  },
  { tag: tags.heading, fontWeight: "600", color: "var(--cream)" },
  { tag: tags.strong, fontWeight: "600" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.link, textDecoration: "underline" },
  { tag: tags.invalid, color: "var(--paper-error)" },
  commentHighlight,
]);
