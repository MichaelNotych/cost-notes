const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const required = {
	DB_CONNECTION: "mongodb://127.0.0.1/unused",
	PORT: "5000",
	NODE_ENV: "test",
	JWT_SECRET: "test-jwt-secret",
	EXCHANGE_RATE_API_KEY: "unused",
	CLIENT_URL: "http://localhost:3000",
};

// The config with these settings, and what it logs while loading
const load = (settings) => {
	const config = JSON.stringify(path.resolve(__dirname, "../config/config"));
	const output = execFileSync(
		process.execPath,
		["-e", `const config = require(${config}); console.log(JSON.stringify(config))`],
		{
			cwd: __dirname, // no .env here, so only the settings below count
			env: { ...required, ...settings },
			encoding: "utf8",
		}
	);
	const lines = output.trim().split("\n");
	return { config: JSON.parse(lines.pop()), log: lines.join("\n") };
};

const pickAi = ({ anthropicApiKey, aiModel, aiDailyLimit, aiProvider }) => ({
	anthropicApiKey,
	aiModel,
	aiDailyLimit,
	aiProvider,
});

const defaults = {
	anthropicApiKey: undefined,
	aiModel: "claude-opus-5-6",
	aiDailyLimit: 30,
	aiProvider: "claude",
};

test("the AI settings are optional, and an empty one counts as missing", () => {
	const empty = { ANTHROPIC_API_KEY: "", AI_MODEL: "", AI_DAILY_LIMIT: "", AI_PROVIDER: "" };
	for (const settings of [{}, empty]) {
		const { config, log } = load(settings);
		assert.deepEqual(pickAi(config), defaults);
		assert.equal(log, "");
	}
});

test("the AI settings can be changed", () => {
	const { config, log } = load({
		ANTHROPIC_API_KEY: "test-key",
		AI_MODEL: "claude-haiku-5-5",
		AI_DAILY_LIMIT: "10",
		AI_PROVIDER: "fake",
	});
	assert.deepEqual(pickAi(config), {
		anthropicApiKey: "test-key",
		aiModel: "claude-haiku-5-5",
		aiDailyLimit: 10,
		aiProvider: "fake",
	});
	assert.equal(log, "");
});

test("the fake AI is never used in production", () => {
	const { config, log } = load({ NODE_ENV: "production", AI_PROVIDER: "fake" });
	assert.equal(config.aiProvider, "claude");
	assert.match(log, /AI_PROVIDER/);
});

test("a wrong AI setting is logged and its default is used, also after another wrong one", () => {
	const { config, log } = load({
		PORT: "not-a-number",
		AI_DAILY_LIMIT: "a lot",
		AI_PROVIDER: "other",
	});
	assert.deepEqual(pickAi(config), defaults);
	for (const name of ["PORT", "AI_DAILY_LIMIT", "AI_PROVIDER"]) {
		assert.match(log, new RegExp(name));
	}
});
