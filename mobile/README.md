# AdaptScore Mobile App (Step 4 — React Native / Expo)

Android-first mobile app for **`AdaptScore: IBPS & SBI Prep`**, connected directly to your FastAPI Mastery-Gate backend with local offline caching.

## Run on Your Real Android Phone (2 Minutes)

1. Install the free **Expo Go** app from the Google Play Store on your Android phone.
2. Start the FastAPI backend so your phone on the same Wi-Fi can reach it:
```powershell
cd "D:\Projects\AdaptScore IBPS & SBI Prep\backend"
.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
3. Find your Windows PC Wi-Fi IPv4 address (`ipconfig`) and put it in `mobile/src/config.js` (`LAN_PC_IP`).
4. Install mobile dependencies and start Expo:
```powershell
cd "D:\Projects\AdaptScore IBPS & SBI Prep\mobile"
npm install
npx expo start
```
5. Scan the QR code with **Expo Go** on your Android phone.
