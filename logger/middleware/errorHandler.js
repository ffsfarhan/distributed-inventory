// src/middleware/errorHandler.js
//
// PURPOSE: Centralized Express error handling middleware.
// Middleware with FOUR params (err, req, res, next)
// is treated by Express as an error handler.

const errorHandler = (err, req, res, next) => {
  // Log full error stack for debugging
  console.error("🔥 Unhandled error:", err.stack);

  // Use provided statusCode or default to 500
  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    error: err.message || "An unexpected server error occurred",

    // Only show stack trace in development
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};

// ─────────────────────────────────────────────
// 404 Handler
// Runs if no route matched
// ─────────────────────────────────────────────
const notFound = (req, res, next) => {
  const error = new Error(
    `Route not found: ${req.method} ${req.originalUrl}`
  );

  error.statusCode = 404;

  next(error);
};

export { errorHandler, notFound };