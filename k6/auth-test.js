import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 100,
  iterations: 100,
};

export default function () {
  const uniqueId = `${__VU}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const payload = JSON.stringify({
    username: `loadtest-${uniqueId}`,
    email: `loadtest-${uniqueId}@test.com`,
    password: 'LoadTest123',
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
  };

  const response = http.post('http://host.docker.internal:5283/api/auth/register', payload, params);

  check(response, {
    'status is 200 (success)': (r) => r.status === 200,
    'status is not 4xx': (r) => r.status < 400 || r.status >= 500,
    'status is not 5xx': (r) => r.status < 500,
    'response time < 1000ms': (r) => r.timings.duration < 1000,
  });
}