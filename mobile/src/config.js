/**
 * Backend API connection settings for AdaptScore FastAPI server.
 * Direct Wi-Fi LAN mode: instant (<15ms), zero tunnel drops, no throttling.
 * Both your PC and phone must be on the same Wi-Fi, with port 8000 allowed in Windows Firewall.
 * In Step 7 (Production), switch this to your permanent cloud domain (Render/Railway).
 */
const API_SCHEME = 'http';
const LAN_HOST = '10.252.225.123';
const API_PORT = 8000;

export const API_BASE_URL = `${API_SCHEME}://${LAN_HOST}:${API_PORT}`;
