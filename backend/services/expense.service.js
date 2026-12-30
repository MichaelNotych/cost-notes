const mongoose = require("mongoose");
const { aiDailyLimit } = require("../config/config");
const { AiUsage, Category, Expense } = require("../models");
const ApiError = require("../utils/ApiError");
const { status } = require("http-status");
const aiService = require("./ai.service");
const categoryService = require("./category.service");
const draftService = require("./draft.service");
const rateService = require("./rate.service");

// MongoDB's code for a document that breaks a unique index
const DUPLICATE_KEY = 11000;

/**
 * Internal helper to build an expense record from the request data and its converted amount.
 * @private
 */
const _buildExpenseRecord = (expenseData, userId, convertedAmount) => {
    const { amount, currency, title, category, userDescription, createdAt, clientId } =
        expenseData;

    return new Expense({
        title,
        amount,
        currency,
        category,
        userDescription: userDescription || title,
        userId,
        defaultCurrencyAmount: convertedAmount,
        defaultCurrency: "USD", // TODO: Move to config in point 1
        createdAt: createdAt || new Date(),
        clientId,
    });
};

/**
 * Internal helper to create and save an expense record with currency conversion and population.
 * @private
 */
const _saveExpenseRecord = async (expenseData, userId) => {
    const { amount, currency } = expenseData;
    const convertedAmount = await rateService.convertAmount(amount, currency);

    const expense = await _buildExpenseRecord(expenseData, userId, convertedAmount).save();

    return Expense.findById(expense._id).populate("category");
};

/**
 * Internal helper to get a user's saved expenses by clientId, in the order of the ids.
 * @private
 */
const _findByClientIds = async (clientIds, userId) => {
    const expenses = await Expense.find({ userId, clientId: { $in: clientIds } })
        .populate("category");
    return expenses.sort(
        (a, b) => clientIds.indexOf(a.clientId) - clientIds.indexOf(b.clientId)
    );
};

/**
 * Get all expenses for a user with pagination.
 */
const getExpenses = async (userId, { period, page = 1, limit = 100, startDate, endDate } = {}) => {
    const query = { userId };

    if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
    } else if (period) {
        const match = period.match(/^(\d+)([dwmy])$/);
        if (match) {
            const value = parseInt(match[1]);
            const unit = match[2];
            const periodStart = new Date();

            if (unit === 'd') {
                periodStart.setDate(periodStart.getDate() - value);
            } else if (unit === 'w') {
                periodStart.setDate(periodStart.getDate() - (value * 7));
            } else if (unit === 'm') {
                periodStart.setMonth(periodStart.getMonth() - value);
            } else if (unit === 'y') {
                periodStart.setFullYear(periodStart.getFullYear() - value);
            }

            query.createdAt = { $gte: periodStart };
        }
    }

    const skip = (page - 1) * limit;

    const [expenses, totalExpenses] = await Promise.all([
        Expense.find(query)
            .populate("category")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Expense.countDocuments(query)
    ]);

    return {
        expenses,
        totalPages: Math.ceil(totalExpenses / limit),
        currentPage: parseInt(page),
        totalExpenses
    };
};

/**
 * Edit an existing expense of this user.
 */
const editExpense = async (expenseId, updateData, userId) => {
    const currentExpense = await Expense.findOne({ _id: expenseId, userId });
    if (!currentExpense) {
        throw new ApiError(status.NOT_FOUND, "Expense not found");
    }

    // Recalculate conversion if amount or currency changed
    if (
        currentExpense.amount !== updateData.amount ||
        currentExpense.currency !== updateData.currency
    ) {
        updateData.defaultCurrencyAmount = await rateService.convertAmount(
            updateData.amount,
            updateData.currency
        );
    }

    return Expense.findOneAndUpdate({ _id: expenseId, userId }, updateData, {
        new: true,
    }).populate("category");
};

/**
 * Delete an expense of this user. Returns null when there is none: the web app puts an expense
 * back on screen when a delete fails, even one already deleted on another device.
 */
const deleteExpense = async (expenseId, userId) => {
    return Expense.findOneAndDelete({ _id: expenseId, userId });
};

/**
 * Add an expense. If one with the same clientId is already saved, it is returned instead.
 *
 * The category isn't checked: the web app's offline queue drops expenses the server rejects, so a
 * category deleted in the meantime would lose the expense.
 */
const addExpense = async (expenseData, userId) => {
    const { clientId } = expenseData;
    if (!clientId) {
        return _saveExpenseRecord(expenseData, userId);
    }

    const [saved] = await _findByClientIds([clientId], userId);
    if (saved) {
        return saved;
    }

    try {
        return await _saveExpenseRecord(expenseData, userId);
    } catch (error) {
        if (error.code !== DUPLICATE_KEY) {
            throw error;
        }
        // The same request arrived twice at once, and the other one saved it first
        const [expense] = await _findByClientIds([clientId], userId);
        return expense;
    }
};

/**
 * Add many expenses at once, all or none. Those with a clientId that is already saved are returned
 * as they are, so repeating a call adds nothing.
 * @returns {Promise<Expense[]>} The saved expenses, in the order sent
 */
const bulkAddExpenses = async (rows, userId) => {
    const categories = await Category.find({
        _id: { $in: rows.map((row) => row.category) },
        userId,
    }).select("_id");
    const categoryIds = new Set(categories.map((category) => category.id));
    const stray = rows.find((row) => !categoryIds.has(row.category.toLowerCase()));
    if (stray) {
        throw new ApiError(status.BAD_REQUEST, `Category not found for "${stray.title}"`);
    }

    const convertedAmounts = await rateService.convertAmounts(rows);
    const records = rows.map((row, index) =>
        _buildExpenseRecord(row, userId, convertedAmounts[index])
    );
    // insertMany would save the valid rows before reporting a bad one, so check them all first
    for (const record of records) {
        const invalid = record.validateSync();
        if (invalid) {
            throw new ApiError(status.BAD_REQUEST, invalid.message);
        }
    }

    const clientIds = rows.map((row) => row.clientId);
    const savedIds = await Expense.distinct("clientId", { userId, clientId: { $in: clientIds } });
    const newRecords = records.filter((record) => !savedIds.includes(record.clientId));
    if (newRecords.length > 0) {
        try {
            await Expense.insertMany(newRecords, {
                ordered: false,
                throwOnValidationError: true,
            });
        } catch (error) {
            // Duplicates are fine: the same call arrived twice at once, and the other one saved them
            const writeErrors = error.writeErrors ?? [];
            if (
                error.code !== DUPLICATE_KEY ||
                writeErrors.some(({ err }) => err.code !== DUPLICATE_KEY)
            ) {
                throw error;
            }
        }
    }

    return _findByClientIds(clientIds, userId);
};

/**
 * Suggest expenses from a story or photos, for the user to check. Nothing is saved.
 * @returns {Promise<{ drafts: Object[], skipped: Object[] }>}
 */
const parseExpenses = async ({ text, photos, localDate, lastCurrency }, userId) => {
    const categories = await categoryService.getCategories(userId);

    // First, so that a server without a key doesn't use up the user's limit
    aiService.checkAvailable();
    if ((await AiUsage.countCall(userId)) > aiDailyLimit) {
        throw new ApiError(
            status.TOO_MANY_REQUESTS,
            `You've reached today's limit of ${aiDailyLimit} AI requests. Try again tomorrow`
        );
    }

    const request = { localDate, lastCurrency, categories };
    const answer = await aiService.extractExpenses({ text: text?.trim(), photos, ...request });
    return draftService.toDrafts(answer, request);
};

/**
 * Get per-day expense totals for a date range, grouped by the given timezone's calendar day.
 */
const getDailyTotals = async (userId, { startDate, endDate, tz = "+00:00" } = {}) => {
    const safeTz = /^[+-]\d{2}:\d{2}$/.test(tz) ? tz : "+00:00";
    const match = { userId: new mongoose.Types.ObjectId(userId) };

    if (startDate || endDate) {
        match.createdAt = {};
        if (startDate) match.createdAt.$gte = new Date(startDate);
        if (endDate) match.createdAt.$lte = new Date(endDate);
    }

    return Expense.aggregate([
        { $match: match },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: "%Y-%m-%d",
                        date: "$createdAt",
                        timezone: safeTz,
                    },
                },
                total: { $sum: "$defaultCurrencyAmount" },
            },
        },
        { $project: { _id: 0, date: "$_id", total: 1 } },
    ]);
};

module.exports = {
    addExpense,
    bulkAddExpenses,
    parseExpenses,
    getExpenses,
    getDailyTotals,
    editExpense,
    deleteExpense,
};
