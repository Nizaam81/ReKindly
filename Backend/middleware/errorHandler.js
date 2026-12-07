const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let errors;
  let message = error.message;
  let status = Number(error.statusCode || error.status);

  if (error.name === "ValidationError") {
    status = 400;
    errors = Object.values(error.errors).map(({ path, message: detail }) => ({
      field: path,
      message: detail,
    }));
    message = "Validation failed";
  } else if (error.name === "CastError") {
    status = 400;
    message = "Invalid identifier or value";
  } else if (error.code === 11000) {
    status = 409;
    message = "A record with this value already exists";
  }

  const statusCode = Number.isInteger(status) && status >= 400 && status <= 599
    ? status
    : 500;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : message,
    ...(errors && { errors }),
  });
};

export default errorHandler;
