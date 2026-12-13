const request = require('supertest');
const app = require('../src/app');

describe('Phase 1 Health & Middleware Tests', () => {
  it('GET /api/health returns 200 and service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('event-ticket-booking-api');
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('GET /api/unknown-route returns structured 404 JSON', async () => {
    const res = await request(app).get('/api/unknown-route');
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('Not Found');
  });
});
