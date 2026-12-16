import { useEffect } from 'react'
import LINES from './narration-lines.json'
import { audio } from './audio'

type NarrationGroup = {
  character: string
  style: string
  texts: string[]
}

const GROUPS = LINES.lines as Record<string, NarrationGroup>
const CHARACTERS = LINES.voices as Record<string, string>

export type NarrationCharacter = keyof typeof LINES.voices

/** Pick a line from a registered group (random by default). */
export function pickLine(id: string, index?: number): string {
  const group = GROUPS[id]
  if (!group || !group.texts.length) return ''
  if (index !== undefined) return group.texts[((index % group.texts.length) + group.texts.length) % group.texts.length]
  return group.texts[Math.floor(Math.random() * group.texts.length)]
}

/** Speak one registered group; falls back to the browser voice if the clip is missing. */
export function sayGroup(id: string, index?: number) {
  const group = GROUPS[id]
  if (!group) return
  const text = pickLine(id, index)
  if (!text) return
  audio.narrate(text, group.character)
}

/** Speak an exact line (used for dynamic messages that are also listed in narration-lines.json). */
export function say(text: string, character: string = 'narrator') {
  if (!text) return
  audio.narrate(text, character)
}

/** Fetch + decode every clip a screen may need so the first tap sounds instantly. */
export async function preloadNarration(prefix: string) {
  const items: Array<{ text: string; character: string }> = []
  for (const [id, group] of Object.entries(GROUPS)) {
    if (!id.startsWith(prefix)) continue
    for (const text of group.texts) items.push({ text, character: group.character })
  }
  if (items.length) await audio.preloadNarration(items)
}

/**
 * Preload all clips under `prefix` and (optionally) speak an intro group once
 * when a screen mounts. StrictMode's double effect is absorbed by the small
 * dedupe window inside audio.narrate().
 */
export function useNarration(prefix: string, introGroup?: string) {
  useEffect(() => {
    void preloadNarration(prefix)
    if (!introGroup) return
    const timer = window.setTimeout(() => sayGroup(introGroup), 140)
    return () => window.clearTimeout(timer)
  }, [prefix, introGroup])
}

export const narrationInfo = {
  model: LINES.model,
  promptVersion: LINES.promptVersion,
  voices: CHARACTERS,
  groups: GROUPS,
}
