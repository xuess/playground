// Text fingerprint shared with scripts/generate-narration.py.
// NFKC normalize, strip whitespace / punctuation / separators, then two
// FNV-1a lanes (64-bit). Keep this implementation in sync with the script.
export function speechHash(text: string): string {
  const normalized = (text || '').normalize('NFKC')
  let h1 = 0x811c9dc5
  let h2 = 0xc2b2ae3d
  for (const ch of normalized) {
    if (/\s/u.test(ch) || /[\p{P}\p{Z}]/u.test(ch)) continue
    const cp = ch.codePointAt(0)!
    h1 = Math.imul(h1 ^ cp, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ ((cp + 0x9e3779b9) >>> 0), 0x85ebca6b) >>> 0
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')
}
