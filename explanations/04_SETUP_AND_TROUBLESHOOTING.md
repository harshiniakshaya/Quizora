# Developer Setup & Troubleshooting Guide

This guide explains how to enable Chrome Gemini Nano flags, build the extension, and verify on-device AI execution.

---

## 🛠️ 1. Enabling Chrome Flags

To run Chrome built-in AI locally:

1. Open Chrome (Version 127+ Dev/Canary/Stable).
2. Go to `chrome://flags/#prompt-api-for-gemini-nano` and select **Enabled**.
3. Go to `chrome://flags/#optimization-guide-on-device-model` and select **Enabled BypassPerfRequirement**.
4. Relaunch Chrome completely.
5. Go to `chrome://components`, scroll to **Optimization Guide On Device Model**, and click **Check for update**.

---

## 📦 2. Building & Loading Extension

```bash
# Install node dependencies
npm install

# Build static bundle into dist/
npm run build
```

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** in the top right.
3. Click **Load unpacked** and select `Quizora/dist`.
4. Open the Chrome Side Panel and choose **Quizora**.

---

## 🔍 3. Verifying On-Device Execution

1. **Network Tab Test**:
   - Open Chrome DevTools (`F12`), switch to **Network**.
   - Click **Generate MCQs**.
   - Notice **0 network requests** are made.

2. **Offline Mode Test**:
   - Disconnect Wi-Fi and Ethernet.
   - Click **Generate MCQs**.
   - Questions generate offline locally.
