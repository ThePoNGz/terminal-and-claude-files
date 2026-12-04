import { HighlightStyle } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const MONO = "var(--font-fira-code), ui-monospace, monospace";

/** The look of the complete example: Fira Code 14/22, orange caret and selection. */
export const codeTheme = EditorView.theme(
  {
    "&": {
      height: "100%",
      backgroundColor: "var(--editor)",
      color: "var(--cream)",
      fontSize: "14px",
    },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": {
      fontFamily: MONO,
      lineHeight: "22px",
      fontVariantLigatures: "none",
      scrollbarWidth: "thin",
      scrollbarColor: "var(--line) transparent",
    },
    ".cm-content": {
      padding: "14px 0 48px",
      caretColor: "var(--brand)",
    },
    ".cm-line": { padding: "0 28px 0 14px" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--brand)" },
    "& .cm-selectionBackground, &.cm-focused .cm-selectionBackground, & .cm-content ::selection":
      { backgroundColor: "color-mix(in srgb, var(--brand) 30%, transparent)" },
    ".cm-activeLine": { backgroundColor: "transparent" },
    "&.cm-focused .cm-activeLine": {
      backgroundColor: "color-mix(in srgb, var(--cream) 3.5%, transparent)",
    },
    ".cm-gutters": {
      backgroundColor: "var(--editor)",
      color: "var(--line-dashed)",
      borderRight: "1px solid var(--line-subtle)",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      padding: "0 12px 0 14px",
      minWidth: "44px",
    },
    ".cm-activeLineGutter": { backgroundColor: "transparent" },
    "&.cm-focused .cm-activeLineGutter": { color: "var(--muted-text)" },
    ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": {
      backgroundColor: "var(--surface-2)",
      outline: "1px solid var(--line-dashed)",
    },
    // Diff colours, for the classes that @codemirror/merge puts on changed code.
    "&.cm-merge-b .cm-changedLine, &.cm-merge-b .cm-inlineChangedLine": {
      backgroundColor: "color-mix(in srgb, var(--code-added) 14%, transparent)",
    },
    "&.cm-merge-a .cm-changedLine, & .cm-deletedChunk": {
      backgroundColor:
        "color-mix(in srgb, var(--code-removed) 14%, transparent)",
    },
    "& .cm-deletedChunk": { paddingLeft: "14px" },
    "&.cm-merge-b .cm-changedText": {
      background: "color-mix(in srgb, var(--code-added) 32%, transparent)",
    },
    "&.cm-merge-a .cm-changedText, & .cm-deletedChunk .cm-deletedText, &.cm-merge-b .cm-deletedText":
      {
        background: "color-mix(in srgb, var(--code-removed) 32%, transparent)",
      },
    "&.cm-merge-b .cm-changedLineGutter": { background: "var(--code-added)" },
    "&.cm-merge-a .cm-changedLineGutter, & .cm-deletedLineGutter": {
      background: "var(--code-removed)",
    },
  },
  { dark: true },
);

/** Keywords orange, strings, numbers and function names in their tokens, comments dim. */
export const codeHighlight = HighlightStyle.define([
  {
    tag: [
      tags.keyword,
      tags.controlKeyword,
      tags.moduleKeyword,
      tags.operatorKeyword,
      tags.definitionKeyword,
      tags.modifier,
      tags.self,
      tags.null,
      tags.bool,
    ],
    color: "var(--brand)",
  },
  {
    tag: [tags.string, tags.special(tags.string), tags.character, tags.regexp],
    color: "var(--code-string)",
  },
  { tag: [tags.number, tags.integer, tags.float], color: "var(--code-number)" },
  {
    tag: [
      tags.function(tags.variableName),
      tags.function(tags.propertyName),
      tags.function(tags.definition(tags.variableName)),
      tags.macroName,
    ],
    color: "var(--code-function)",
    fontWeight: "500",
  },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment, tags.docComment],
    color: "var(--dim)",
    fontStyle: "italic",
  },
  { tag: tags.processingInstruction, color: "var(--brand)" },
]);
