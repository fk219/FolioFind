module.exports = function errorHandler(err, req, res, _next) {
  const statusCode =
    err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message = err && err.message ? err.message : "Internal Server Error";
  const error =
    statusCode >= 500
      ? statusCode === 503
        ? "SERVICE_UNAVAILABLE"
        : "INTERNAL_ERROR"
      : "REQUEST_ERROR";

  res
    .status(statusCode)
    .json({
      success: false,
      statusCode,
      error,
      ...(err?.code ? { code: err.code } : {}),
      message
    });
};
