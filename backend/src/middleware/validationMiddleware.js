/**
 * Validation middleware to verify that specific fields are present in the request body
 * @param {string[]} fields - Required body parameters
 */
const validateBody = (fields) => {
  return (req, res, next) => {
    const missing = [];
    for (const field of fields) {
      if (req.body[field] === undefined || req.body[field] === null || req.body[field] === '') {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Validation failed. Missing required fields: ${missing.join(', ')}`
      });
    }

    next();
  };
};

module.exports = {
  validateBody
};
