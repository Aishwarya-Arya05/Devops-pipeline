const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'lpu_devops_secret_key_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * Generate a JWT token for a given user payload
 * @param {object} payload - User information payload
 * @returns {string} Signed JWT token
 */
const generateToken = (payload) => {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Payload must be a valid object');
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

/**
 * Verify JWT token and decode its payload
 * @param {string} token - Signed JWT token
 * @returns {object} Decoded payload
 */
const verifyToken = (token) => {
  if (!token) {
    throw new Error('Token is required for verification');
  }
  return jwt.verify(token, JWT_SECRET);
};

module.exports = {
  generateToken,
  verifyToken
};
