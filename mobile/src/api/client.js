import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

const CACHE_TOPICS_KEY = 'adaptscore_cache_topics_v1';
const REQUEST_TIMEOUT_MS = 60000;
const MAX_RETRIES = 2;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(path, options = {}) {
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        signal: controller.signal,
        ...options,
      });

      if (!res.ok) {
        const text = await res.text();
        const isTransient = res.status === 502 || res.status === 503 || res.status === 504;
        if (isTransient && attempt < MAX_RETRIES) {
          await sleep(600 * (attempt + 1));
          continue;
        }
        throw new Error(`API ${res.status}: ${text}`);
      }

      return await res.json();
    } catch (err) {
      const msg = String(err?.message || '');
      const isTimeout = err.name === 'AbortError' || msg.toLowerCase().includes('canceled');
      lastError = isTimeout
        ? new Error(`Cannot reach ${API_BASE_URL} (request timed out). Your phone cannot reach this PC IP on 5G/hotspot.`)
        : err;
      const isApiClientError = String(lastError.message || '').startsWith('API 4');
      if (!isApiClientError && attempt < MAX_RETRIES) {
        await sleep(600 * (attempt + 1));
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error('Network request failed');
}

export async function checkHealth() {
  return request('/health');
}

export async function getTopics() {
  try {
    const data = await request('/topics');
    await AsyncStorage.setItem(CACHE_TOPICS_KEY, JSON.stringify(data));
    return { topics: data, fromCache: false };
  } catch (err) {
    const cached = await AsyncStorage.getItem(CACHE_TOPICS_KEY);
    if (cached) {
      return { topics: JSON.parse(cached), fromCache: true };
    }
    throw err;
  }
}

export async function getNextLesson(userId, topicId) {
  return request(`/lesson/next?user_id=${encodeURIComponent(userId)}&topic_id=${topicId}`);
}

export async function startTest(userId, topicId, count = 10) {
  return request('/test/start', {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, topic_id: topicId, count }),
  });
}

export async function submitAttempt(payload) {
  return request('/attempt/submit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function evaluateGate(userId, topicId, sessionId) {
  return request('/gate/evaluate', {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, topic_id: topicId, session_id: sessionId }),
  });
}

export async function getDueRevisions(userId) {
  return request(`/revision/due?user_id=${encodeURIComponent(userId)}`);
}
