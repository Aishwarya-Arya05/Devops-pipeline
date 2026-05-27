const { generateToken, verifyToken } = require('../../src/utils/jwt');
const jwt = require('jsonwebtoken');

describe('JWT Utility Unit Tests', () => {
  const payload = {
    id: 1,
    name: 'Aishwarya Arya',
    email: 'admin@devops.lpu.in',
    role: 'admin'
  };

  test('should generate a valid signed JWT string', () => {
    const token = generateToken(payload);
    
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    
    const parts = token.split('.');
    expect(parts.length).toBe(3); // JWT headers, payload, signature
  });

  test('should decode and verify a valid token successfully', () => {
    const token = generateToken(payload);
    const decoded = verifyToken(token);
    
    expect(decoded).toBeDefined();
    expect(decoded.id).toBe(payload.id);
    expect(decoded.name).toBe(payload.name);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
  });

  test('should throw error when verifying an expired or invalid token', () => {
    const invalidToken = 'not.a.valid.jwt.token';
    expect(() => verifyToken(invalidToken)).toThrow();
  });

  test('should throw error when generating token with empty payload', () => {
    expect(() => generateToken(null)).toThrow('Payload must be a valid object');
    expect(() => generateToken('string-payload')).toThrow('Payload must be a valid object');
  });

  test('should throw error when verifying empty token', () => {
    expect(() => verifyToken(null)).toThrow('Token is required for verification');
    expect(() => verifyToken('')).toThrow('Token is required for verification');
  });
});
