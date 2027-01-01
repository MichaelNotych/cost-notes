const { Schema, model } = require("mongoose");

// How many AI calls a user made on a day
const aiUsageSchema = Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    // YYYY-MM-DD in UTC. The day on the phone could be changed to get around the limit
    day: {
        type: String,
        required: true,
    },
    calls: {
        type: Number,
        required: true,
    },
});

aiUsageSchema.index({ userId: 1, day: 1 }, { unique: true });

/**
 * Count one more AI call of this user today.
 * @returns {Promise<number>} The calls made today, this one included
 */
aiUsageSchema.statics.countCall = async function (userId) {
    const day = new Date().toISOString().slice(0, 10);
    const usage = await this.findOneAndUpdate(
        { userId, day },
        { $inc: { calls: 1 } },
        { new: true, upsert: true }
    );
    return usage.calls;
};

const AiUsage = model("AiUsage", aiUsageSchema);

module.exports = AiUsage;
