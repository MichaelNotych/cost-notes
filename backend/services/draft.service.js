const isCalendarDate = require("../utils/isCalendarDate");

// The fields a draft can ask the user to check, in the order they are listed
const CHECK_FIELDS = ["amount", "currency", "category", "date"];

/**
 * Round an amount to 2 decimals. Null when nothing above 0 is left.
 * @private
 */
const _toAmount = (amount) => {
    const rounded = Math.round(amount * 100) / 100;
    return rounded > 0 ? rounded : null;
};

/**
 * @private
 */
const _toDraft = (expense, { localDate, lastCurrency, categories }) => {
    const amount = _toAmount(expense.amount);
    const category = categories[expense.category - 1]?.id ?? null;
    const isPossibleDate = isCalendarDate(expense.date) && expense.date <= localDate;

    const unsure = new Set(expense.unsure);
    if (amount === null) unsure.add("amount");
    if (category === null) unsure.add("category");
    // The AI did read a date, so today may be wrong
    if (expense.date && !isPossibleDate) unsure.add("date");

    return {
        // Never empty, because saving needs a title
        title: expense.title?.trim() || expense.source.trim() || "Expense",
        amount,
        currency: expense.currency ?? lastCurrency,
        category,
        date: isPossibleDate ? expense.date : localDate,
        source: expense.source,
        check: CHECK_FIELDS.filter((field) => unsure.has(field)),
        duplicateOf: null,
    };
};

/**
 * Turn the AI's answer (see answerFormat in ai.service.js) into drafts for the user to check.
 * @param {{ expenses: Object[], skipped: Object[] }} answer
 * @param {{ localDate: string, lastCurrency: string, categories: Category[] }} request
 *   `categories` in the order the AI got them
 * @returns {{ drafts: Object[], skipped: Object[] }}
 */
const toDrafts = ({ expenses, skipped }, request) => ({
    drafts: expenses.map((expense) => _toDraft(expense, request)),
    skipped,
});

module.exports = {
    CHECK_FIELDS,
    toDrafts,
};
