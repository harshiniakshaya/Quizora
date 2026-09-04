import { buildMCQPrompt, SYSTEM_PROMPT } from './prompts.js';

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
 * Pre-flight accessibility ping check.
 * Verifies if the physical 1.5GB Gemini Nano binary weights are loaded and responsive in Chrome.
 * 
 * @returns {Promise<{ accessible: boolean, reason?: string }>}
 */
export async function testModelAccessibility() {
  const lm = getLanguageModelApi();
  if (!lm) {
    return { accessible: false, reason: 'LanguageModel API is missing in this Chrome browser.' };
  }

  let session = null;
  try {
    session = await withTimeout(
      lm.create(),
      4000,
      'Session creation timed out. Model binary (~1.5GB) is missing or downloading.'
    );

    await withTimeout(
      session.prompt('Reply OK'),
      5000,
      'Model prompt ping timed out. Gemini Nano model file is not ready on disk.'
    );

    return { accessible: true };
  } catch (err) {
    return {
      accessible: false,
      reason: err.message || 'Gemini Nano model binary is not downloaded in chrome://components.'
    };
  } finally {
    if (session?.destroy) {
      try { session.destroy(); } catch (e) {}
    }
  }
}

/**
 * Explicitly triggers Chrome to download the ~1.5GB Gemini Nano binary weights with progress listener.
 * 
 * @param {Function} onProgress 
 * @returns {Promise<boolean>}
 */
export async function triggerModelDownload(onProgress = () => {}) {
  const lm = getLanguageModelApi();
  if (!lm) {
    throw new Error('Chrome LanguageModel API is missing in this browser.');
  }

  onProgress({
    step: 2,
    totalSteps: 4,
    percent: 10,
    status: 'downloading',
    stepName: 'Requesting Model Download',
    text: 'Requesting Chrome to download ~1.5GB Gemini Nano binary weights...'
  });

  let session = null;
  try {
    session = await lm.create({
      monitor: (m) => {
        if (m?.addEventListener) {
          m.addEventListener('downloadprogress', (e) => {
            const pct = e.total > 0 ? Math.round((e.loaded / e.total) * 100) : 50;
            const loadedMb = (e.loaded / 1024 / 1024).toFixed(1);
            const totalMb = e.total > 0 ? (e.total / 1024 / 1024).toFixed(1) : '?';
            onProgress({
              step: 2,
              totalSteps: 4,
              percent: Math.min(10 + Math.round(pct * 0.85), 95),
              status: 'downloading',
              stepName: 'Downloading Gemini Nano Weights',
              text: `Downloading Chrome Gemini Nano weights: ${pct}% (${loadedMb}MB / ${totalMb}MB)`
            });
          });
        }
      }
    });

    onProgress({
      step: 4,
      totalSteps: 4,
      percent: 100,
      status: 'complete',
      stepName: 'Download Complete',
      text: 'Gemini Nano binary successfully downloaded and ready on device!'
    });

    return true;
  } catch (err) {
    throw new Error(`Download failed: ${err.message || err}`);
  } finally {
    if (session?.destroy) {
      try { session.destroy(); } catch (e) {}
    }
  }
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
      correctAnswer: "Inside any nested function or loop",
      explanation: "Hooks must always be called at the top level of React function components or custom hooks to preserve state call order.",
      difficulty: "hard",
      source: "Hooks must only be called at the top level of React functions, never inside loops, conditions, or nested functions."
    }
  ]);
}

/**
 * Generates 5 MCQs using Chrome Built-in LanguageModel API with pre-flight accessibility test.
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

  // Step 1: Deep Accessibility Check (Ping Test)
  onProgress({
    step: 1,
    totalSteps: 4,
    percent: 15,
    status: 'checking',
    stepName: 'Step 1 of 4: Accessibility Check',
    text: 'Testing if Chrome Gemini Nano model weights (~1.5GB) are loaded in memory...'
  });

  const pingResult = await testModelAccessibility();
  
  if (!pingResult.accessible) {
    throw new Error(
      `Chrome Gemini Nano is not accessible on local hardware: ${pingResult.reason}. Please check chrome://components for 'Optimization Guide On Device Model'.`
    );
  }

  // Step 2: Session Initialization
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
    session = await withTimeout(
      lm.create({ systemPrompt: SYSTEM_PROMPT }),
      10000,
      'Model session creation timed out (10s).'
    );

    // Step 3: Prompting Gemini Nano
    let secondsElapsed = 0;
    onProgress({
      step: 3,
      totalSteps: 4,
      percent: 75,
      status: 'generating',
      stepName: 'Step 3 of 4: Prompting Gemini Nano',
      text: 'Sending prompt to Chrome local LanguageModel (0s)...'
    });

    tickerTimer = setInterval(() => {
      secondsElapsed += 1;
      onProgress({
        step: 3,
        totalSteps: 4,
        percent: Math.min(75 + Math.round((secondsElapsed / 15) * 20), 95),
        status: 'generating',
        stepName: 'Step 3 of 4: Gemini Nano Generating MCQs',
        text: `On-device Gemini Nano model inferencing... (${secondsElapsed}s elapsed)`
      });
    }, 1000);

    const promptText = buildMCQPrompt(passage);
    
    // 15 second timeout on prompt execution
    const rawResult = await withTimeout(
      session.prompt(promptText),
      15000,
      'Gemini Nano inference timed out (15s). Chrome on-device model took too long to respond.'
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
