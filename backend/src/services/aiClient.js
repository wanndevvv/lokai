import { env } from '../config/env.js';

async function requestAi(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.aiServiceTimeoutMs);

  try {
    const res = await fetch(`${env.aiServiceUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      const err = new Error(`AI service error (${res.status}): ${errorText || res.statusText}`);
      err.statusCode = 502;
      throw err;
    }

    return await res.json();
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error(`AI service timeout setelah ${env.aiServiceTimeoutMs}ms`);
      timeoutErr.statusCode = 504;
      throw timeoutErr;
    }
    if (!err.statusCode) {
      err.statusCode = 502;
      err.message = `Tidak dapat terhubung ke AI service di ${env.aiServiceUrl}: ${err.message}`;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkAiHealth() {
  try {
    const data = await requestAi('/health', { method: 'GET' });
    return { reachable: true, ...data };
  } catch (err) {
    return { reachable: false, error: err.message };
  }
}

export async function callAiAnalyze(payload) {
  return requestAi('/agent/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function callAiCapitalPlan(payload) {
  return requestAi('/agent/capital-plan', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
