import type { Account } from "../logic/types"

// SAMPLE DATA: invented banks, each name searched once (SDD section 10). None of them is real.
export const banks: Pick<Account, "id" | "name" | "ending" | "currency">[] = [
  { id: "ostrel", name: "Ostrel Bank", ending: "0418", currency: "EUR" },
  { id: "quillmere", name: "Quillmere", ending: "7725", currency: "USD" },
  { id: "halvenor", name: "Halvenor", ending: "3360", currency: "EUR" },
  { id: "corvessa", name: "Corvessa", ending: "5902", currency: "USD" },
]
