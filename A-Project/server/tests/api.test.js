import request from 'supertest';
import { app } from '../index.js';

describe('Vertex Marketplace API Diagnostics', () => {
  it('should return 200 and Healthy status on health check endpoint', async () => {
    const res = await request(app)
      .get('/api/health')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('Healthy');
  });

  it('should return 404 for undefined routes', async () => {
    const res = await request(app)
      .get('/api/undefined-endpoint-test')
      .expect(404);

    expect(res.body.success).toBe(false);
  });
});
