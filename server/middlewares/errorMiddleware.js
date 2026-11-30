export const notFound = (req, res, next) => {
  return res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Handle malformed JSON body from express.json()
  if (
    err.type === "entity.parse.failed" ||
    (err instanceof SyntaxError && err.status === 400)
  ) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  // Handle common MySQL errors cleanly
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "Duplicate record conflict" });
  }

  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res
      .status(400)
      .json({ message: "Referenced record does not exist" });
  }

  if (
    err.code === "WARN_DATA_TRUNCATED" ||
    err.code === "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD" ||
    err.code === "ER_DATA_TOO_LONG" ||
    err.code === "ER_BAD_NULL_ERROR"
  ) {
    return res.status(400).json({ message: "Invalid field value format" });
  }

  const statusCode = Number.isInteger(err.statusCode)
    ? err.statusCode
    : Number.isInteger(err.status)
      ? err.status
      : 500;
  const message =
    statusCode < 500
      ? err.message
      : process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Internal server error";

  if (statusCode >= 500) {
    console.error("Unhandled error:", err);
  }

  return res.status(statusCode).json({ message });
};
