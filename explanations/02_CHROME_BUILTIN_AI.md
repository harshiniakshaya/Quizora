# Chrome Built-in AI (Gemini Nano) Technical Deep Dive

This document explains how Quizora interacts with Google Chrome's built-in on-device AI (**Gemini Nano**) via the W3C Prompt API (`LanguageModel` / `ai.languageModel`).

---

## 1. What is Chrome Built-in AI?

Chrome Built-in AI is an experimental browser technology introduced by Google Chrome that exposes an on-device Large Language Model (**Gemini Nano**) directly to Web Applications and Chrome Extensions via JavaScript.

Key benefits:
- **100% Privacy**: Passages and user data never leave the device.
- **Zero API Costs**: No cloud API keys (Gemini API, OpenAI) or remote server infrastructure needed.
- **Offline Capable**: Once Chrome downloads the Gemini Nano weights, inference runs without internet access.

---

## 2. Why Does On-Device Generation Take Time?

When generating 5 detailed MCQs, Gemini Nano produces ~400–500 tokens of JSON output (questions, 4 choices each, 0-3 index, explanation, and quote).

### Hardware Factors:
- **Local GPU/CPU Inference**: Unlike cloud APIs backed by massive A100/H100 GPU clusters, local AI runs on your personal computer's GPU or CPU.
- **Token Generation Speed**: On integrated graphics or laptop processors, Gemini Nano generates roughly **15 to 30 tokens per second**. Generating ~450 tokens takes approximately **15 to 25 seconds**.
- **Cold Start Warmup**: The first prompt after opening Chrome requires loading the ~1.5GB model weights from disk into GPU memory and initializing shaders.

---

## 3. Real-Time Token Streaming (`session.promptStreaming`)

To solve the feeling of a "stuck screen" during token generation, Quizora uses `session.promptStreaming(promptText)`.

### How Streaming Works:
1. `session.promptStreaming()` returns an asynchronous stream iterator (`AsyncIterable`).
2. As Gemini Nano generates each token chunk in C++, JavaScript receives the chunk in real-time.
3. Quizora updates the progress bar and displays a live character counter (`e.g., 250 characters streamed`) every few milliseconds.
4. The user sees active, continuous progress instead of waiting for a static loading indicator.

---

## 4. Model Download Management (`chrome://components`)

Quizora **does not** bundle or download model binaries manually. Chrome manages model files natively:
- Setting flags (`#prompt-api-for-gemini-nano`) enables the JavaScript API.
- Chrome's background service updater (**Optimization Guide On Device Model**) downloads the ~1.5GB model weights to disk.
- When `LanguageModel.create({ monitor })` is invoked, Chrome triggers any pending model downloads and reports progress via the `downloadprogress` event.
