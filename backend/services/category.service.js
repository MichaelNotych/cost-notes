const { Category } = require("../models");
const { status } = require("http-status");
const ApiError = require("../utils/ApiError");

const createCategory = async (categoryBody, userId) => {
    let { sort } = categoryBody;
    if (sort === undefined) {
        // New categories go to the end of the list
        const last = await Category.findOne({ userId }).sort({ sort: -1 }).select('sort');
        sort = last ? last.sort + 1 : 0;
    }
    const category = await Category.create({ ...categoryBody, sort, userId });
    return category;
};

const getCategories = async (userId) => {
    const categories = await Category.find({ userId }).sort({ sort: 1, createdAt: 1 });
    return categories;
};

/**
 * Sets `sort` to each category's index in `ids`. Ids of other users' categories are ignored.
 * Returns the user's categories in the new order.
 */
const reorderCategories = async (ids, userId) => {
    if (ids.length > 0) {
        await Category.bulkWrite(
            ids.map((id, index) => ({
                updateOne: {
                    filter: { _id: id, userId },
                    update: { $set: { sort: index } },
                },
            }))
        );
    }
    return getCategories(userId);
};

const getCategoryById = async (id, userId) => {
    return Category.findOne({ _id: id, userId });
};

const getCategoryByName = async (name, userId) => {
    return Category.findOne({ name, userId });
};

const updateCategoryById = async (categoryId, updateBody, userId) => {
    const category = await getCategoryById(categoryId, userId);
    if (!category) {
        throw new ApiError(status.NOT_FOUND, 'Category not found');
    }
    Object.assign(category, updateBody);
    await category.save();
    return category;
};

const deleteCategoryById = async (categoryId, userId) => {
    const category = await getCategoryById(categoryId, userId);
    if (!category) {
        throw new ApiError(status.NOT_FOUND, 'Category not found');
    }
    await category.deleteOne();
    return category;
};

module.exports = {
    createCategory,
    getCategories,
    reorderCategories,
    getCategoryById,
    getCategoryByName,
    updateCategoryById,
    deleteCategoryById,
};