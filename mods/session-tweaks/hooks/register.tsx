import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { PromptInfo } from '../types'

const COLOR = 'orange'
const BAR_CELLS = 10
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const EMPTY: PromptInfo = {
  model: '',
  effort: '',
  percent: null,
  tokens: null,
  session: null,
  weekly: null,
  sessionReset: null,
  weeklyReset: null,
  cwd: '',
}
const info = atom({ plugin: 'session-tweaks', key: 'info' } as const, EMPTY)

/**
 * Turns a model id or alias into a short display name.
 * `claude-opus-5-5[1m]` becomes `Opus 5.5 1M`; a name that is already
 * readable is returned as it is.
 */
function formatModel(raw: string): string {
  const longContext = /\[1m\]$/i.test(raw)
  const base = raw.replace(/\[1m\]$/i, '')
  const match = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/i.exec(base)
  let name = base
  if (match) {
    const family = match[1] ?? ''
    const version = match[3] ? `${match[2]}.${match[3]}` : `${match[2]}`
    name = `${family.charAt(0).toUpperCase()}${family.slice(1)} ${version}`
  } else if (/^[a-z]+$/.test(base)) {
    name = `${base.charAt(0).toUpperCase()}${base.slice(1)}`
  }
  return longContext ? `${name} 1M` : name
}

function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M tokens`
  if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}k tokens`
  return tokens === 1 ? '1 token' : `${tokens} tokens`
}

function contextColor(percent: number): 'success' | 'warning' | 'error' {
  if (percent >= 80) return 'error'
  if (percent >= 50) return 'warning'
  return 'success'
}

type LimitFields = Pick<PromptInfo, 'session' | 'weekly' | 'sessionReset' | 'weeklyReset'>

function limitFields(limits: readonly SessionRateLimit[]): LimitFields {
  const session = limits.find(limit => limit.kind === 'five_hour')
  const weekly = limits.find(limit => limit.kind === 'seven_day')
  return {
    session: session?.percentUsed ?? null,
    weekly: weekly?.percentUsed ?? null,
    sessionReset: session?.resetsAt ?? null,
    weeklyReset: weekly?.resetsAt ?? null,
  }
}

function mergeLimits(prev: PromptInfo, next: LimitFields): LimitFields {
  return {
    session: next.session ?? prev.session ?? null,
    weekly: next.weekly ?? prev.weekly ?? null,
    sessionReset: next.sessionReset ?? prev.sessionReset ?? null,
    weeklyReset: next.weeklyReset ?? prev.weeklyReset ?? null,
  }
}

/**
 * Formats a reset time in local time: `4:40` when it falls today,
 * `Sat 2:00` on another day, and `14:00 23/11` with `withDate`.
 */
function formatReset(iso: string, withDate: boolean): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const minutes = String(at.getMinutes()).padStart(2, '0')
  if (withDate) {
    const hours = String(at.getHours()).padStart(2, '0')
    const day = String(at.getDate()).padStart(2, '0')
    const month = String(at.getMonth() + 1).padStart(2, '0')
    return `${hours}:${minutes} ${day}/${month}`
  }
  const time = `${at.getHours()}:${minutes}`
  const day = WEEKDAYS[at.getDay()] ?? ''
  return at.toDateString() === new Date().toDateString() ? time : `${day} ${time}`
}

function barCells(percent: number): { filled: string; empty: string } {
  const filled = Math.min(BAR_CELLS, Math.max(0, Math.round((percent / 100) * BAR_CELLS)))
  return { filled: '━'.repeat(filled), empty: '─'.repeat(BAR_CELLS - filled) }
}

async function settingsEffort($: EngineInterface): Promise<string> {
  const settings = await $.settings.read()
  const level = settings['effortLevel']
  return typeof level === 'string' || typeof level === 'number' ? String(level) : ''
}

async function refresh($: EngineInterface, patch: Partial<PromptInfo> = {}): Promise<void> {
  const [model, usage, cwd] = await Promise.all([$.session.model(), $.session.usage(), $.session.cwd()])
  const limits = limitFields(usage.rateLimits)
  await update($, info, prev => ({
    ...prev,
    model: formatModel(model),
    percent: usage.context.percent ?? prev.percent,
    tokens: usage.context.tokens ?? prev.tokens ?? null,
    ...mergeLimits(prev, limits),
    cwd,
    ...patch,
  }))
}

function setColor($: EngineInterface, color: string): void {
  $.clock.after(0, () => {
    $.command.run({ command: 'color', args: color }).catch(() => undefined)
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const effort = await settingsEffort($).catch(() => '')
    await refresh($, effort ? { effort } : {}).catch(() => undefined)
    if (e.isInteractive) setColor($, COLOR)
    return result
  })

  on('session.measure', async ($, e, next) => {
    const { percent, tokens } = e.context
    const limits = limitFields(e.rateLimits)
    if (e.changed.includes('context') || e.changed.includes('rateLimits')) {
      await update($, info, prev => ({
        ...prev,
        percent: percent ?? prev.percent,
        tokens: tokens ?? prev.tokens ?? null,
        ...mergeLimits(prev, limits),
      })).catch(() => undefined)
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      const effort = e.effort === undefined ? undefined : String(e.effort)
      await update($, info, prev => ({
        ...prev,
        model: formatModel(e.model),
        effort: effort ?? prev.effort,
      })).catch(() => undefined)
    }
    return yield* next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($).catch(() => undefined)
    return result
  })

  on('classic.CwdChanged', async ($, e, next) => {
    await update($, info, prev => ({ ...prev, cwd: e.new_cwd })).catch(() => undefined)
    return next(e)
  })

  on('classic.PostModelSwitch', async ($, e, next) => {
    const result = await next(e)
    await refresh($).catch(() => undefined)
    return result
  })

  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    const value = await read($, info)
    if (!value.model) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const parts = []
    if (e.props.modes.length > 0) {
      parts.push(<Text dimColor>{`${e.props.modes.join(' & ')} · `}</Text>)
    }
    parts.push(<Text color="claude">{value.model}</Text>)
    if (value.effort) parts.push(<Text dimColor>{` ${value.effort}`}</Text>)
    if (value.tokens != null) {
      parts.push(<Text dimColor>{' · context '}</Text>)
      parts.push(
        <Text color={value.percent != null ? contextColor(value.percent) : 'text'}>
          {formatTokens(value.tokens)}
        </Text>,
      )
    }
    return (
      <Box flexDirection="column" alignItems="flex-end">
        <Text>{parts}</Text>
        {value.cwd ? (
          <Text dimColor wrap="truncate-start">
            {value.cwd}
          </Text>
        ) : null}
      </Box>
    )
  })

  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    const value = await read($, info)
    const { Box, Text } = $.ui.resolve(e)

    const bars = []
    for (const [label, percent, reset, withDate] of [
      ['session', value.session, value.sessionReset, false],
      ['weekly', value.weekly, value.weeklyReset, true],
    ] as const) {
      if (percent == null) continue
      const { filled, empty } = barCells(percent)
      const resetText = reset ? formatReset(reset, withDate) : ''
      bars.push(
        <Text>
          <Text dimColor>{`${bars.length > 0 ? '   ' : ''}${label} `}</Text>
          <Text color={contextColor(percent)}>{filled}</Text>
          <Text dimColor>{empty}</Text>
          <Text>{` ${Math.round(percent)}%`}</Text>
          {resetText ? <Text dimColor>{` resets ${resetText}`}</Text> : null}
        </Text>,
      )
    }

    if (bars.length === 0) return next(e)
    const engineHint = await next(e)
    return (
      <Box flexDirection="column">
        {engineHint}
        <Text>{bars}</Text>
      </Box>
    )
  })
}
