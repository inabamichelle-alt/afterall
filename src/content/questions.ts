// The FAQ, and what the simulated assistant answers from (SDD section 7, Help).
// Every answer describes what the app does today. `words` are other ways people ask the same thing.

export type Question = {
  id: string
  question: string
  answer: string
  words: string
  link?: { to: string; label: string }
}
export type QuestionGroup = { name: string; questions: Question[] }

export const questionGroups: QuestionGroup[] = [
  {
    name: "Accounts",
    questions: [
      {
        id: "connect",
        question: "How do I connect a bank?",
        answer: "Open Accounts in Settings and choose Connect an account. In this demo the banks are invented, so there is nothing to sign in to.",
        words: "add link account banking sync setup",
        link: { to: "/settings/accounts", label: "Open Accounts" },
      },
      {
        id: "connect-fails",
        question: "Why can't I connect my bank?",
        answer: "Your bank may need to allow it first. Open your bank's app, or call the number on your card. Until then, you can add expenses by hand.",
        words: "connection failed error not working broken problem refused link",
        link: { to: "/settings/accounts", label: "Open Accounts" },
      },
      {
        id: "reconnect",
        question: "Why do I have to connect my bank again?",
        answer: "Banks ask you to agree again from time to time, to keep your account safe. Nothing you sorted is lost, and new expenses appear once you reconnect.",
        words: "reconnect expired renew keeps disconnecting stopped permission consent",
      },
      {
        id: "without-bank",
        question: "Can I use Afterall without a bank?",
        answer: "Yes. Add your income, your fixed costs and your expenses by hand. Everything else works the same.",
        words: "manual manually no account hand only cash",
      },
      {
        id: "not-updated",
        question: "Why don't I see my latest expense?",
        answer: "Some banks take a little while to send it. At the bottom of Home you can see when accounts were last updated, and refresh them. You can also add the expense by hand.",
        words: "missing transaction purchase not showing update delay refresh sync late recent",
        link: { to: "/", label: "Go to Home" },
      },
      {
        id: "disconnect",
        question: "What happens when I disconnect a bank?",
        answer: "New expenses stop coming in. You choose whether to keep the past ones. Your income, fixed costs, installments and anything you added by hand stay either way.",
        words: "remove delete account unlink stop bank",
        link: { to: "/settings/accounts", label: "Open Accounts" },
      },
      {
        id: "currencies",
        question: "Can I use euros and dollars together?",
        answer: "Yes. Each expense keeps the currency you paid in, and totals use your main currency. You can change the main currency in Settings.",
        words: "currency currencies exchange rate convert dollar euro foreign abroad travel",
        link: { to: "/settings", label: "Open Settings" },
      },
    ],
  },
  {
    name: "Expenses",
    questions: [
      {
        id: "add",
        question: "How do I add an expense by hand?",
        answer: "Tap Add expense on Home or in Spending. Only the amount is required. You can also say where it was, the category, and if you paid with cash, by card or by bank transfer.",
        words: "manual manually cash enter new create purchase transfer card",
        link: { to: "/spending", label: "Open Spending" },
      },
      {
        id: "wrong-category",
        question: "An expense is in the wrong category. How do I change it?",
        answer: "Open the expense and choose Change category. Afterall remembers your choice for the next time at the same shop.",
        words: "recategorize incorrect mistake move categorise categorize sorted fix",
        link: { to: "/spending", label: "Open Spending" },
      },
      {
        id: "learning",
        question: "How does Afterall choose a category?",
        answer: "It looks at the shop, and at what you chose there before. When it isn't sure, it asks you. You can see, correct and remove what it has learned in Settings.",
        words: "automatic suggestion learn learned remember rules ai guess sort",
        link: { to: "/settings/learned", label: "See what it has learned" },
      },
      {
        id: "edit-categories",
        question: "Can I create or change categories?",
        answer: "Yes. In Settings, open Categories to create, rename or delete one, or to change its icon. When you delete one that has expenses, you choose where they go.",
        words: "custom own new rename icon delete add category edit",
        link: { to: "/settings/categories", label: "Open Categories" },
      },
      {
        id: "duplicate",
        question: "Why do I see the same expense twice?",
        answer: "A bank sometimes sends a payment twice, or sends one you already added by hand. Afterall asks you when two look alike. If one is still there, open it and turn off Count in my budget. One you added by hand can also be deleted.",
        words: "duplicate double duplicated repeated charged counted",
      },
      {
        id: "pending",
        question: "What does pending mean?",
        answer: "The shop has asked for the money, but the bank hasn't finished the payment. The amount can still change, for example at a hotel or a petrol station. Afterall updates it for you.",
        words: "status hold changed amount different settled processing reserved",
      },
      {
        id: "split",
        question: "Can I split one expense over several categories?",
        answer: "Yes. Open the expense, choose Split into categories, and give each part an amount and a category.",
        words: "divide separate parts supermarket share multiple two",
      },
      {
        id: "refund",
        question: "What happens with a refund?",
        answer: "It gives the money back to its category and to what's left this month. It doesn't count as income.",
        words: "refunded return returned money back reimbursement",
      },
      {
        id: "leave-out",
        question: "Can I leave an expense out of my budget?",
        answer: "Yes. Open it and turn off Count in my budget. It stays in Spending, and no longer counts in your totals.",
        words: "exclude ignore hide work reimbursed skip not count",
      },
      {
        id: "own-transfer",
        question: "Do transfers between my own accounts count as spending?",
        answer: "No. Money that moves between your own accounts isn't spent, so it isn't counted. The same goes for cash from a machine, until you spend it.",
        words: "transfer withdrawal atm cash machine move savings",
      },
      {
        id: "find",
        question: "How do I find an old expense?",
        answer: "In Spending, search by shop, note, category or amount. Choose another month or year, or All months, to look further back.",
        words: "search filter history past last month year look",
        link: { to: "/spending", label: "Open Spending" },
      },
    ],
  },
  {
    name: "Your month",
    questions: [
      {
        id: "left",
        question: "How is what's left calculated?",
        answer: "Your income this month, minus fixed costs, installments, goals and what you've spent so far. Tap How we got this on Home to see each line.",
        words: "left remaining work out number total balance available meaning",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "not-balance",
        question: "Why is it different from my bank balance?",
        answer: "Your balance includes money that is still needed this month, such as rent or an installment. Afterall takes that away first, so you see what is really free to spend.",
        words: "balance differs not match wrong amount bank less",
      },
      {
        id: "over",
        question: "What can I do when I'm over budget?",
        answer: "See what changed on Home, then choose what suits you: move money between limits, change what you set aside for a goal, or plan a purchase for a later month. Many months go over, and the next one starts fresh.",
        words: "overspent overspending negative too much minus exceeded gone help",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "irregular",
        question: "My income changes every month. Does it still work?",
        answer: "Yes. Put in an amount you can count on. When more arrives, Afterall uses what really came in. When income is late, you can leave it out for that month.",
        words: "irregular freelance variable salary self employed paid different unstable",
        link: { to: "/settings/income", label: "Open Income" },
      },
      {
        id: "change-income",
        question: "How do I change my income or fixed costs?",
        answer: "Open Income or Fixed costs in Settings, and tap the one that changed. You choose if it starts this month or next month. Past months stay as they were.",
        words: "salary rent raise bill subscription edit update amount monthly",
        link: { to: "/settings", label: "Open Settings" },
      },
      {
        id: "new-month",
        question: "What happens when a new month starts?",
        answer: "The count starts again with your new income and plans. Limits go back to their full amount. What was left from the month before isn't added.",
        words: "reset rollover carry over next begin unused",
      },
    ],
  },
  {
    name: "Goals and limits",
    questions: [
      {
        id: "goal",
        question: "How do I save for something?",
        answer: "In Budget, tap Add a goal. Give it a name and an amount, and choose when to start. Add a date and Afterall works out how much to set aside each month.",
        words: "saving savings goal target vacation trip create new",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "goal-change",
        question: "How do I change or delete a goal?",
        answer: "In Budget, tap the goal. You can change its name, amount, date or monthly amount there, or delete it. The money saved in a deleted goal goes back to what's left this month. Past months stay as they were.",
        words: "edit remove rename stop pause increase lower goals",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "goal-optional",
        question: "Do I need to have a goal?",
        answer: "No. Goals are optional. Without one, nothing is set aside and the rest works the same.",
        words: "optional required without must goals",
      },
      {
        id: "goal-money",
        question: "Does Afterall move money to my goal?",
        answer: "No. It only counts the amount as set aside, so you don't spend it by mistake. If you want it in a savings account, move it yourself in your bank's app.",
        words: "transfer automatic savings account set aside where",
      },
      {
        id: "goal-behind",
        question: "What if I'm behind on a goal?",
        answer: "Open the goal. You can set aside a little more each month, or move the date. Both are fine.",
        words: "late behind schedule not enough date change reach",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "goal-reached",
        question: "What happens when I reach a goal?",
        answer: "Afterall tells you. Then open the goal to keep the money there, say you spent it, or move it to another goal.",
        words: "reached done finished complete spent",
      },
      {
        id: "limit",
        question: "How do I set a limit on a category?",
        answer: "In Budget, tap Add a limit, then choose a category and an amount. You see what you usually spend there as a guide.",
        words: "cap maximum budget category envelope restrict",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "limit-change",
        question: "How do I change or delete a limit?",
        answer: "In Budget, tap the limit. You can raise it, lower it or delete it there. To change it for this month only, choose Move from another category.",
        words: "edit remove lower raise increase reduce decrease limits higher smaller",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "limit-over",
        question: "What happens when I go over a limit?",
        answer: "Nothing is blocked, and you can still pay. Afterall tells you, and you can move money from another category for this month.",
        words: "exceed over limit block card category",
      },
    ],
  },
  {
    name: "Having more left",
    questions: [
      {
        id: "more-left",
        question: "How can I have more money left each month?",
        answer: "Start with what you spend most on. 20% less on eating out, shopping or fun and 10% less on groceries is often easier than giving something up. Then look at subscriptions you don't use. Set the difference aside at the start of the month, as a goal.",
        words: "optimize optimise improve budget free up extra more money left over invest investment investments cut costs reduce expenses spend less trim tips where save",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "spend-most",
        question: "Where does most of my money go?",
        answer: "In Spending, choose a category and a month to see its total. In Budget, each limit shows what is left in it.",
        words: "biggest largest highest top category spend most expensive going",
        link: { to: "/spending", label: "Open Spending" },
      },
      {
        id: "last-month",
        question: "How much did I spend last month?",
        answer: "In Spending, choose the month. The total is above the list.",
        words: "previous past month compare compared total february",
        link: { to: "/spending", label: "Open Spending" },
      },
      {
        id: "lower-costs",
        question: "How can I lower my fixed costs?",
        answer: "Stop the subscriptions you don't use. Once a year, compare prices for your phone, internet, electricity and insurance, and ask your provider for a better one.",
        words: "bills subscriptions reduce cheaper phone internet electricity insurance cancel cut utilities decrease",
        link: { to: "/settings/fixed-costs", label: "Open Fixed costs" },
      },
      {
        id: "how-much-save",
        question: "How much should I save each month?",
        answer: "A common guide is 20% of your income. Less is fine too: start with an amount you won't miss, and raise it when you can.",
        words: "percentage percent amount saving enough right put aside income",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "rule",
        question: "What is the 50/30/20 rule?",
        answer: "It's a simple guide: about 50% of your income for what you need, 30% for what you enjoy, and 20% for saving or paying off debt. It doesn't suit everyone, for example where rent is high. Use it as a start, not as a rule.",
        words: "50 30 20 needs wants percentage method guide",
      },
      {
        id: "emergencies",
        question: "How much should I keep for emergencies?",
        answer: "A common guide is 3 to 6 months of what you need to live. Start with one month, and add to it little by little. You can make it a goal.",
        words: "emergency fund reserve unexpected cushion buffer safety net surprise unplanned",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "rent",
        question: "How much of my income should go to rent?",
        answer: "A common guide is about 30%. In many cities it's more. Then the other costs need a little more care.",
        words: "housing share percentage too high flat apartment mortgage",
      },
      {
        id: "month-end",
        question: "What can I do with money left at the end of the month?",
        answer: "Add it to a goal, keep it for emergencies, or pay off an installment early. It isn't added to the next month by itself.",
        words: "extra leftover remaining spare unused bonus surplus",
        link: { to: "/budget", label: "Open Budget" },
      },
    ],
  },
  {
    name: "Good habits",
    questions: [
      {
        id: "start",
        question: "How do I start a budget?",
        answer: "Add your income, then your fixed costs. What is left is for everything else. Look at it for a month before you set limits, so they fit your real life.",
        words: "begin beginner first time create make new steps plan",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "stick",
        question: "How do I stick to my budget?",
        answer: "Look at what's left before you buy, and check your expenses once a week. Keep some money for fun, and change a limit that never fits. One month over isn't a failure.",
        words: "keep follow respect discipline motivation habit fail failing maintain",
      },
      {
        id: "impulse",
        question: "How do I stop buying on impulse?",
        answer: "Wait a day before you buy something you didn't plan. Put the price in Try a purchase and see what your next months would look like. If you still want it tomorrow, it's a choice and not an impulse.",
        words: "impulsive shopping temptation online unnecessary resist control",
        link: { to: "/coming-up/try", label: "Try a purchase" },
      },
      {
        id: "yearly",
        question: "How do I plan for yearly costs?",
        answer: "Add up what comes once a year, such as gifts, insurance or a vacation, and divide it by 12. Add a goal with that monthly amount, and the money is there when you need it.",
        words: "annual once year irregular gifts christmas holidays car repair big expenses",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "tax-money",
        question: "How do I put money aside for taxes?",
        answer: "Add a goal called Taxes, and set aside a part of each payment you receive. The right percentage depends on where you live, so ask your tax office or an accountant.",
        words: "tax freelance self employed set aside",
        link: { to: "/budget", label: "Open Budget" },
      },
      {
        id: "debt",
        question: "Should I save or pay off debt first?",
        answer: "Many people keep a small reserve first, then pay off what costs the most interest. For your own situation, a free debt advice service can help.",
        words: "debts loan credit interest repay owe",
      },
      {
        id: "income-drops",
        question: "What can I do when my income drops?",
        answer: "Change your income in Settings, so what's left is right again. Pay housing, energy and food first. Then lower the limits you can choose, and pause a goal for a while.",
        words: "lost job less salary unemployed laid off lower reduced",
        link: { to: "/settings/income", label: "Open Income" },
      },
      {
        id: "cant-pay",
        question: "What can I do when I can't pay a bill?",
        answer: "Contact the company before the day it's due. Many let you pay later or in parts. Pay housing, energy and food first. A free debt advice service can help you make a plan.",
        words: "cannot afford bills struggling behind late payment unable trouble",
      },
    ],
  },
  {
    name: "Installments",
    questions: [
      {
        id: "installments",
        question: "How do I add a purchase paid in installments?",
        answer: "Open the expense and choose Mark as installment, then the number of payments. Only this month's payment counts now. The others appear in Coming up.",
        words: "instalments pay later monthly payments parts buy credit",
        link: { to: "/coming-up", label: "Open Coming up" },
      },
      {
        id: "try",
        question: "Can I see what a purchase would do before I buy it?",
        answer: "Yes. Try a purchase shows what each month would have left. Nothing is saved unless you add it to your plan.",
        words: "simulate afford test before plan what if buying",
        link: { to: "/coming-up/try", label: "Try a purchase" },
      },
      {
        id: "pay-off",
        question: "Can I pay off installments early?",
        answer: "If the shop or lender lets you, pay them first. Then open the installment in Coming up and choose Pay off early, so your next months are free again.",
        words: "early payoff finish rest remaining loan",
        link: { to: "/coming-up", label: "Open Coming up" },
      },
      {
        id: "credit-card",
        question: "How do credit cards work here?",
        answer: "Count what you buy on the day you buy it, not when the card is paid. Paying the card bill isn't new spending, so open that payment and turn off Count in my budget.",
        words: "credit card bill debt statement payment twice",
      },
    ],
  },
  {
    name: "Safety and the app",
    questions: [
      {
        id: "safe",
        question: "Is my money safe with Afterall?",
        answer: "Afterall can only read. It can never move your money, and it never asks for a password, a card number or a bank login.",
        words: "secure security trust steal hack password dangerous access",
      },
      {
        id: "sign-up",
        question: "Do I need to create an account?",
        answer: "No. There's no sign-up and no password. The demo opens straight away, and what you change is saved only in this browser.",
        words: "sign up signup register registration create account log in login sign in signin user username",
      },
      {
        id: "log-out",
        question: "How do I log out?",
        answer: "Open My account and choose Log out. Your changes stay in this browser, and one tap brings you back.",
        words: "log out logout sign out signout leave exit close session",
        link: { to: "/account", label: "Open My account" },
      },
      {
        id: "data",
        question: "Where is my data kept?",
        answer: "In this browser only. Nothing is sent anywhere, and nobody else can see it. If you clear the browser's data, it's gone.",
        words: "privacy private sell share stored personal information cloud",
      },
      {
        id: "share",
        question: "Can I share my budget with someone?",
        answer: "Not in this demo. Each browser has its own budget.",
        words: "partner couple family wife husband together roommate shared joint",
      },
      {
        id: "devices",
        question: "Can I use it on another phone or computer?",
        answer: "It opens there, but it starts again with the demo data. What you change is saved only in the browser you use.",
        words: "device devices sync tablet laptop mobile second",
      },
      {
        id: "export",
        question: "Can I export my expenses?",
        answer: "Not in this demo. In Spending you can search and filter them, by month, category and account.",
        words: "download excel csv spreadsheet pdf file print backup",
        link: { to: "/spending", label: "Open Spending" },
      },
      {
        id: "hide",
        question: "Can I hide my amounts?",
        answer: "Yes. Tap the eye at the top of Home, or use Hide amounts in Settings. Every amount shows as dots until you turn it off.",
        words: "private public people see screen eye dots bus",
        link: { to: "/settings", label: "Open Settings" },
      },
      {
        id: "notifications",
        question: "How do I turn messages on or off?",
        answer: "Open Notifications in Settings. There are four switches. The messages appear inside the app only.",
        words: "notification notifications alerts reminders push email stop disable",
        link: { to: "/settings/notifications", label: "Open Notifications" },
      },
      {
        id: "undo",
        question: "I made a mistake. Can I undo it?",
        answer: "Yes. After most changes, a message with Undo appears at the bottom. You can also open what you changed and edit it again.",
        words: "mistake wrong accident revert back restore error",
      },
      {
        id: "reset",
        question: "How do I start again?",
        answer: "Reset the demo in Settings puts everything back as it was at the start. It asks you first. When a new month begins, the demo starts again by itself.",
        words: "reset restart clear delete everything begin demo",
        link: { to: "/settings", label: "Open Settings" },
      },
      {
        id: "real",
        question: "Is Afterall a real app?",
        answer: "It's a demo with invented data. The people, banks, shops and amounts aren't real.",
        words: "demo fake invented prototype free cost price real",
      },
      {
        id: "assistant",
        question: "Is the assistant a real AI?",
        answer: "It's simulated. It looks for your words in this list of questions, and in your own numbers for a few of them. It doesn't send anything out of this browser.",
        words: "ai agent bot chatbot robot human person chat artificial intelligence",
        link: { to: "/help/assistant", label: "Open AI Agent help" },
      },
    ],
  },
]

/** Ways to spend less in each category, for the assistant. */
export const savingTips: Record<string, string[]> = {
  groceries: ["Write a list before you go, and plan 3 or 4 meals around what you already have.", "Compare the price per kilo or liter. Store brands are often cheaper."],
  "eating-out": ["Choose how many times a month, instead of deciding each time.", "Take lunch from home on one or two more days a week."],
  rides: ["Use your transit pass for trips you can plan, and keep rides for late evenings.", "Share a ride, or walk the short ones."],
  shopping: ["Wait a day before you buy something you didn't plan.", "Keep a list of what you need, and buy from it once a month."],
  fun: ["Choose the plans you enjoy most, and look for one free one each week.", "Check the subscriptions you haven't used this month."],
  home: ["Spread larger purchases over the year, one at a time.", "Look for second-hand or borrow what you need only once."],
  health: ["Check what your health insurance pays back.", "Ask your pharmacy if there is a cheaper version of the same medicine."],
  other: ["Look at the last 3 months, and choose one kind of purchase to do less often.", "Set a limit, so you see how much is left before you buy."],
}

export const questions: Question[] = questionGroups.flatMap((group) => group.questions)
