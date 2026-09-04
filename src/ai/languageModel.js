import { buildMCQPrompt, SYSTEM_PROMPT } from './prompts.js';

/**
 * Detects Chrome's built-in LanguageModel / Prompt API in global scope.
 * Supports standard `ai.languageModel` or `LanguageModel` per Chrome Built-in AI specification.
 */
function getLanguageModelApi() {
  if (typeof LanguageModel !== 'undefined') return LanguageModel;
  if (typeof self !== 'undefined' && self.ai?.languageModel) return self.ai.languageModel;
  if (typeof window !== 'undefined' && window.ai?.languageModel) return window.ai.languageModel;
  return null;
}

/**
 * Checks Chrome Built-in LanguageModel availability state before generation.
 * 
 * Returns normalized status object:
 * - status: 'available' | 'downloadable' | 'unavailable' | 'not_supported'
 * - message: Human-readable diagnostic description
 */
export async function checkModelAvailability() {
  const lm = getLanguageModelApi();

  if (!lm) {
    return {
      status: 'not_supported',
      rawStatus: 'missing_api',
      message: 'On-device AI is not available in this Chrome environment. Please use a supported Chrome version and device.'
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
    } else if (rawStatus === 'downloading' || rawStatus === 'after-download' || rawStatus === 'downloadable') {
      normalized = 'downloadable';
    } else {
      normalized = 'unavailable';
    }

    return {
      status: normalized,
      rawStatus: String(rawStatus),
      message: normalized === 'available' 
        ? 'Chrome Gemini Nano is ready on device.'
        : normalized === 'downloadable'
        ? 'Preparing on-device AI... Chrome is downloading the Gemini Nano model.'
        : 'On-device AI is not available in this Chrome environment. Please use a supported Chrome version and device.'
    };
  } catch (err) {
    return {
      status: 'unavailable',
      rawStatus: 'exception',
      message: `Failed to check on-device AI availability: ${err.message || err}`
    };
  }
}

/**
 * Generates 5 MCQs using Chrome Built-in LanguageModel API (Gemini Nano) on-device.
 * 
 * @param {string} passage - Source study passage
 * @param {Function} onProgress - Status callback: ({ status, text })
 * @returns {Promise<string>} Raw JSON response string from Chrome Gemini Nano
 */
export async function generateMCQsWithLocalAI(passage, onProgress = () => {}) {
  const lm = getLanguageModelApi();

  if (!lm) {
    throw new Error(
      'On-device AI is not available in this Chrome environment. Please use a supported Chrome version and device.'
    );
  }

  // 1. Status: Checking availability...
  onProgress({
    status: 'checking',
    text: 'Checking availability...'
  });

  const availability = await checkModelAvailability();

  if (availability.status === 'not_supported' || availability.status === 'unavailable') {
    throw new Error(
      'On-device AI is not available in this Chrome environment. Please use a supported Chrome version and device.'
    );
  }

  // 2. Status: Preparing on-device AI... (if model needs downloading/initialization)
  if (availability.status === 'downloadable') {
    onProgress({
      status: 'preparing',
      text: 'Preparing on-device AI...'
    });
  }

  let session = null;
  try {
    const createOptions = {
      systemPrompt: SYSTEM_PROMPT
    };

    // Monitor Chrome's native model preparation/downloading process
    createOptions.monitor = (m) => {
      if (m && typeof m.addEventListener === 'function') {
        m.addEventListener('downloadprogress', (e) => {
          if (e.total > 0) {
            const pct = Math.round((e.loaded / e.total) * 100);
            onProgress({
              status: 'preparing',
              text: `Preparing on-device AI... (${pct}% downloaded)`
            });
          } else {
            onProgress({
              status: 'preparing',
              text: 'Preparing on-device AI...'
            });
          }
        });
      }
    };

    // Create session managed natively by Chrome
    session = await lm.create(createOptions);

    // 3. Status: Generating questions...
    onProgress({
      status: 'generating',
      text: 'Generating questions...'
    });

    const promptText = buildMCQPrompt(passage);
    const rawResult = await session.prompt(promptText);

    return rawResult;
  } catch (err) {
    console.error('Chrome LanguageModel execution error:', err);
    throw new Error(`On-device AI generation error: ${err.message || err}`);
  } finally {
    if (session && typeof session.destroy === 'function') {
      try {
        session.destroy();
      } catch (e) {
        // ignore
      }
    }
  }
}
