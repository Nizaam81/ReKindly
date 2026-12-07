import httpError from "../utils/httpError.js";

const objectIdPattern = /^[a-f\d]{24}$/i;

const validateObjectId = (parameter) => (req, res, next) => {
  if (!objectIdPattern.test(req.params[parameter] || "")) {
    return next(httpError(400, `Invalid ${parameter}`));
  }

  next();
};

export default validateObjectId;
