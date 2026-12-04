export type PromptInfo = {
  model: string
  effort: string
  percent: number | null
  tokens: number | null
  session: number | null
  weekly: number | null
  sessionReset: string | null
  weeklyReset: string | null
  cwd: string
}

declare module 'claude-code' {
  interface PluginState {
    'session-tweaks': { info: PromptInfo }
  }
}
