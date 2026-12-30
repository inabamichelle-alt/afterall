import { monthsBetween } from "../logic/dates"
import { divideRounded } from "../logic/money"

// SAMPLE DATA (SDD section 10): everyday expenses from January 2018 to three months ago, for the
// month and year filters. Every name and amount is invented, and the same on every load.
//
// Loaf Theory, Paper Lantern Books, Halden Cycles and PYMT 4471 KLR are left out on purpose:
// the expenses to check and the simulated purchases depend on their earlier expenses.

const shops = {
  market: ["Marlow Market", "groceries", "EUR"],
  fig: ["Fig & Ferry", "eating-out", "EUR"],
  noodle: ["Noodle Parade", "eating-out", "EUR"],
  kettle: ["Corner Kettle", "eating-out", "USD"],
  ride: ["Zippa Ride", "rides", "EUR"],
  cinema: ["Velloway Cinema", "fun", "EUR"],
  hall: ["Wrenlight Hall", "fun", "USD"],
  home: ["Brindlewick Homeware", "home", "EUR"],
  goods: ["Ottermere Goods", "shopping", "EUR"],
  pharmacy: ["Pellandine Pharmacy", "health", "EUR"],
  doctor: ["Dr. Imani Cole", "health", "EUR"],
} as const

type Bought = [day: number, shop: keyof typeof shops, cents: number, note?: string]

/** One list for each month of the year, at 2025 prices. Days stay under 27, because they move a little each year. */
const months: Bought[][] = [
  [[3, "market", 58_40], [5, "ride", 16_50], [8, "fig", 42_00], [11, "noodle", 24_50], [13, "market", 49_75], [16, "cinema", 21_00], [18, "kettle", 17_60], [20, "goods", 45_00, "Warm gloves"], [22, "pharmacy", 14_80], [25, "market", 61_30]],
  [[2, "market", 52_10], [4, "noodle", 26_80], [7, "ride", 21_40], [10, "market", 48_60], [13, "fig", 54_50, "Dinner with Noor"], [15, "hall", 41_80, "Winter concert"], [17, "home", 64_00], [20, "noodle", 22_90], [23, "kettle", 15_40], [26, "ride", 18_20]],
  [[2, "market", 55_20], [5, "fig", 46_50], [8, "ride", 19_30], [10, "doctor", 52_00, "Yearly check-up"], [12, "market", 47_90], [15, "hall", 48_40], [17, "noodle", 25_90], [20, "goods", 59_00, "Spring jacket"], [23, "market", 60_50], [25, "kettle", 16_50]],
  [[1, "market", 57_30], [4, "cinema", 22_00], [6, "home", 86_00, "Plants for the balcony"], [9, "ride", 24_60], [12, "noodle", 27_40], [14, "market", 51_85], [17, "fig", 49_80, "Lunch with Sam"], [20, "pharmacy", 16_90], [22, "kettle", 18_70], [25, "ride", 17_10]],
  [[2, "market", 54_60], [5, "ride", 17_80], [7, "fig", 53_20], [10, "goods", 38_00, "Present for Mum"], [12, "market", 46_35], [15, "noodle", 23_80], [18, "hall", 39_60], [20, "kettle", 14_30], [23, "home", 42_00], [26, "market", 63_10]],
  [[1, "market", 62_40, "Picnic in the park"], [4, "cinema", 19_50], [6, "fig", 57_60], [9, "ride", 28_90], [11, "market", 50_25], [14, "kettle", 19_80], [17, "noodle", 26_10], [19, "doctor", 48_00], [22, "hall", 52_80, "Open-air concert"], [25, "ride", 20_70]],
  [[2, "market", 48_90], [4, "ride", 34_20, "To the airport"], [7, "fig", 63_80, "Dinner by the sea"], [10, "goods", 64_00, "Sandals and a hat"], [12, "noodle", 22_70], [15, "market", 44_15], [18, "ride", 31_80, "Home from the airport"], [21, "kettle", 20_90], [24, "cinema", 20_50], [26, "pharmacy", 23_50, "Sun cream"]],
  [[3, "market", 51_70], [5, "noodle", 21_60], [8, "ride", 26_40], [10, "fig", 51_50], [13, "hall", 46_20], [15, "market", 45_95], [18, "kettle", 17_05], [21, "home", 54_00, "Fan for the bedroom"], [24, "noodle", 25_30], [26, "market", 56_80]],
  [[2, "market", 59_15], [4, "ride", 18_60], [6, "home", 94_00, "New bedding"], [9, "fig", 47_30], [12, "cinema", 23_00], [14, "market", 53_40], [17, "kettle", 15_95], [19, "goods", 72_00, "Shoes for work"], [22, "noodle", 24_10], [25, "ride", 22_30]],
  [[1, "market", 56_05], [4, "fig", 50_60], [7, "ride", 20_20], [9, "pharmacy", 19_60, "Cold medicine"], [12, "noodle", 28_20], [14, "market", 49_35], [17, "hall", 50_60, "Friday concert"], [20, "kettle", 18_15], [23, "cinema", 21_50], [26, "ride", 19_90]],
  [[2, "market", 60_80], [5, "noodle", 23_40], [8, "ride", 25_70], [10, "doctor", 52_00], [13, "fig", 56_00, "Dinner with the team"], [15, "market", 52_65], [18, "home", 76_00, "Blanket and candles"], [21, "kettle", 16_50], [24, "ride", 21_10], [26, "noodle", 29_70]],
  [[2, "market", 55_90], [4, "goods", 88_00, "Christmas presents"], [7, "fig", 62_00], [9, "hall", 57_20, "Christmas concert"], [12, "ride", 23_40], [14, "market", 58_25], [17, "noodle", 29_50], [19, "home", 58_00, "Lights for the tree"], [22, "market", 94_50, "Christmas dinner"], [25, "kettle", 14_85]],
]

/** Exactly €1,380.00: this month counts in "usual spending", with the two after it. The notes fit any season. */
const threeMonthsAgo: Bought[] = [
  [2, "market", 64_80],
  [4, "goods", 146_00, "A present for Mum"],
  [5, "ride", 22_60],
  [7, "fig", 68_00],
  [9, "hall", 66_00, "Evening concert"],
  [10, "market", 57_35],
  [11, "noodle", 31_50],
  [12, "home", 189_00, "Dining chair and lamp"],
  [14, "ride", 18_40],
  [15, "goods", 92_50, "Presents for Noor and Sam"],
  [16, "pharmacy", 21_65],
  [17, "kettle", 22_00],
  [18, "market", 71_20],
  [19, "cinema", 24_00],
  [20, "fig", 74_00, "Dinner with the family"],
  [21, "home", 86_00, "Lights for the hallway"],
  [22, "market", 114_80, "Dinner for eight"],
  [23, "ride", 31_20, "To Mum's"],
  [27, "noodle", 33_00],
  [29, "market", 64_00],
  [31, "fig", 90_00, "Dinner with friends"],
]

export type OldExpense = { day: number; merchant: string; cents: number; currency: "EUR" | "USD"; categoryId: string; note?: string; cash: boolean }

const old = ([day, shop, cents, note]: Bought, cash = false): OldExpense => {
  const [merchant, categoryId, currency] = shops[shop]
  return { day, merchant, cents, currency, categoryId, cash, ...(note ? { note } : {}) }
}

/** Prices rise 3 points a year, in steps of 5 cents. A few expenses are missing each month, so no two years are the same. */
function monthOfYear(year: number, index: number): OldExpense[] {
  const percent = 100 + 3 * (year - 2025)
  return (months[index] ?? [])
    .filter(([, , , note], i) => note || (year * 7 + index * 3 + i) % 9 !== 0)
    .map(([day, shop, cents, note]) =>
      old([day + (year % 3), shop, divideRounded(cents * percent, 500) * 5, note], shop === "noodle" && (year + index) % 2 === 0),
    )
}

const FIRST_YEAR = 2018

/** Every month from January 2018 to `last`, as ["2018-01", its expenses]. */
export const history = (last: string): [month: string, expenses: OldExpense[]][] =>
  Array.from({ length: monthsBetween(`${FIRST_YEAR}-01`, last) + 1 }, (_, i) => {
    const year = FIRST_YEAR + Math.floor(i / 12)
    const index = i % 12
    const month = `${year}-${String(index + 1).padStart(2, "0")}`
    return [month, month === last ? threeMonthsAgo.map((bought) => old(bought)) : monthOfYear(year, index)]
  })
