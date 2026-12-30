const { exchangeRateApiKey } = require("../config/config");
const { status } = require("http-status");
const { Rate } = require("../models");
const ApiError = require("../utils/ApiError");

const requestRates = async () => {
    const response = await fetch(
        `https://v6.exchangerate-api.com/v6/${exchangeRateApiKey}/latest/USD`
    );
    const data = await response.json();

    const rate = await Rate.create({
        rates: data.conversion_rates,
    });

    return rate;
};

const getLatestRates = async () => {
    const rate = await Rate.findOne().sort({ createdAt: -1 });
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    if (!rate || rate.createdAt < weekAgo) {
        return requestRates();
    }
    return rate;
};

/**
 * Converts many amounts, loading the rates only once. A currency without a rate gives a 400.
 * @param {{ amount: number, currency: string }[]} items
 * @returns {Promise<number[]>} The converted amounts, in the order given
 */
const convertAmounts = async (items, to = "USD") => {
    const { rates } = await getLatestRates();
    const getRate = (currency) => {
        const rate = rates.get(currency);
        if (!rate) {
            throw new ApiError(status.BAD_REQUEST, `No exchange rate for ${currency}`);
        }
        return rate;
    };
    return items.map(({ amount, currency }) => (amount / getRate(currency)) * getRate(to));
};

const convertAmount = async (amount, from, to = "USD") => {
    const [converted] = await convertAmounts([{ amount, currency: from }], to);
    return converted;
};

module.exports = {
    convertAmount,
    convertAmounts,
};
