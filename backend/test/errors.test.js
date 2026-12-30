const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const settings = {
	DB_CONNECTION: "mongodb://127.0.0.1/unused",
	PORT: "5000",
	NODE_ENV: "production",
	JWT_SECRET: "test-jwt-secret",
	EXCHANGE_RATE_API_KEY: "unused",
	CLIENT_URL: "http://localhost:3000",
};
// Set before the backend loads its config; dotenv never overrides existing variables
Object.assign(process.env, settings);

const Joi = require("joi");
const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const validate = require("../middlewares/validate");
const { errorConverter, errorHandler } = require("../middlewares/error");

const convert = (error) => {
	let converted;
	errorConverter(error, {}, {}, (result) => {
		converted = result;
	});
	return converted;
};

// What the client gets when a request fails with `error`
const respondTo = (error) => {
	const response = {};
	const res = {
		locals: {},
		status(code) {
			response.status = code;
			return res;
		},
		send(body) {
			response.body = body;
			return res;
		},
	};
	errorHandler(convert(error), {}, res);
	return response;
};

test("a 429 stays a 429 in production and keeps its message", () => {
	assert.deepEqual(respondTo(new ApiError(429, "Daily limit reached")), {
		status: 429,
		body: { error: true, code: 429, message: "Daily limit reached" },
	});
});

test("an unexpected error is a 500 in production and hides its message", () => {
	const { status, body } = respondTo(new Error("cannot reach db.internal"));
	assert.equal(status, 500);
	assert.equal(body.code, 500);
	assert.doesNotMatch(body.message, /db\.internal/);
});

test("an error with its own status keeps it, others become a 400 or a 500", () => {
	const tooLarge = Object.assign(new Error("too large"), { statusCode: 413 });
	assert.equal(convert(tooLarge).statusCode, 413);
	assert.equal(convert(new mongoose.Error("invalid")).statusCode, 400);
	assert.equal(convert(new Error("broken")).statusCode, 500);
});

test("a bad request doesn't reach the controller", () => {
	const calls = [];
	const schema = { body: Joi.object().keys({ title: Joi.string().required() }) };
	validate(schema)({ body: {} }, {}, (...args) => calls.push(args));
	assert.equal(calls.length, 1);
	assert.equal(calls[0][0].statusCode, 400);
});

test("a wrong setting is logged by name, without the values of the settings", () => {
	const config = path.resolve(__dirname, "../config/config");
	const output = execFileSync(process.execPath, ["-e", `require(${JSON.stringify(config)})`], {
		cwd: __dirname, // no .env here, so only the settings below count
		env: { ...settings, PORT: "not-a-number" },
		encoding: "utf8",
	});
	assert.match(output, /PORT/);
	assert.doesNotMatch(output, /test-jwt-secret/);
});
