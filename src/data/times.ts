// SAMPLE DATA: when the invented everyday expenses were paid. Every time is invented, and the same on every load.

const evening = ["19:35", "20:15", "20:50", "21:10"]
const lunch = ["12:55", "13:10", "13:25", "13:40"]

/** Times that fit each shop. The date chooses one of them. */
const byShop: Record<string, string[]> = {
  "Marlow Market": ["18:40", "11:15", "19:05", "10:30", "17:50"],
  "Loaf Theory": ["08:35", "09:10", "08:50"],
  "Zippa Ride": ["08:20", "18:55", "22:45", "07:40", "23:15"],
  "Fig & Ferry": [...lunch, ...evening],
  "Noodle Parade": ["13:05", "19:50", "12:45", "20:25"],
  "Corner Kettle": ["10:40", "15:20", "16:05"],
  "Velloway Cinema": ["18:15", "20:40", "17:30"],
  "Wrenlight Hall": ["19:10", "19:25", "18:50"],
  "Brindlewick Homeware": ["11:45", "16:30", "15:10", "12:20"],
  "Ottermere Goods": ["17:15", "12:35", "16:45"],
  "Pellandine Pharmacy": ["10:10", "17:40", "18:25"],
  "Dr. Imani Cole": ["09:30", "11:20", "15:45"],
  "Paper Lantern Books": ["16:20", "12:10"],
  "Tarn & Tassel": ["17:25", "13:50"],
}

/** "Lunch with Sam" was at lunchtime, and dinner in the evening. */
const fitting = (merchant: string, note: string) => {
  if (merchant === "Fig & Ferry" || merchant === "Noodle Parade") {
    if (/lunch/i.test(note)) return lunch
    if (/dinner|birthday/i.test(note)) return evening
  }
  if (/late train/i.test(note)) return ["23:40"]
  return byShop[merchant]
}

/** Undefined for a shop that isn't in the list. */
export function timeFor(merchant: string, date: string, note = ""): string | undefined {
  const times = fitting(merchant, note)
  return times?.[(Number(date.slice(2, 4)) + Number(date.slice(5, 7)) * 5 + Number(date.slice(8, 10)) * 3) % times.length]
}
