// CodeMirror setup. Deliberately no autocompletion, no snippets, no auto-closing
// brackets and no linting: the point is to write the code yourself.
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { go } from "@codemirror/lang-go";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { rust } from "@codemirror/lang-rust";
import {
  bracketMatching,
  defaultHighlightStyle,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
  StreamLanguage,
  syntaxHighlighting,
} from "@codemirror/language";
import { haskell } from "@codemirror/legacy-modes/mode/haskell";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import { Vim, vim } from "@replit/codemirror-vim";
import { Compartment, EditorState, type Extension, StateEffect, StateField } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  Decoration,
  type DecorationSet,
  drawSelection,
  dropCursor,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection,
} from "@codemirror/view";
import type { LangId } from "./api.ts";

function languageSupport(lang: LangId): Extension {
  switch (lang) {
    case "typescript":
      return [javascript({ typescript: true }), indentUnit.of("  ")];
    case "python":
      return [python(), indentUnit.of("    ")];
    case "rust":
      return [rust(), indentUnit.of("    ")];
    case "go":
      return [go(), indentUnit.of("\t"), EditorState.tabSize.of(4)];
    case "haskell":
      return [StreamLanguage.define(haskell), indentUnit.of("  ")];
    case "java":
      return [java(), indentUnit.of("    ")];
  }
}

// Red background on lines the compiler or a panic pointed at.
const setErrorLines = StateEffect.define<number[]>();
const errorLineMark = Decoration.line({ class: "cm-error-line" });
const errorLines = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    let next = marks.map(tr.changes);
    for (const effect of tr.effects) {
      if (!effect.is(setErrorLines)) continue;
      const doc = tr.state.doc;
      const lines = [...new Set(effect.value)].filter((n) => n >= 1 && n <= doc.lines).sort((a, b) => a - b);
      next = Decoration.set(lines.map((n) => errorLineMark.range(doc.line(n).from)));
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const baseTheme = EditorView.theme({
  "&": { height: "100%", fontSize: "14px" },
  ".cm-scroller": { fontFamily: "var(--mono)", lineHeight: "1.55" },
  ".cm-error-line": { backgroundColor: "rgba(224, 108, 117, 0.16)" },
});

function common(lang: LangId, languageSlot: Compartment): Extension[] {
  return [
    lineNumbers(),
    highlightSpecialChars(),
    foldGutter(),
    drawSelection(),
    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
    bracketMatching(),
    highlightSelectionMatches(),
    languageSlot.of(languageSupport(lang)),
    oneDark,
    baseTheme,
  ];
}

export interface CodeEditor {
  view: EditorView;
  setDoc(text: string, lang: LangId): void;
  getDoc(): string;
  goToLine(line: number): void;
  markLines(lines: number[]): void;
  setVim(on: boolean, focus?: boolean): void;
}

export function createEditor(
  parent: HTMLElement,
  opts: { onChange: (text: string) => void; onRun: () => void; onActivity: () => void; vim: boolean },
): CodeEditor {
  const languageSlot = new Compartment();
  const vimSlot = new Compartment();
  let lang: LangId = "typescript";
  let silent = false;
  let vimOn = opts.vim;
  // :w runs the tests, like saving in a terminal workflow with a test watcher.
  Vim.defineEx("write", "w", () => opts.onRun());

  const vimExtension = (on: boolean): Extension => (on ? vim({ status: true }) : []);
  const extensions = (l: LangId): Extension[] => [
    // Vim must come before the other keymaps so it sees keys first.
    vimSlot.of(vimExtension(vimOn)),
    ...common(l, languageSlot),
    highlightActiveLineGutter(),
    history(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    rectangularSelection(),
    highlightActiveLine(),
    errorLines,
    keymap.of([
      { key: "Mod-Enter", run: () => (opts.onRun(), true) },
      { key: "Mod-s", run: () => true, preventDefault: true },
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      indentWithTab,
    ]),
    EditorView.updateListener.of((u) => {
      if (u.docChanged && !silent) opts.onChange(u.state.doc.toString());
      if (u.docChanged || u.selectionSet) opts.onActivity();
    }),
  ];

  const view = new EditorView({ parent, state: EditorState.create({ doc: "", extensions: extensions(lang) }) });

  return {
    view,
    setDoc(text, newLang) {
      silent = true;
      // A fresh state also resets undo history, so undo can't jump back into another exercise.
      lang = newLang;
      view.setState(EditorState.create({ doc: text, extensions: extensions(lang) }));
      // setState keeps the old scroll offset; a new file should open at the top.
      view.scrollDOM.scrollTop = 0;
      view.scrollDOM.scrollLeft = 0;
      silent = false;
    },
    getDoc: () => view.state.doc.toString(),
    goToLine(line) {
      const doc = view.state.doc;
      const target = doc.line(Math.min(Math.max(line, 1), doc.lines));
      view.dispatch({ selection: { anchor: target.from }, effects: EditorView.scrollIntoView(target.from, { y: "center" }) });
      view.focus();
    },
    markLines(lines) {
      view.dispatch({ effects: setErrorLines.of(lines) });
    },
    setVim(on, focus = true) {
      if (on !== vimOn) {
        vimOn = on;
        view.dispatch({ effects: vimSlot.reconfigure(vimExtension(on)) });
      }
      if (focus) view.focus();
    },
  };
}

/** Read-only viewer for tests and reference solutions. */
export function createViewer(parent: HTMLElement, text: string, lang: LangId): EditorView {
  return new EditorView({
    parent,
    state: EditorState.create({
      doc: text,
      extensions: [
        ...common(lang, new Compartment()),
        EditorView.lineWrapping,
        EditorState.readOnly.of(true),
        EditorView.editable.of(false),
      ],
    }),
  });
}
