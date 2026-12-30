// The Claude call, with a stand-in for the API. The real one is never called.
const test = require("node:test");
const assert = require("node:assert/strict");
const { setTimeout: sleep } = require("node:timers/promises");

Object.assign(process.env, {
	DB_CONNECTION: "mongodb://127.0.0.1/unused",
	PORT: "5000",
	NODE_ENV: "test",
	JWT_SECRET: "unused",
	EXCHANGE_RATE_API_KEY: "unused",
	CLIENT_URL: "http://localhost:3000",
	ANTHROPIC_API_KEY: "test-key",
	AI_MODEL: "",
	AI_PROVIDER: "",
	// Left on the machine for another tool, so none of these may count
	ANTHROPIC_AUTH_TOKEN: "other-token",
	ANTHROPIC_BASE_URL: "https://other.example",
	ANTHROPIC_LOG: "debug",
});

// Keeps the requests, and answers them with `respond`
let requests = [];
let respond;
globalThis.fetch = async (url, { headers, body, signal }) => {
	requests.push({ url: String(url), headers: new Headers(headers), body: JSON.parse(body) });
	return respond(signal);
};

// Keeps all that the backend and the SDK log
let logged = [];
const keep = (...parts) => logged.push(parts.join(" "));
for (const level of ["debug", "log", "info", "warn", "error"]) {
	console[level] = keep;
}
const loadService = () => {
	Object.assign(require("../config/logger"), { info: keep, warn: keep, error: keep });
	return require("../services/ai.service");
};
const { extractExpenses } = loadService();

const ANSWER = {
	expenses: [
		{
			title: "Taxi",
			amount: 180,
			currency: null,
			category: 2,
			date: null,
			source: "a taxi for 180",
			unsure: [],
		},
	],
	skipped: [{ source: "Salary +30,000", reason: "income" }],
};

const reply = (changes) => () =>
	Response.json({
		id: "msg_1",
		type: "message",
		role: "assistant",
		model: "claude-opus-5-6",
		content: [
			{ type: "thinking", thinking: "", signature: "signature" },
			{ type: "text", text: JSON.stringify(ANSWER) },
		],
		stop_reason: "end_turn",
		usage: { input_tokens: 1200, output_tokens: 340 },
		...changes,
	});

const fail = (status) => () =>
	Response.json(
		{ type: "error", error: { type: "api_error", message: "a taxi for 180" } },
		{ status, headers: { "retry-after-ms": "1" } }
	);

const story = {
	text: "Coffee, then a taxi for 180",
	localDate: "2026-12-28",
	lastCurrency: "UAH",
	categories: [{ name: "Food" }, { name: "Taxi" }],
};

const isBadGateway = (error) => {
	assert.equal(error.statusCode, 502);
	assert.equal(error.isOperational, true);
	// Neither the answer nor the API's own message, because both can quote the story
	assert.doesNotMatch(error.message, /taxi|180/i);
	return true;
};

test.beforeEach(() => {
	requests = [];
	logged = [];
	respond = reply();
});

test("sends a story with the day and the numbered categories", async () => {
	assert.deepEqual(await extractExpenses(story), ANSWER);

	assert.equal(requests.length, 1);
	const { model, output_config, fallbacks, messages, system } = requests[0].body;
	assert.equal(model, "claude-opus-5-6");
	assert.equal(output_config.effort, "medium");
	assert.equal(output_config.format.type, "json_schema");
	assert.equal(fallbacks, "default");
	assert.match(requests[0].headers.get("anthropic-beta"), /server-side-fallback/);
	assert.match(system, /VND, LAK, USD, EUR, GBP, UAH, PLN, TRY, THB/);
	assert.deepEqual(messages, [
		{
			role: "user",
			content: `Today is Monday, 2026-12-28.
Currency used last: UAH.
Categories:
1. Food
2. Taxi

<story>
Coffee, then a taxi for 180
</story>`,
		},
	]);
});

test("sends photos as numbered images, before the text", async () => {
	const { text, ...request } = story;
	await extractExpenses({
		...request,
		categories: [],
		photos: [
			{ mimetype: "image/jpeg", buffer: Buffer.from("first") },
			{ mimetype: "image/webp", buffer: Buffer.from("second") },
		],
	});

	const image = (media_type, content) => ({
		type: "image",
		source: { type: "base64", media_type, data: Buffer.from(content).toString("base64") },
	});
	assert.deepEqual(requests[0].body.messages[0].content, [
		{ type: "text", text: "Photo 1:" },
		image("image/jpeg", "first"),
		{ type: "text", text: "Photo 2:" },
		image("image/webp", "second"),
		{
			type: "text",
			text: "Today is Monday, 2026-12-28.\nCurrency used last: UAH.\nCategories:\nnone yet",
		},
	]);
});

test("uses only its own key and address", async () => {
	await extractExpenses(story);
	const { url, headers } = requests[0];
	assert.match(url, /^https:\/\/api\.anthropic\.com\//);
	assert.doesNotMatch(JSON.stringify([...headers]), /other/);
	assert.match(JSON.stringify([...headers]), /test-key/);
});

test("logs only the model, the token counts and the seconds", async () => {
	await extractExpenses(story);
	assert.equal(logged.length, 1);
	assert.match(
		logged[0],
		/^AI call: \{"model":"claude-opus-5-6","inputTokens":1200,"outputTokens":340,"seconds":[\d.]+\}$/
	);
});

test("an answer that is refused, cut off or in the wrong format is a 502", async () => {
	const text = (value) => [{ type: "text", text: value }];
	const wrongFormat = { ...ANSWER, expenses: [{ ...ANSWER.expenses[0], currency: "JPY" }] };
	for (const changes of [
		{ stop_reason: "refusal" },
		{ stop_reason: "refusal", content: [] },
		{ stop_reason: "max_tokens" },
		{ stop_reason: "schema_enforcement_failed" },
		{ content: text('{"expenses":[{"title":"Taxi","amount":180') },
		{ content: text("Taxi 180") }, // The JSON error quotes this one
		{ content: text(JSON.stringify(wrongFormat)) },
		{ content: text("{}") },
		{ content: [] },
	]) {
		respond = reply(changes);
		await assert.rejects(extractExpenses(story), isBadGateway, JSON.stringify(changes));
	}
	assert.doesNotMatch(logged.join("\n"), /taxi/i);
});

test("tries a second time when the API fails, then gives a 502", async () => {
	const answers = [fail(529), reply()];
	respond = () => answers.shift()();
	assert.deepEqual(await extractExpenses(story), ANSWER);
	assert.equal(requests.length, 2);

	requests = [];
	respond = fail(500);
	await assert.rejects(extractExpenses(story), isBadGateway);
	assert.equal(requests.length, 2);

	// Another try wouldn't help here
	requests = [];
	respond = fail(401);
	await assert.rejects(extractExpenses(story), isBadGateway);
	assert.equal(requests.length, 1);
});

test("both tries together have 55 seconds, then it is a 502", async (t) => {
	const timeout = AbortSignal.timeout.bind(AbortSignal);
	const limits = [];
	t.mock.method(AbortSignal, "timeout", (ms) => {
		limits.push(ms);
		return timeout(200); // Instead of 55 seconds
	});
	// The second try would get an answer, but too late
	const answers = [fail(529), (signal) => sleep(1000, reply()(), { signal })];
	respond = (signal) => answers.shift()(signal);

	await assert.rejects(extractExpenses(story), (error) => {
		assert.match(error.message, /too long/);
		return isBadGateway(error);
	});
	assert.deepEqual(limits, [55_000]);
	assert.equal(requests.length, 2);
});

test("without a key it is a 503, and no other sign-in is used", async () => {
	process.env.ANTHROPIC_API_KEY = "";
	for (const file of Object.keys(require.cache)) {
		if (!file.includes("node_modules")) delete require.cache[file];
	}
	const service = loadService();

	assert.throws(service.checkAvailable, { statusCode: 503 });
	await assert.rejects(service.extractExpenses(story), { statusCode: 503 });
	assert.equal(requests.length, 0);
});
