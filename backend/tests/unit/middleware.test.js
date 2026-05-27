const { protect, authorize } = require('../../src/middleware/authMiddleware');
const { validateBody } = require('../../src/middleware/validationMiddleware');
const { errorHandler, ApiError } = require('../../src/middleware/errorMiddleware');
const { generateToken } = require('../../src/utils/jwt');

describe('Middleware Unit Tests', () => {
  let mockRequest;
  let mockResponse;
  let nextFunction;

  beforeEach(() => {
    mockRequest = {
      headers: {},
      body: {}
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    nextFunction = jest.fn();
  });

  describe('Validation Middleware', () => {
    test('should succeed and call next() when all required fields are present', () => {
      mockRequest.body = { name: 'Aishwarya', email: 'test@lpu.in', password: '123' };
      const middleware = validateBody(['name', 'email', 'password']);
      
      middleware(mockRequest, mockResponse, nextFunction);
      
      expect(nextFunction).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    test('should fail and return 400 when required fields are missing', () => {
      mockRequest.body = { name: 'Aishwarya' };
      const middleware = validateBody(['name', 'email', 'password']);
      
      middleware(mockRequest, mockResponse, nextFunction);
      
      expect(nextFunction).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.stringContaining('Missing required fields: email, password')
      }));
    });
  });

  describe('Auth Middleware - protect', () => {
    test('should fail with 401 when no authorization header is present', async () => {
      await protect(mockRequest, mockResponse, nextFunction);
      
      expect(nextFunction).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'Not authorized, no token provided'
      });
    });

    test('should fail with 401 when token is malformed', async () => {
      mockRequest.headers.authorization = 'Bearer malformed-token-xyz';
      await protect(mockRequest, mockResponse, nextFunction);
      
      expect(nextFunction).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(401);
    });

    test('should succeed and set req.user when valid token is provided', async () => {
      const payload = { id: 1, name: 'Aishwarya', role: 'admin' };
      const token = generateToken(payload);
      
      mockRequest.headers.authorization = `Bearer ${token}`;
      await protect(mockRequest, mockResponse, nextFunction);
      
      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
      expect(mockRequest.user.id).toBe(payload.id);
      expect(mockRequest.user.role).toBe(payload.role);
    });
  });

  describe('Auth Middleware - authorize (RBAC)', () => {
    test('should succeed and call next() when user has authorized role', () => {
      mockRequest.user = { id: 1, role: 'admin' };
      const middleware = authorize('admin');
      
      middleware(mockRequest, mockResponse, nextFunction);
      
      expect(nextFunction).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    test('should fail with 403 when user does not have authorized role', () => {
      mockRequest.user = { id: 2, role: 'developer' };
      const middleware = authorize('admin');
      
      middleware(mockRequest, mockResponse, nextFunction);
      
      expect(nextFunction).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(403);
    });
  });

  describe('Error Handling Middleware', () => {
    test('should handle generic errors and return status 500', () => {
      const error = new Error('Database connection timeout');
      errorHandler(error, mockRequest, mockResponse, nextFunction);
      
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Database connection timeout'
      }));
    });

    test('should handle custom ApiError and return specific status', () => {
      const error = new ApiError(404, 'User profile not found');
      errorHandler(error, mockRequest, mockResponse, nextFunction);
      
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'User profile not found'
      }));
    });
  });
});
