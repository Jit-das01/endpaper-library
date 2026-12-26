// Express 4 does not catch errors thrown inside async route handlers.
// Wrapping a handler forwards any rejected promise to the error middleware.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
