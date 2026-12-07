// src/middleware/errorHandler.js

const WAREHOUSE_ID = process.env.WAREHOUSE_ID || "warehouse-unknown";

export const errorHandler = (err, req, res, next) => {
  console.error(`🔥 [${WAREHOUSE_ID}] Unhandled error:`, err.stack);

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    warehouseId: WAREHOUSE_ID,
    error: err.message || "An unexpected server error occurred",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

export const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};