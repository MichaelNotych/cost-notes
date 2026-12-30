const test = require("node:test");
const assert = require("node:assert/strict");
const { toDrafts } = require("../services/draft.service");

const request = {
	localDate: "2026-12-28",
	lastCurrency: "UAH",
	categories: [
		{ id: "food-id", name: "Food" },
		{ id: "taxi-id", name: "Taxi" },
	],
};

// The draft for one expense in the AI's answer: a clear taxi for 180, except for `changes`
const draftOf = (changes, categories = request.categories) => {
	const expense = {
		title: "Taxi",
		amount: 180,
		currency: "USD",
		category: 2,
		date: "2026-12-27",
		source: "then a taxi for 180",
		unsure: [],
		...changes,
	};
	const { drafts } = toDrafts({ expenses: [expense], skipped: [] }, { ...request, categories });
	return drafts[0];
};

test("a clear expense becomes a draft with nothing to check", () => {
	assert.deepEqual(draftOf({}), {
		title: "Taxi",
		amount: 180,
		currency: "USD",
		category: "taxi-id",
		date: "2026-12-27",
		source: "then a taxi for 180",
		check: [],
		duplicateOf: null,
	});
});

test("an amount has up to 2 decimals", () => {
	for (const [given, amount] of [
		[450.5, 450.5],
		[35000, 35000],
		[0.01, 0.01],
		[4.35, 4.35],
		[33.333, 33.33],
		[99.999, 100],
	]) {
		const draft = draftOf({ amount: given });
		assert.equal(draft.amount, amount);
		assert.deepEqual(draft.check, []);
	}
});

test("an amount that is missing or not above 0 is null and has to be checked", () => {
	for (const amount of [null, 0, -180, 0.004]) {
		const draft = draftOf({ amount });
		assert.equal(draft.amount, null);
		assert.deepEqual(draft.check, ["amount"]);
	}
});

test("a missing currency is the one used last, with nothing to check", () => {
	const draft = draftOf({ currency: null });
	assert.equal(draft.currency, "UAH");
	assert.deepEqual(draft.check, []);
});

test("the category number points into the user's list, from 1", () => {
	assert.equal(draftOf({ category: 1 }).category, "food-id");
	assert.equal(draftOf({ category: 2 }).category, "taxi-id");
});

test("a missing or unknown category is null and has to be checked", () => {
	for (const category of [null, 0, 3, -1, 1.5]) {
		const draft = draftOf({ category });
		assert.equal(draft.category, null);
		assert.deepEqual(draft.check, ["category"]);
	}
	assert.equal(draftOf({ category: 1 }, []).category, null);
});

test("a date up to today stays", () => {
	for (const date of ["2026-12-28", "2025-01-31", "2024-02-29"]) {
		const draft = draftOf({ date });
		assert.equal(draft.date, date);
		assert.deepEqual(draft.check, []);
	}
});

test("a missing date is today, with nothing to check", () => {
	const draft = draftOf({ date: null });
	assert.equal(draft.date, "2026-12-28");
	assert.deepEqual(draft.check, []);
});

test("a future or impossible date becomes today and has to be checked", () => {
	for (const date of ["2026-12-29", "2027-01-01", "2026-02-30", "28.12.2026"]) {
		const draft = draftOf({ date });
		assert.equal(draft.date, "2026-12-28");
		assert.deepEqual(draft.check, ["date"]);
	}
});

test("lists every field to check once, in a fixed order", () => {
	assert.deepEqual(draftOf({ unsure: ["date", "currency", "amount"] }).check, [
		"amount",
		"currency",
		"date",
	]);
	assert.deepEqual(
		draftOf({ amount: null, category: null, unsure: ["category", "amount"] }).check,
		["amount", "category"]
	);
});

test("a title is never empty, because saving needs one", () => {
	for (const title of [null, "", "  "]) {
		assert.equal(draftOf({ title }).title, "then a taxi for 180");
	}
	assert.equal(draftOf({ title: null, source: "" }).title, "Expense");
	assert.equal(draftOf({ title: " Taxi " }).title, "Taxi");
});

test("keeps the order and passes on the skipped lines", () => {
	const expense = { title: "A", amount: 1, currency: null, category: 1, date: null, unsure: [] };
	const skipped = [{ source: "Salary +30,000", reason: "income" }];
	const result = toDrafts(
		{
			expenses: [
				{ ...expense, source: "first" },
				{ ...expense, source: "second" },
			],
			skipped,
		},
		request
	);
	assert.deepEqual(
		result.drafts.map(({ source }) => source),
		["first", "second"]
	);
	assert.deepEqual(result.skipped, skipped);
});

test("an answer without expenses gives empty lists", () => {
	assert.deepEqual(toDrafts({ expenses: [], skipped: [] }, request), { drafts: [], skipped: [] });
});
