const { status } = require("http-status");
const catchAsync = require("../utils/catchAsync");
const { categoryService } = require("../services");
const ApiError = require("../utils/ApiError");

const createCategory = catchAsync(async (req, res) => {
    const category = await categoryService.createCategory(req.body, req.userId);
    res.status(status.CREATED).send(category);
});

const getCategories = catchAsync(async (req, res) => {
    const result = await categoryService.getCategories(req.userId);
    res.send(result);
});

const reorderCategories = catchAsync(async (req, res) => {
    const result = await categoryService.reorderCategories(req.body.ids, req.userId);
    res.send(result);
});

const getCategory = catchAsync(async (req, res) => {
    const category = await categoryService.getCategoryById(
        req.params.categoryId,
        req.userId
    );
    if (!category) {
        throw new ApiError(status.NOT_FOUND, "Category not found");
    }
    res.send(category);
});

const updateCategory = catchAsync(async (req, res) => {
    const category = await categoryService.updateCategoryById(
        req.params.categoryId,
        req.body,
        req.userId
    );
    res.send(category);
});

const deleteCategory = catchAsync(async (req, res) => {
    await categoryService.deleteCategoryById(req.params.categoryId, req.userId);
    res.status(status.NO_CONTENT).send();
});

module.exports = {
    createCategory,
    getCategories,
    reorderCategories,
    getCategory,
    updateCategory,
    deleteCategory,
};
