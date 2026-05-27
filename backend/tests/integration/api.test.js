const request = require('supertest');
const app = require('../../src/app');
const { pool } = require('../../src/config/db');
const { generateToken } = require('../../src/utils/jwt');

// Mock pg pool query function
jest.mock('../../src/config/db', () => {
  const mPool = {
    query: jest.fn(),
    connect: jest.fn()
  };
  return { pool: mPool, initializeDatabase: jest.fn() };
});

describe('API Integration Tests (Jest + Supertest)', () => {
  let adminToken;
  let devToken;

  beforeAll(() => {
    adminToken = generateToken({ id: 1, name: 'Aishwarya', email: 'admin@devops.lpu.in', role: 'admin' });
    devToken = generateToken({ id: 2, name: 'John Dev', email: 'john@devops.lpu.in', role: 'developer' });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    test('should return 200 UP when database is reachable', async () => {
      pool.query.mockResolvedValueOnce({ rows: [{ now: new Date() }] });

      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(expect.objectContaining({
        status: 'UP',
        database: 'healthy',
        version: 'v1.0.1'
      }));
      expect(pool.query).toHaveBeenCalledWith('SELECT NOW()');
    });

    test('should return 500 DOWN when database query fails', async () => {
      pool.query.mockRejectedValueOnce(new Error('PostgreSQL Connection Refused'));

      const response = await request(app).get('/health');

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('DOWN');
      expect(response.body.database).toBe('unhealthy');
    });
  });

  describe('POST /api/auth/register & login', () => {
    test('should fail to register user with missing details', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@lpu.in' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Missing required fields');
    });

    test('should fail login with invalid credentials', async () => {
      // Mock user search returning nothing
      pool.query.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'unknown@devops.lpu.in', password: 'wrongpassword' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password');
    });
  });

  describe('GET /api/deployments', () => {
    test('should retrieve list of deployments with default pagination', async () => {
      const mockDeployments = [
        { id: 1, environment: 'production', version: 'v1.0.0', status: 'success', commit_sha: '8f9a2e3' }
      ];
      pool.query
        .mockResolvedValueOnce({ rows: mockDeployments }) // First query gets list
        .mockResolvedValueOnce({ rows: [{ count: '1' }] }); // Second query gets total count

      const response = await request(app).get('/api/deployments');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockDeployments);
      expect(response.body.pagination.total).toBe(1);
    });
  });

  describe('POST /api/deployments', () => {
    test('should deny access if unauthorized', async () => {
      const response = await request(app)
        .post('/api/deployments')
        .send({ environment: 'staging', version: 'v1.1.0', commit_sha: 'a1b2c3d' });

      expect(response.status).toBe(401);
    });

    test('should permit access and record deployment if authorized', async () => {
      const newDeployment = {
        id: 5,
        environment: 'staging',
        version: 'v1.1.0',
        commit_sha: 'a1b2c3d',
        status: 'in_progress',
        triggered_by: 'John Dev'
      };

      pool.query
        .mockResolvedValueOnce({ rows: [newDeployment] }) // Insert deployment query
        .mockResolvedValueOnce({ rows: [] }); // Log table insertion query

      const response = await request(app)
        .post('/api/deployments')
        .set('Authorization', `Bearer ${devToken}`)
        .send({
          environment: 'staging',
          version: 'v1.1.0',
          commit_sha: 'a1b2c3d',
          commit_message: 'Add integration tests',
          triggered_by: 'John Dev'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(newDeployment);
    });
  });

  describe('DELETE /api/deployments/:id', () => {
    test('should deny deletion to developer role', async () => {
      const response = await request(app)
        .delete('/api/deployments/1')
        .set('Authorization', `Bearer ${devToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('Forbidden');
    });

    test('should permit deletion to admin role', async () => {
      pool.query
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // check existence
        .mockResolvedValueOnce({ rows: [] }) // delete deployment
        .mockResolvedValueOnce({ rows: [] }); // insert warn log

      const response = await request(app)
        .delete('/api/deployments/1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Deployment history entry deleted successfully');
    });
  });
});
