// middleware/error-handling-middleware.js

export const errorHandler = (api) => {
  return async (req, res, next) => {
    try {
      await api(req, res, next);
    } catch (error) {
      console.log(`❌ Error in [${req.method}] ${req.originalUrl}: ${error.message}`);

      // لو فيه status أو code نحافظ عليه
      const statusCode = error.status || error.statusCode || 500;

      // نبعته للـ global error handler
      next({
        message: error.message || "Internal Server Error",
        statusCode,
        stack: error.stack,
      });
    }
  };
};

// middleware/error-handling-middleware.js
// ⛔ لا تنادي أي دوال اسمها api(..) هنا
export const globalErrorHandler = (err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  const message = err.message || "Internal server error";
  const payload = { success: false, message };

  if (err.details) payload.details = err.details;            // تفاصيل Joi
  if (process.env.NODE_ENV !== "production") payload.stack = err.stack;

  return res.status(status).json(payload);
};
