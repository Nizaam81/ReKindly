import multer from "multer";
import httpError from "../utils/httpError.js";

const maxFileSize = 5 * 1024 * 1024;
const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
const signatureChecks = {
  "application/pdf": (buffer) => buffer.subarray(0, 5).toString() === "%PDF-",
  "image/jpeg": (buffer) =>
    buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  "image/png": (buffer) =>
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSize,
    files: 1,
    fields: 10,
    fieldSize: 16 * 1024,
  },
  fileFilter(_req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      callback(httpError(400, "Upload a PDF, JPG, or PNG verification document."));
      return;
    }
    callback(null, true);
  },
});

export const parseBeneficiaryDocument = (req, res, next) => {
  upload.single("verificationDocument")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(httpError(413, "The verification document must be no larger than 5 MB."));
      }
      if (["LIMIT_FILE_COUNT", "LIMIT_UNEXPECTED_FILE"].includes(error.code)) {
        return next(httpError(400, "Upload only one verification document."));
      }
      return next(httpError(400, "The verification form contains too many or oversized fields."));
    }
    if (error) return next(error);
    next();
  });
};

export const validateBeneficiaryDocument = (required = false) => (req, _res, next) => {
  if (!req.file) {
    if (required) return next(httpError(400, "Upload a verification document."));
    return next();
  }

  if (!signatureChecks[req.file.mimetype](req.file.buffer)) {
    return next(httpError(400, "The uploaded file does not match its declared document type."));
  }
  next();
};
