/** For comparing names: capitals, accents, punctuation and extra spaces don't matter. */
export function normalize(name: string): string {
  const plain = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  const words = plain.replace(/[^\p{L}\p{N}]+/gu, " ").trim()
  return words || plain.trim()
}

export const sameName = (a: string, b: string) => normalize(a) === normalize(b)
