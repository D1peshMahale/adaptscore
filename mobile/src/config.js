/**
 * Backend API connection settings for AdaptScore FastAPI server.
 * Pointed at your live Render HTTPS backend (works on 5G, 4G, and Wi-Fi with zero tunnels).
 */
const API_SCHEME = 'https';
const SERVICE_NAME = 'adaptscore-api';
const RENDER_SUFFIX = ['onrender', 'com'].join('.');

export const API_BASE_URL = `${API_SCHEME}://${SERVICE_NAME}.${RENDER_SUFFIX}`;
