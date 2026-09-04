# Quizora Architecture Overview

Quizora is a privacy-first Chrome Extension that generates Multiple Choice Questions (MCQs) from technical study passages using Chrome's built-in on-device AI (**Gemini Nano**).

## 🚀 Key Architectural Principles

1. **Zero External API Calls**: The extension uses no remote LLM APIs (no Gemini API keys, OpenAI, or cloud endpoints). All AI inference runs locally inside Chrome.
2. **Chrome Extension Manifest V3 & Side Panel API**: The primary user interface is built as a Chrome Side Panel using React 19 and Vite.
3. **Strict Structured JSON Schema**: Gemini Nano is prompted to return predictable machine-readable JSON containing 5 questions with options, answer indices, explanations, and quotes.

---

## 📁 Repository Structure

```
Quizora/
├── manifest.json                  # Extension Manifest V3 configuration
├── package.json                   # React, Vite, and UI dependencies
├── vite.config.js                 # Vite build & bundle script
├── index.html                     # HTML container for Chrome Side Panel
├── explanations/                  # English documentation explaining the AI pipeline
│   ├── 01_ARCHITECTURE.md         # High-level architecture (this file)
│   ├── 02_CHROME_BUILTIN_AI.md    # Detailed Chrome LanguageModel / Gemini Nano guide
│   ├── 03_PROMPT_ENGINEERING_AND_SCHEMA.md # Prompt templates & JSON validation
│   └── 04_SETUP_AND_TROUBLESHOOTING.md    # Setup guide & troubleshooting
├── src/
│   ├── ai/
│   │   ├── languageModel.js       # Chrome LanguageModel API integration & streaming
│   │   ├── prompts.js             # System & user prompt templates
│   │   └── schema.js              # JSON Schema definitions
│   ├── components/
│   │   ├── Quiz.jsx               # Score tracking & quiz container
│   │   ├── QuestionCard.jsx       # MCQ card with option submission & feedback
│   │   └── ModelStatus.jsx        # Real-time progress bar & streaming indicator
│   ├── data/
│   │   └── sampleContent.js       # Hardcoded React Hooks study passage
│   ├── validation/
│   │   └── quizValidator.js       # JSON cleaning, parsing & schema validation
│   ├── SidePanel.jsx              # Main Side Panel container view
│   ├── main.jsx                   # React DOM entry point
│   └── index.css                  # Tailwind CSS styling & animations
```

---

## 🔄 End-to-End Execution Flow

```
[ User Clicks "Generate MCQs" ]
              │
              ▼
[ 1. Check Chrome AI Availability ] ──> (LanguageModel.availability())
              │
              ▼
[ 2. Allocate Model Session ] ────────> (LanguageModel.create())
              │
              ▼
[ 3. Stream Token Inference ] ────────> (session.promptStreaming())
              │                         (Real-time progress updates)
              ▼
[ 4. Clean & Validate JSON ] ─────────> (quizValidator.js)
              │
              ▼
[ 5. Render 5 Interactive MCQ Cards ]
```
