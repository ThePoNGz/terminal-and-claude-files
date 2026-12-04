export const THEME = {
  text: '#FFFFE3',
  gutter: '#5A5A50',
  muted: '#A8A894',
  keyword: '#FF6C00',
  string: '#CFD59A',
  number: '#E6C88A',
  function: '#F2F2C4',
  comment: '#8C8C7D',
  added: '#3FB950',
  removed: '#E5534B',
  addedLine: '#132415',
  addedWord: '#1C4321',
  removedLine: '#2A1714',
  removedWord: '#51231F',
} as const

export type Span = { text: string; color: string; italic?: boolean; background?: string }
export type Range = readonly [start: number, end: number]

/** The text that closes a comment or string left open by an earlier line. */
export type OpenBlock = { close: string; isComment: boolean } | null

type Language = {
  lineComments: readonly string[]
  blocks: readonly (readonly [open: string, close: string, isComment: boolean])[]
  keywords: ReadonlySet<string>
  ignoreCase?: boolean
}

const words = (list: string): ReadonlySet<string> => new Set(list.split(' '))

const C_BLOCK = ['/*', '*/', true] as const
const SCRIPT: Language = {
  lineComments: ['//'],
  blocks: [C_BLOCK, ['`', '`', false]],
  keywords: words(
    'abstract as async await break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface is keyof let namespace new null of private protected public readonly return satisfies set static super switch this throw true try type typeof undefined var void while with yield',
  ),
}
const COMPILED: Language = {
  lineComments: ['//'],
  blocks: [C_BLOCK],
  keywords: words(
    'abstract as async auto await bool break case catch chan char class const continue crate default defer delete do double else enum explicit extends extern false final finally float fn for foreach func fun go goto if impl implements import in inline instanceof int interface let long loop map match mod move mut namespace new nil null nullptr operator override package private protected pub public range ref return self short signed sizeof static string struct super switch template this throw throws trait true try type typedef typename union unsafe unsigned use using val var virtual void volatile when where while',
  ),
}
const PYTHON: Language = {
  lineComments: ['#'],
  blocks: [
    ['"""', '"""', false],
    ["'''", "'''", false],
  ],
  keywords: words(
    'False None True and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return self try while with yield',
  ),
}
const SHELL: Language = {
  lineComments: ['#'],
  blocks: [],
  keywords: words(
    'begin break case class continue def do done elif else elsif end ensure esac export false fi for function if in local module next nil require rescue return self then true unless until when while yield',
  ),
}
const POWERSHELL: Language = {
  lineComments: ['#'],
  blocks: [['<#', '#>', true]],
  keywords: words(
    'begin break catch class continue do else elseif end enum exit filter finally for foreach function if in param process return switch throw trap try until using while',
  ),
  ignoreCase: true,
}
const AUTOHOTKEY: Language = {
  lineComments: [';'],
  blocks: [C_BLOCK],
  keywords: words(
    'and as break case catch class continue else extends false finally for global if in is local loop not or return static switch this throw true try unset until while',
  ),
  ignoreCase: true,
}
const CONFIG: Language = { lineComments: ['#'], blocks: [], keywords: words('true false null yes no on off') }
const JSON_LIKE: Language = { lineComments: ['//'], blocks: [C_BLOCK], keywords: words('true false null') }
const CSS: Language = { lineComments: [], blocks: [C_BLOCK], keywords: words('important') }
const SQL: Language = {
  lineComments: ['--'],
  blocks: [C_BLOCK],
  keywords: words(
    'add all alter and as asc begin between by case check column commit constraint create default delete desc distinct drop else end exists false foreign from function group having if in index inner insert into is join key left like limit not null on or order outer policy primary references returning returns right rollback select set table then true union unique update using values view when where with',
  ),
  ignoreCase: true,
}

const LANGUAGES: Readonly<Record<string, Language>> = Object.fromEntries(
  (
    [
      ['js jsx mjs cjs ts tsx mts cts', SCRIPT],
      ['c h cc cpp hpp cs go java kt rs swift dart php zig', COMPILED],
      ['py pyi', PYTHON],
      ['sh bash zsh rb', SHELL],
      ['ps1 psm1 psd1', POWERSHELL],
      ['ahk', AUTOHOTKEY],
      ['toml yaml yml ini conf env', CONFIG],
      ['json jsonc json5', JSON_LIKE],
      ['css scss less', CSS],
      ['sql', SQL],
    ] as const
  ).flatMap(([extensions, language]) => extensions.split(' ').map(extension => [extension, language])),
)

const STRING = /^(?:"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)/
const NUMBER = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\w*/
const WORD = /^[\p{L}_$][\p{L}\p{N}_$]*/u

/** Splits one line into colored spans, and returns any block it leaves open. */
export function highlight(line: string, path: string, open: OpenBlock): { spans: Span[]; open: OpenBlock } {
  const extension = /\.([^.\\/]+)$/.exec(path)?.[1]?.toLowerCase() ?? ''
  const language = Object.hasOwn(LANGUAGES, extension) ? LANGUAGES[extension] : undefined
  if (!language) return { spans: [{ text: line, color: THEME.text }], open: null }

  const spans: Span[] = []
  const push = (text: string, color: string, italic = false): void => {
    const last = spans[spans.length - 1]
    if (last && last.color === color && !!last.italic === italic) last.text += text
    else if (text) spans.push({ text, color, italic })
  }
  const pushBlock = (text: string, isComment: boolean): void =>
    push(text, isComment ? THEME.comment : THEME.string, isComment)

  let at = 0
  while (at < line.length) {
    if (open) {
      const end = line.indexOf(open.close, at)
      const stop = end < 0 ? line.length : end + open.close.length
      pushBlock(line.slice(at, stop), open.isComment)
      if (end >= 0) open = null
      at = stop
      continue
    }
    const rest = line.slice(at)
    const block = language.blocks.find(([start]) => rest.startsWith(start))
    if (block) {
      pushBlock(block[0], block[2])
      open = { close: block[1], isComment: block[2] }
      at += block[0].length
      continue
    }
    const startsWord = at === 0 || /\s/.test(line.charAt(at - 1))
    if (language.lineComments.some(mark => rest.startsWith(mark) && (mark.length > 1 || startsWord))) {
      push(rest, THEME.comment, true)
      break
    }
    const string = STRING.exec(rest)?.[0]
    const number = string ? undefined : NUMBER.exec(rest)?.[0]
    const word = string || number ? undefined : WORD.exec(rest)?.[0]
    if (string) push(string, THEME.string)
    else if (number) push(number, THEME.number)
    else if (word) {
      const isKeyword = language.keywords.has(language.ignoreCase ? word.toLowerCase() : word)
      const isCall = line.charAt(at + word.length) === '('
      push(word, isKeyword ? THEME.keyword : isCall ? THEME.function : THEME.text)
    } else push(rest.charAt(0), THEME.text)
    at += (string ?? number ?? word ?? ' ').length
  }
  return { spans, open }
}

/** Finds the changed middle of two lines, or null where they have little in common. */
export function changedRanges(before: string, after: string): { before: Range; after: Range } | null {
  const shortest = Math.min(before.length, after.length)
  let start = 0
  while (start < shortest && before[start] === after[start]) start++
  let end = 0
  while (end < shortest - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++
  const isWordChar = (char: string | undefined): boolean => char !== undefined && /\w/.test(char)
  while (start > 0 && isWordChar(before[start - 1]) && (isWordChar(before[start]) || isWordChar(after[start]))) start--
  while (end > 0 && isWordChar(before[before.length - end]) && (isWordChar(before[before.length - end - 1]) || isWordChar(after[after.length - end - 1]))) end--
  const shared = before.slice(0, start).trim().length + before.slice(before.length - end).trim().length
  if (shared < Math.max(before.trim().length, after.trim().length) * 0.4) return null
  return { before: [start, before.length - end], after: [start, after.length - end] }
}

/** Puts a background on the part of the spans that the range covers. */
export function markRange(spans: readonly Span[], [from, to]: Range, background: string): Span[] {
  const marked: Span[] = []
  let at = 0
  for (const span of spans) {
    const cuts = [0, from - at, to - at, span.text.length].map(cut => Math.min(span.text.length, Math.max(0, cut)))
    for (let part = 0; part < 3; part++) {
      const text = span.text.slice(cuts[part], cuts[part + 1])
      if (text) marked.push(part === 1 ? { ...span, text, background } : { ...span, text })
    }
    at += span.text.length
  }
  return marked
}

export type Hunk = { oldStart: number; newStart: number; lines: readonly string[] }
export type Row = { number: number; kind: ' ' | '+' | '-'; spans: Span[] }

/** Turns a patch into numbered, colored rows, with null between hunks. */
export function diffRows(hunks: readonly Hunk[], path: string): (Row | null)[] {
  const rows: (Row | null)[] = []
  for (const [index, hunk] of hunks.entries()) {
    if (index > 0) rows.push(null)
    let oldLine = hunk.oldStart
    let newLine = hunk.newStart
    let oldOpen: OpenBlock = null
    let newOpen: OpenBlock = null
    const lines = hunk.lines
      .filter(line => !line.startsWith('\\'))
      .map(line => ({ kind: line.charAt(0), text: line.slice(1).replace(/\t/g, '    ').replace(/[\x00-\x1f\x7f]/g, '') }))

    const changed = new Map<number, Range>()
    for (let at = 0; at < lines.length; ) {
      let removed = at
      while (lines[removed]?.kind === '-') removed++
      let added = removed
      while (lines[added]?.kind === '+') added++
      for (let pair = 0; pair < Math.min(removed - at, added - removed); pair++) {
        const ranges = changedRanges(lines[at + pair]?.text ?? '', lines[removed + pair]?.text ?? '')
        if (!ranges) continue
        changed.set(at + pair, ranges.before)
        changed.set(removed + pair, ranges.after)
      }
      at = Math.max(added, at + 1)
    }

    for (const [position, { kind, text }] of lines.entries()) {
      const isRemoved = kind === '-'
      const result = highlight(text, path, isRemoved ? oldOpen : newOpen)
      if (kind !== '+') oldOpen = result.open
      if (!isRemoved) newOpen = result.open
      const range = changed.get(position)
      rows.push({
        number: isRemoved ? oldLine : newLine,
        kind: isRemoved ? '-' : kind === '+' ? '+' : ' ',
        spans: range ? markRange(result.spans, range, isRemoved ? THEME.removedWord : THEME.addedWord) : result.spans,
      })
      if (kind !== '+') oldLine++
      if (!isRemoved) newLine++
    }
  }
  return rows
}
