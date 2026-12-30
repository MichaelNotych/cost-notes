const { Schema, model } = require("mongoose");

const expenseSchema = Schema(
    {
        userDescription: {
            type: String,
            required: true,
        },
        title: {
            type: String,
            required: false,
        },
        amount: {
            type: String,
            required: false,
        },
        currency: {
            type: String,
            required: false,
        },
        category: {
            type: Schema.Types.ObjectId,
            ref: "Category",
            required: false,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        defaultCurrencyAmount: {
            type: Number,
            required: false,
        },
        defaultCurrency: {
            type: String,
            required: false,
        },
        createdAt: {
            type: Date,
            required: true,
            default: Date.now,
        },
        // Made by the app, so that sending the same expense again doesn't save it twice
        clientId: {
            type: String,
            required: false,
        },
    },
);

// Only for expenses that have a clientId, so the ones without it don't clash with each other
expenseSchema.index(
    { userId: 1, clientId: 1 },
    {
        unique: true,
        partialFilterExpression: { clientId: { $type: "string" } },
    }
);

const Expense = model("Expense", expenseSchema);

module.exports = Expense;
