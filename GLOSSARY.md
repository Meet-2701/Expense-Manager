# Expense Manager

One person's record of money going out and coming in, organised into **Months**.

## Language

**Entry**:
A single movement of money: an amount, a **Direction**, a **Category**, a date, and an optional note.
_Avoid_: Transaction, record, item

**Direction**:
Whether an **Entry** is money leaving (`give`, "you give") or money arriving (`get`, "you get").
_Avoid_: Debit, credit, type, in/out as the stored vocabulary

**Month**:
The calendar month an **Entry** falls in, derived from its date. The unit the app is browsed by. A **Month** is never created, named, or deleted by hand.
_Avoid_: Book, ledger, account, period

**Month net**:
Money in minus money out for one **Month**. Positive means the month was saved; negative means more went out than came in.
_Avoid_: Balance, total, closing balance

**Category**:
What an **Entry** was for (Food, Transport, Bills, …). Required when money goes out, optional when it comes in.
_Avoid_: Tag, type, label

**Passcode**:
The single secret that unlocks the app.
_Avoid_: Password, login, PIN
