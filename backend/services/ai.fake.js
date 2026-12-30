// Stands in for Claude in tests (AI_PROVIDER=fake). Other tests rely on exactly these answers.

const _expense = (fields) => ({
    title: null,
    amount: null,
    currency: null,
    category: null,
    date: null,
    unsure: [],
    ...fields,
});

const _dayBefore = (day) => {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 1);
    return date.toISOString().slice(0, 10);
};

/**
 * One expense per part of the story: "yesterday taxi 180" is "yesterday taxi" for 180.
 * @private
 */
const _readText = ({ text, localDate, categories }) => {
    const answer = { expenses: [], skipped: [] };
    const parts = text.split(/[,\n]/).map((part) => part.trim());
    for (const part of parts.filter(Boolean)) {
        // The words before the last number, and that number
        const [, title, amount] = part.match(/^(.*?)(\d+(?:\.\d+)?)\D*$/) ?? [];
        if (!amount) {
            answer.skipped.push({ source: part, reason: "other" });
            continue;
        }
        const words = part.toLowerCase();
        // 0 when no name appears, and the AI's numbers start at 1
        const category =
            categories.findIndex(({ name }) => words.includes(name.toLowerCase())) + 1;
        answer.expenses.push(
            _expense({
                title: title.trim(),
                amount: Number(amount),
                category: category || null,
                date: /\byesterday\b/.test(words) ? _dayBefore(localDate) : null,
                source: part,
            })
        );
    }
    return answer;
};

/**
 * The same answer for any photos.
 * @private
 */
const _readPhotos = () => ({
    expenses: [
        _expense({ title: "Groceries", amount: 450.5, category: 1, source: "Groceries 450.50" }),
        _expense({
            title: "Taxi",
            amount: 180,
            category: 1,
            source: "Taxi 180",
            unsure: ["amount"],
        }),
        _expense({ title: "Pharmacy", amount: 75, source: "Pharmacy 75" }),
    ],
    skipped: [{ source: "Salary", reason: "income" }],
});

const extractExpenses = (request) => (request.text ? _readText(request) : _readPhotos());

module.exports = {
    extractExpenses,
};
