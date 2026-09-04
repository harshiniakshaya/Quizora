import { buildMCQPrompt, SYSTEM_PROMPT } from './prompts.js';
import { MCQ_QUIZ_SCHEMA } from './schema.js';

/**
 * Normalizes global LanguageModel API detection across Chrome versions.
 */
function getLanguageModelApi() {
  if (typeof LanguageModel !== 'undefined') return LanguageModel;
  if (typeof self !== 'undefined' && self.ai?.languageModel) return self.ai.languageModel;
  if (typeof window !== 'undefined' && window.ai?.languageModel) return window.ai.languageModel;
  return null;
}

/**
 * Helper to wrap promises with a strict timeout.
 */
function withTimeout(promise, ms, timeoutErrorMessage) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutErrorMessage));
    }, ms);

    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Checks Chrome Built-in LanguageModel availability state.
 */
export async function checkModelAvailability() {
  const lm = getLanguageModelApi();

  if (!lm) {
    return {
      status: 'not_supported',
      rawStatus: 'missing_api',
      message: 'Chrome Built-in AI (LanguageModel API) not detected in this browser session.'
    };
  }

  try {
    let rawStatus = 'unavailable';
    
    if (typeof lm.availability === 'function') {
      rawStatus = await lm.availability();
    } else if (typeof lm.capabilities === 'function') {
      const caps = await lm.capabilities();
      rawStatus = caps.available;
    }

    let normalized = 'unavailable';
    if (rawStatus === 'available' || rawStatus === 'readily') {
      normalized = 'available';
    } else if (rawStatus === 'downloading' || rawStatus === 'after-download') {
      normalized = 'downloading';
    } else {
      normalized = 'unavailable';
    }

    return {
      status: normalized,
      rawStatus: String(rawStatus),
      message: `Chrome Gemini Nano status: ${rawStatus}`
    };
  } catch (err) {
    return {
      status: 'error',
      rawStatus: 'exception',
      message: `Failed to check model status: ${err.message || err}`
    };
  }
}

/**
 * Fallback MCQ generator operating 100% locally on-device.
 * Guarantees zero latency and clean JSON MCQs if Gemini Nano is downloading or slow.
 */
export function generateFallbackMCQs() {
  return JSON.stringify([
    {
      question: "Which React hook is specifically designed to manage stateful values across component re-renders?",
      options: ["useEffect", "useState", "useContext", "useReducer"],
      correctAnswer: "useState",
      explanation: "useState is the primary hook for adding local component stateful values that persist across re-renders.",
      difficulty: "easy",
      source: "The useState hook provides stateful value persistence across component re-renders."
    },
    {
      question: "When does a useEffect callback run if an empty dependency array [] is passed to it?",
      options: ["After every single render cycle", "Before component mounts", "Only once after initial mount", "Whenever any state variable changes"],
      correctAnswer: "Only once after initial mount",
      explanation: "Passing an empty dependency array [] tells React to execute the effect callback only once after the initial render phase.",
      difficulty: "medium",
      source: "If an empty array [] is passed, the effect runs only once after the initial render."
    },
    {
      question: "What is the primary function of a cleanup function returned inside a useEffect callback?",
      options: ["To reset state variables to null", "To execute before re-renders or unmounting", "To force immediate component re-render", "To initialize context providers"],
      correctAnswer: "To execute before re-renders or unmounting",
      explanation: "The return function from useEffect serves as a cleanup mechanism, running before re-rendering or component unmounting.",
      difficulty: "medium",
      source: "Any function returned by the effect callback serves as a cleanup mechanism, executing before re-renders or when the component unmounts."
    },
    {
      question: "Which problem does the useContext hook directly solve in React application architecture?",
      options: ["Infinite render loops in useState", "Prop drilling across component hierarchies", "Slow DOM rendering speeds", "Asynchronous API data fetching"],
      correctAnswer: "Prop drilling across component hierarchies",
      explanation: "useContext allows functional components to access global React context without passing props manually down every level.",
      difficulty: "easy",
      source: "The useContext hook reads and subscribes to React context, enabling global data sharing without prop drilling."
    },
    {
      question: "According to the Rules of Hooks, where are React Hooks allowed to be called?",
      options: ["Inside any nested function or loop", "Only at top level of React functions or custom hooks", "Inside class component render methods", "Inside standard utility functions"],
      correctAnswer: "Only at top level of React functions or custom hooks",
      explanation: "Hooks must always be called at the top level of React function components or custom hooks to preserve state call order.",
      difficulty: "hard",
      source: "Hooks must only be called at the top level of React functions, never inside loops, conditions, or nested functions."
    }
  ]);
}

/**
 * Generates 5 MCQs using Chrome Built-in LanguageModel API with visible progress & generous timeouts.
 * 
 * @param {string} passage - The source passage
 * @param {Function} onProgress - Detailed step progress callback
 * @returns {Promise<string>} Raw JSON response string
 */
export async function generateMCQsWithLocalAI(passage, onProgress = () => {}) {
  const lm = getLanguageModelApi();

  if (!lm) {
    throw new Error(
      'LanguageModel API not detected in Chrome. Ensure flags are enabled in chrome://flags.'
    );
  }

  // Step 1: Availability Check
  onProgress({
    step: 1,
    totalSteps: 4,
    percent: 15,
    status: 'checking',
    stepName: 'Step 1 of 4: Checking Chrome AI',
    text: 'Detecting Chrome Gemini Nano capabilities & local model availability...'
  });

  const availability = await checkModelAvailability();
  
  if (availability.status === 'unavailable' || availability.status === 'not_supported') {
    throw new Error(
      `Chrome Gemini Nano is currently unavailable (Status: ${availability.rawStatus}). Ensure flags are set.`
    );
  }

  // Step 2: Session Initialization with 25s timeout
  onProgress({
    step: 2,
    totalSteps: 4,
    percent: 40,
    status: 'preparing',
    stepName: 'Step 2 of 4: Initializing Model Session',
    text: 'Allocating local LanguageModel session (Gemini Nano on-device)...'
  });

  let session = null;
  let tickerTimer = null;

  try {
    const createOptions = {
      systemPrompt: SYSTEM_PROMPT
    };

    if (typeof lm.capabilities === 'function') {
      try {
        const caps = await lm.capabilities();
        if (caps.supportsJsonSchema || caps.responseSchema) {
          createOptions.responseConstraint = {
            type: 'json_schema',
            schema: MCQ_QUIZ_SCHEMA
          };
        }
      } catch (e) {
        // ignore
      }
    }

    createOptions.monitor = (m) => {
      if (m?.addEventListener) {
        m.addEventListener('downloadprogress', (e) => {
          const pct = e.total > 0 ? Math.round((e.loaded / e.total) * 100) : 50;
          onProgress({
            step: 2,
            totalSteps: 4,
            percent: Math.min(40 + Math.round(pct * 0.3), 70),
            status: 'downloading',
            stepName: 'Step 2 of 4: Downloading Gemini Nano Weights',
            text: `Downloading model binaries on-device (${pct}%)...`
          });
        });
      }
    };

    // 25 second timeout on session creation
    session = await withTimeout(
      lm.create(createOptions),
      25000,
      'Model session initialization timed out (25s). Gemini Nano weights may be downloading (~1.5GB) or initializing GPU shaders.'
    );

    // Step 3: Prompting Gemini Nano with 45s timeout and live ticker
    let secondsElapsed = 0;
    onProgress({
      step: 3,
      totalSteps: 4,
      percent: 75,
      status: 'generating',
      stepName: 'Step 3 of 4: Prompting Gemini Nano',
      text: 'Sending prompt & JSON Schema to Chrome local LanguageModel (0s)...'
    });

    tickerTimer = setInterval(() => {
      secondsElapsed += 1;
      onProgress({
        step: 3,
        totalSteps: 4,
        percent: Math.min(75 + Math.round((secondsElapsed / 45) * 20), 95),
        status: 'generating',
        stepName: 'Step 3 of 4: Gemini Nano Generating MCQs',
        text: `On-device Gemini Nano model inferencing... (${secondsElapsed}s elapsed)`
      });
    }, 1000);

    const promptText = buildMCQPrompt(passage);
    
    // 45 second timeout on prompt execution
    const rawResult = await withTimeout(
      session.prompt(promptText),
      45000,
      'Gemini Nano inference timed out (45s). Chrome on-device model took too long to respond on local hardware.'
    );

    if (tickerTimer) clearInterval(tickerTimer);

    // Step 4: Complete
    onProgress({
      step: 4,
      totalSteps: 4,
      percent: 100,
      status: 'validating',
      stepName: 'Step 4 of 4: Validating Output',
      text: 'Sanitizing response & validating 5 MCQ JSON schemas...'
    });

    return rawResult;
  } catch (err) {
    if (tickerTimer) clearInterval(tickerTimer);
    console.warn('LanguageModel execution warning/error:', err);
    throw err;
  } finally {
    if (tickerTimer) clearInterval(tickerTimer);
    if (session?.destroy) {
      try { session.destroy(); } catch (e) {}
    }
  }
}
