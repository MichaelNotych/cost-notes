const Anthropic = require("@anthropic-ai/sdk");
const { betaZodOutputFormat } = require("@anthropic-ai/sdk/helpers/beta/zod");
const { status } = require("http-status");
const { z } = require("zod");
const { aiModel, aiProvider, anthropicApiKey } = require("../config/config");
const { CURRENCIES } = require("../config/currencies");
const logger = require("../config/logger");
const { EXPENSE_INSTRUCTIONS, describeRequest } = require("../config/prompts");
const ApiError = require("../utils/ApiError");
const aiFake = require("./ai.fake");
const { CHECK_FIELDS } = require("./draft.service");

// For both tries together: the web app gives up after 60 seconds
const TIME_LIMIT = 55 * 1000;

// Includes the AI's thinking, so it is well above what a long answer needs
const MAX_TOKENS = 16000;

// The only form an answer can have. Null means that the AI doesn't know
const answerFormat = betaZodOutputFormat(
    z.object({
        expenses: z.array(
            z.object({
                title: z.string().nullable(),
                amount: z.number().nullable(),
                currency: z.enum(CURRENCIES).nullable(),
                category: z.number().nullable(), // Its place in the list, from 1
                date: z.string().meta({ format: "date" }).nullable(),
                source: z.string(),
                unsure: z.array(z.enum(CHECK_FIELDS)),
            })
        ),
        skipped: z.array(
            z.object({
                source: z.string(),
                reason: z.enum(["income", "refund", "currency", "unreadable", "other"]),
            })
        ),
    })
);

// Without a key there is no client, because the SDK would look for another sign-in on the machine.
// The address and log level are set for the same reason: the SDK also takes them from ANTHROPIC_*
// variables, and at level "debug" it logs the stories.
const client = anthropicApiKey
    ? new Anthropic({
          apiKey: anthropicApiKey,
          baseURL: "https://api.anthropic.com",
          logLevel: "warn",
          maxRetries: 1,
      })
    : null;

/**
 * Fails with a 503 when the server has no API key.
 */
const checkAvailable = () => {
    if (aiProvider !== "fake" && !client) {
        throw new ApiError(
            status.SERVICE_UNAVAILABLE,
            "Finding expenses in stories and photos isn't set up on this server"
        );
    }
};

/**
 * The story or the photos, with what the AI needs to know about them.
 * @private
 */
const _buildContent = ({ text, photos, ...request }) => {
    const description = describeRequest(request);
    if (text) {
        return `${description}\n\n<story>\n${text}\n</story>`;
    }
    return [
        ...photos.flatMap(({ buffer, mimetype }, index) => [
            { type: "text", text: `Photo ${index + 1}:` },
            {
                type: "image",
                source: {
                    type: "base64",
                    media_type: mimetype,
                    data: buffer.toString("base64"),
                },
            },
        ]),
        { type: "text", text: description },
    ];
};

/**
 * Send the request to Claude. Its details never go into an error, because they are private.
 * @private
 */
const _askClaude = async (request) => {
    const params = {
        model: aiModel,
        max_tokens: MAX_TOKENS,
        // When this model refuses a request, the API tries another one
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium", format: answerFormat },
        system: EXPENSE_INSTRUCTIONS,
        messages: [{ role: "user", content: _buildContent(request) }],
    };
    const signal = AbortSignal.timeout(TIME_LIMIT);
    try {
        return await client.beta.messages.create(params, { signal });
    } catch (error) {
        if (signal.aborted) {
            throw new ApiError(
                status.BAD_GATEWAY,
                "The AI took too long. Try again, or send less at a time"
            );
        }
        const code = error.status ? ` (error ${error.status})` : "";
        throw new ApiError(
            status.BAD_GATEWAY,
            `The AI isn't available right now${code}. Try again later`
        );
    }
};

/**
 * Get the expenses out of Claude's message, if it holds a complete answer.
 * @private
 */
const _readAnswer = (message) => {
    if (message.stop_reason === "refusal") {
        throw new ApiError(
            status.BAD_GATEWAY,
            "The AI refused to read this. Try other words or photos"
        );
    }
    try {
        if (message.stop_reason === "end_turn") {
            return answerFormat.parse(message.content.findLast(({ type }) => type === "text").text);
        }
    } catch {
        // The error quotes the answer, so it stays here
    }
    throw new ApiError(
        status.BAD_GATEWAY,
        "The AI's answer was incomplete. Try again, or send less at a time"
    );
};

/**
 * Find the expenses in a story or in photos.
 * @param {Object} request
 * @param {string} [request.text] The story, or else:
 * @param {{ buffer: Buffer, mimetype: string }[]} [request.photos]
 * @param {string} request.localDate Today for the user, YYYY-MM-DD
 * @param {string} request.lastCurrency
 * @param {{ name: string }[]} request.categories
 * @returns {Promise<{ expenses: Object[], skipped: Object[] }>} See answerFormat
 */
const extractExpenses = async (request) => {
    if (aiProvider === "fake") {
        return aiFake.extractExpenses(request);
    }
    checkAvailable();

    const startedAt = Date.now();
    const message = await _askClaude(request);
    // Nothing else goes into the log: the story, the photos and the answer are private
    const usage = {
        model: message.model,
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
        seconds: (Date.now() - startedAt) / 1000,
    };
    logger.info(`AI call: ${JSON.stringify(usage)}`);

    return _readAnswer(message);
};

module.exports = {
    checkAvailable,
    extractExpenses,
};
