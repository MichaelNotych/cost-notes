const multer = require("multer");
const { status } = require("http-status");
const ApiError = require("../utils/ApiError");

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTOS = 5;
const MAX_PHOTO_MB = 5;

const readPhotos = multer({
	storage: multer.memoryStorage(),
	limits: {
		files: MAX_PHOTOS,
		fileSize: MAX_PHOTO_MB * 1024 * 1024,
		fields: 3, // text, localDate and lastCurrency
	},
	fileFilter: (req, file, callback) => {
		if (!PHOTO_TYPES.includes(file.mimetype)) {
			return callback(
				new ApiError(status.BAD_REQUEST, "Photos must be JPEG, PNG or WebP files")
			);
		}
		callback(null, true);
	},
}).array("photos");

const toApiError = (error) => {
	if (error instanceof ApiError) {
		return error;
	}
	if (error.code === "LIMIT_FILE_SIZE") {
		return new ApiError(
			status.REQUEST_ENTITY_TOO_LARGE,
			`Each photo can be up to ${MAX_PHOTO_MB} MB`
		);
	}
	if (error.code === "LIMIT_FILE_COUNT") {
		return new ApiError(status.BAD_REQUEST, `Send up to ${MAX_PHOTOS} photos at a time`);
	}
	return new ApiError(status.BAD_REQUEST, error.message);
};

/**
 * Read the photos of a multipart request into req.files and its other fields into req.body.
 * Any other request passes through as it is.
 */
const upload = (req, res, next) => {
	readPhotos(req, res, (error) => next(error && toApiError(error)));
};

module.exports = upload;
