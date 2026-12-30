import { DEMO_RATE, today } from "../config/demo"
import type { Expense, Money } from "../logic/types"

// SAMPLE DATA: the 8 simulated purchases (SDD section 10), in order.

function purchase(number: number, merchant: string, cents: number, currency: Money["currency"] = "EUR"): Expense {
  return {
    id: `purchase-${number}`,
    merchant,
    paid: { cents, currency },
    rate: DEMO_RATE,
    date: today(),
    accountId: currency === "USD" ? "quillmere" : "ostrel",
    source: "bank",
    status: "pending",
    kind: "everyday",
    categoryId: null,
    checked: false,
    inBudget: true,
  }
}

export const purchases: Expense[] = [
  purchase(1, "Loaf Theory", 8_40),
  purchase(2, "Marlow Market", 33_00, "USD"),
  purchase(3, "Fig & Ferry", 38_40),
  purchase(4, "Paper Lantern Books", 24_00),
  purchase(5, "Halden Cycles", 129_00),
  // The refund of the Tarn & Tassel expense that waits to be checked.
  { ...purchase(6, "Tarn & Tassel", 102_00), kind: "refund", linkedTo: `${today().slice(0, 7)}-23` },
  purchase(7, "Fig & Ferry", 38_40),
  purchase(8, "TRX 90182", 11_00, "USD"),
]
