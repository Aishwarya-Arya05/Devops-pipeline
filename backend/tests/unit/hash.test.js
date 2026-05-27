const { hashPassword, comparePassword } = require('../../src/utils/hash');
const bcrypt = require('bcryptjs');

describe('BCrypt Hashing Utility Unit Tests', () => {
  const plainPassword = 'SuperSecretPassword123!';

  test('should successfully hash a plain password', async () => {
    const hash = await hashPassword(plainPassword);
    
    expect(hash).toBeDefined();
    expect(hash).not.toEqual(plainPassword);
    expect(hash.startsWith('$2a$') || hash.startsWith('$2b$')).toBe(true);
  });

  test('should return true for matching password comparison', async () => {
    const hash = await hashPassword(plainPassword);
    const isMatch = await comparePassword(plainPassword, hash);
    
    expect(isMatch).toBe(true);
  });

  test('should return false for mismatching password comparison', async () => {
    const hash = await hashPassword(plainPassword);
    const isMatch = await comparePassword('WrongPassword', hash);
    
    expect(isMatch).toBe(false);
  });

  test('should throw error when hashing null or empty password', async () => {
    await expect(hashPassword(null)).rejects.toThrow('Password is required for hashing');
    await expect(hashPassword('')).rejects.toThrow('Password is required for hashing');
  });

  test('should throw error when comparing empty inputs', async () => {
    await expect(comparePassword('', 'somehash')).rejects.toThrow('required for comparison');
    await expect(comparePassword('password', '')).rejects.toThrow('required for comparison');
  });
});
