// Exact wording from SDD sections 8, 9, 14 and 15. Amounts arrive already formatted.
// Each phase adds the messages it needs.

/** "Winter coat" becomes "winter coat" inside a sentence. "Halden Cycles" is a name, and stays. */
const lowerFirst = (name: string) => (/\s\p{Lu}/u.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1))

export const messages = {
  // Home
  leftThisMonth: (amount: string) => `${amount} left this month.`,
  leftLabel: "left this month",
  leftTodayLabel: "Left today",
  overLabel: "over this month",
  spentLabel: "Spent this month",
  seeWhatChanged: "See what changed",
  perDay: (amount: string, lastDay: string) => `About ${amount} a day until ${lastDay}`,
  incomeExpected: (amount: string, from: string) => `Includes ${amount} still expected from ${from}`,
  incomeLate: (amount: string) => `${amount} hasn't arrived yet. Leave it out for now?`,
  incomeHigher: (amount: string, from: string) => `${amount} more than planned from ${from}.`,
  plansTooHigh: "Your plans add up to more than your income this month",
  lastMonthLeft: (month: string, amount: string) => `${month} ended with ${amount} left.`,
  lastMonthOver: (month: string, amount: string) => `${month} ended ${amount} over.`,

  // After an expense
  capLeft: (amount: string, category: string) => `${amount} left for ${category} this month.`,
  capNothingLeft: (category: string, left: string) =>
    `Nothing left for ${category} this month. You still have ${left} overall.`,
  capNothingLeftNoIncome: (category: string) => `Nothing left for ${category} this month.`,
  capOver: (over: string, category: string, left: string) =>
    `${over} over on ${category}. You still have ${left} this month.`,
  capOverNoIncome: (over: string, category: string) => `${over} over on ${category}.`,
  monthOver: (amount: string) => `${amount} over this month. Here's what changed.`,
  monthOverGoal: (amount: string, goal: string) =>
    `${amount} over this month. Your ${goal} goal could cover it, or you can leave it as it is.`,
  spentThisMonth: (amount: string) => `${amount} spent this month.`,
  refund: (amount: string, shop: string) => `${amount} back from ${shop}.`,
  moneyBack: (amount: string) => `${amount} back`,

  // Expenses from the bank
  amountChanged: (shop: string, before: string, after: string) => `${shop} changed from ${before} to ${after}`,
  holdReleased: (amount: string, shop: string) => `A ${amount} hold from ${shop} was released`,
  possibleDuplicate: (amount: string) => `Is this the same as your earlier ${amount}?`,
  ownTransfer: "Between your accounts",
  cashWithdrawal: "Spent or still in your wallet?",
  removedDuplicate: "Removed. We kept the earlier one.",
  sameAsByHand: (amount: string, date: string) => `You added ${amount} by hand on ${date}. Is it the same expense?`,
  joined: (kept: string) => (kept ? `Joined. Your ${kept} still here.` : "Joined."),
  newToCheck: (count: number) => `${count} new expenses to check`,
  fixedCostUpdated: (name: string, amount: string) => `${name} is ${amount} a month from now on.`,
  moneyBackTitle: "Money back",
  addedToMonth: (month: string) => `Added to ${month}`,
  fixedCostChanged: (name: string, now: string, planned: string) =>
    `${name} was ${now} instead of ${planned}. Use this from now on?`,

  // Suggestions
  learned: (shop: string) => `You usually put ${shop} here.`,
  bestGuess: "Our best guess",
  bestGuessBecause: (reason: string) => `Our best guess. ${reason}`,
  knownShop: (shop: string, category: string) => `Most people file ${shop} under ${category}.`,
  nameMentions: (word: string) => `The name mentions ${/^[aeiou]/.test(word) ? "an" : "a"} ${word}.`,
  noSuggestion: "We're not sure about this one. Where does it go?",
  changeEarlier: (count: number, shop: string) =>
    `Also change the ${count === 1 ? "earlier expense" : `${count} earlier expenses`} from ${shop}?`,

  changedEarlier: (count: number, category: string) =>
    count === 1 ? `Changed. The earlier expense is in ${category} too.` : `Changed. The ${count} earlier expenses are in ${category} too.`,

  // Categories, caps and goals
  categoryNameMissing: "Give this category a name.",
  categoryExists: (name: string) => `You already have ${name}.`,
  capBelowSpent: (spent: string) => `You've already spent ${spent} here this month.`,
  goalDateTooEarly: "Choose a date after this month.",
  goalNeedsMore: (amount: string, month: string) => `${amount} more a month would keep ${month}.`,
  goalNeedsLaterDate: "Choose a later date to keep going.",

  // Installments
  installmentLate: (name: string) => `The ${lowerFirst(name)} payment hasn't gone through yet.`,
  extraCost: (amount: string) => `${amount} more than paying at once`,
  installmentFinished: (name: string, amount: string) =>
    `That was the last payment for your ${lowerFirst(name)}. ${amount} a month is free again.`,
  oncePaid: (name: string) => `${name} is paid.`,
  paymentsProblem: "Choose between 1 and 24 payments.",
  lessThanPrice: "This adds up to less than the price.",
  eachPayment: (count: number, amount: string) => (count === 1 ? `One payment of ${amount}` : `${count} payments of ${amount}`),
  lastDiffers: (count: number, amount: string, last: string) => `${count} payments of ${amount}, the last one ${last}`,
  inTotal: (amount: string) => `${amount} in total`,
  payInInstallments: "Paying in installments?",
  inPayments: (name: string, count: number) => `${name} is in ${count} payments.`,
  firstCounts: "The first payment counts this month.",
  eachHint: "Only if the shop charges extra.",
  tryEmpty: "Enter a price and the number of payments, and see each month before and after.",
  oneAgain: (name: string) => `${name} is one payment again.`,
  stillToPayShort: "still to pay",
  paidShort: "Paid",
  lateShort: "Late",
  paidOffLabel: "Paid off",
  paidOff: (name: string) => `${name} is paid off.`,
  payOffHow: "Pay the shop first, then mark it here. Afterall can never move your money.",
  toPayNow: "To pay now",
  leftNow: (month: string) => `Left in ${month} now`,
  leftAfter: "Left after paying it off",
  overAfter: "Over after paying it off",
  freeFrom: (amount: string, month: string) => `${amount} a month is free from ${month}.`,
  takeOffPayments: (name: string) => `Take this off your ${lowerFirst(name)} payments?`,
  takeOffHow: (amount: string) => `${amount} is still to pay. The last payments go first.`,
  lessToPay: (amount: string, name: string) => `${amount} less to pay on ${name}.`,
  restIsMoneyBack: (amount: string) => `${amount} counts as money back.`,
  offPayments: "Taken off your payments",
  plannedShort: "Planned",
  plannedPurchase: "Planned purchase",
  plannedFrom: (payments: number, month: string) => (payments === 1 ? `One payment in ${month}` : `${payments} payments from ${month}`),
  onePaymentOn: (date: string) => `One payment on ${date}`,
  isPlanned: (name: string) => `${name} is planned. You'll find it in Coming up.`,
  planRemoved: (name: string) => `${name} is no longer planned.`,
  addedToComingUp: "Added to Coming up.",

  // Try a purchase
  tryFits: "Every month stays above what you usually spend.",
  tryClose: (month: string, after: string, usual: string) =>
    `${month} would leave ${after}. You usually spend about ${usual}.`,
  tryShort: (month: string, after: string, short: string) =>
    `${month} would leave ${after}, about ${short} less than you usually spend.`,

  before: (amount: string) => `${amount} before`,
  noChange: "No change",

  // Home, New expense and Coming up
  toCheck: (count: number) => `${count} ${count === 1 ? "expense" : "expenses"} to check`,
  toCheckShort: "To check",
  notSorted: "Not sorted yet",
  next: (name: string, amount: string, date: string) => `Next: ${name}, ${amount} on ${date}.`,
  lastPayment: "Last payment.",
  lastPaymentOf: (names: string) => `Last payment: ${names}`,
  spentOf: (spent: string, available: string) => `${spent} spent of ${available}`,
  updatedMinutes: (minutes: number) => `Updated ${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`,
  updatedNow: "Updated just now",
  updating: "Updating",
  lastUpdated: (account: string, when: string) => `${account} was last updated ${when}.`,
  bankOffline: (account: string) => `We couldn't reach ${account}. Your other accounts are up to date.`,
  notSaved: "That didn't save. Your changes are still here.",
  added: "Added.",
  undone: "Undone.",
  chooseCategory: "Choose a category.",
  slow: "This is taking longer than usual",
  loading: "Loading",
  amountHidden: "amount hidden",
  payment: (number: number, of: number) =>
    of === 1 ? "One payment" : `Payment\u00a0${number}\u00a0of\u00a0${of}`,
  ends: (month: string) => `Ends ${month}`,
  stillToPay: "still to pay on installments",
  committed: (amount: string) => `${amount} committed`,
  leftBefore: "Left before everyday spending",

  // Empty states
  noIncome: "Add your income and we'll show what's left each month.",
  noExpenses: "A fresh month. Nothing spent yet.",
  noInstallments: "Nothing to pay in installments.",
  noFixedCosts: "Rent, phone, subscriptions: add what you pay every month.",

  noSpending: "Your expenses will appear here.",
  nothingFound: (search: string, when?: string) => `Nothing found for "${search}"${when ? ` in ${when}` : ""}.`,
  noneIn: (when: string) => `No expenses in ${when}.`,
  noneInCategory: (category: string, first: string, last: string) =>
    `No ${category} expenses ${first === last ? `in ${first}` : `from ${first} to ${last}`}.`,
  noMatch: "No expenses match these filters.",
  allSorted: "All sorted. Nothing to check.",

  // Checking several
  position: (number: number, of: number) => `${number} of ${of}`,
  checkedForNow: (toCheck: string) => `That's all for now. ${toCheck}.`,

  // Spending
  found: (count: number, when: string, total: string) =>
    `${count} ${count === 1 ? "expense" : "expenses"} in ${when} · ${total} in total`,
  allYears: "all years",
  partOf: (amount: string) => `Part of ${amount}`,
  today: "Today",
  yesterday: "Yesterday",
  refundShort: "Refund",
  fixedCost: "Fixed cost",
  installment: "Installment",
  withdrawal: "Cash withdrawal",
  notInBudget: "Not in your budget",
  splitInto: (names: string) => `Split: ${names}`,

  // Expense detail
  demoRate: (dollars: string) => `Demo rate: €1 = ${dollars}`,
  byHand: "Added by hand",
  pending: "Pending. The amount may still change.",
  countHelp: "Turn this off to leave it out of your budget.",
  fromBank: "This came from your bank, so its amount and date can't be changed.",
  planned: "This is already part of your plan for the month.",
  removed: "That expense was removed.",

  // After a change
  moved: (category: string, shop: string) => `Moved to ${category}. We'll remember ${shop}.`,
  movedOnly: (category: string) => `Moved to ${category}.`,
  bankName: (name: string) => `Your bank calls it ${name}.`,
  renamed: (name: string) => `We'll call it ${name} from now on.`,
  renamedBack: (name: string) => `Back to ${name}.`,
  deleted: "Deleted.",
  noteSaved: "Note saved.",
  noteRemoved: "Note removed.",
  leftOut: "Left out of your budget.",
  backIn: "Back in your budget.",
  splitSaved: (parts: number) => `Split into ${parts} categories.`,
  splitRemoved: (category: string) => `No longer split. All of it is in ${category}.`,
  changesSaved: "Changes saved.",
  incomeLeftOut: (from: string) => `${from} is left out for this month.`,

  // Forms
  amountMissing: "Enter an amount.",
  amountZero: "Enter an amount above zero.",
  amountNotReadable: "Use numbers only, like 24.50.",
  amountTooLarge: "Enter an amount under 1,000,000.",
  dateMissing: "Choose a date.",
  dateInFuture: "Choose today or an earlier date.",
  dateForComingUp: "This date is in the future. Add it to Coming up instead?",
  toAssign: (amount: string) => `${amount} still to assign.`,
  tooMuch: (amount: string) => `${amount} too much.`,
  assigned: "It all adds up.",
  sameCategory: "Choose a different category for each part.",
  leaveForm: "Leave without saving?",

  // Demo controls
  demoOnly: "This is a demo. No real bank is involved.",
  nextPurchase: (number: number, of: number) => `Next: purchase ${number} of ${of}.`,
  allPurchases: "That was the last purchase.",
  separate: "Nothing you do here is saved.",
  resetDemo: "Reset the demo?",

  // App and device
  reconnect: (account: string) => `${account} needs you to reconnect. Nothing has been lost.`,
  offline: "You're offline. You can keep using Afterall, and we'll update when you're back.",
  storageBlocked: "Changes won't be saved in this browser. You can still try everything.",
  notFound: "We can't find that page.",
  unexpected: "Something went wrong on our side. Your data is safe.",
}
