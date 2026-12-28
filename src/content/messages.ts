// Exact wording from SDD sections 8, 9, 14 and 15. Amounts arrive already formatted.
// Each phase adds the messages it needs.

const lowerFirst = (name: string) => name.charAt(0).toLowerCase() + name.slice(1)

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

  // Categories, caps and goals
  categoryExists: (name: string) => `You already have ${name}.`,
  capBelowSpent: (spent: string) => `You've already spent ${spent} here this month.`,
  goalDateTooEarly: "Choose a date after this month.",
  goalNeedsMore: (amount: string, month: string) => `${amount} more a month would keep ${month}.`,
  goalNeedsLaterDate: "Choose a later date to keep going.",

  // Installments
  installmentLate: (name: string) => `The ${lowerFirst(name)} payment hasn't gone through yet.`,
  extraCost: (amount: string) => `${amount} more than paying at once`,

  // Try a purchase
  tryFits: "Every month stays above what you usually spend.",
  tryClose: (month: string, after: string, usual: string) =>
    `${month} would leave ${after}. You usually spend about ${usual}.`,
  tryShort: (month: string, after: string, short: string) =>
    `${month} would leave ${after}, about ${short} less than you usually spend.`,

  // Home, New expense and Coming up
  toCheck: (count: number) => `${count} ${count === 1 ? "expense" : "expenses"} to check`,
  toCheckShort: "To check",
  notSorted: "Not sorted yet",
  next: (name: string, amount: string, date: string) => `Next: ${name}, ${amount} on ${date}.`,
  lastPayment: "Last payment.",
  lastPaymentOf: (names: string) => `Last payment: ${names}`,
  updatedMinutes: (minutes: number) => `Updated ${minutes} minutes ago`,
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
  payment: (number: number, of: number) => `Payment\u00a0${number}\u00a0of\u00a0${of}`,
  ends: (month: string) => `Ends ${month}`,
  stillToPay: "still to pay on installments",
  committed: (amount: string) => `${amount} committed`,
  leftBefore: "Left before everyday spending",

  // Empty states
  noIncome: "Add your income and we'll show what's left each month.",
  noExpenses: "A fresh month. Nothing spent yet.",
  noInstallments: "Nothing to pay in installments.",
  noFixedCosts: "Rent, phone, subscriptions: add what you pay every month.",

  // Phase 2 preview only
  later: "This part comes later. It isn't in the preview.",
}
