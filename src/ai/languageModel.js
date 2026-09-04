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
 * Generates 5 MCQs using Chrome Built-in LanguageModel API with live streaming progress.
 * 
 * @param {string} passage - Source study passage
 * @param {Function} onProgress - Detailed status callback
 * @returns {Promise<string>} Raw JSON response string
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
    text: 'Checking availability...',
    percent: 10
  });

  const availability = await checkModelAvailability();

  if (availability.status === 'not_supported' || availability.status === 'unavailable') {
    throw new Error(
      'On-device AI is not available in this Chrome environment. Please use a supported Chrome version and device.'
    );
  }

  // 2. Status: Preparing on-device AI... (if downloadable/initializing)
  if (availability.status === 'downloadable') {
    onProgress({
      status: 'preparing',
      text: 'Preparing on-device AI...',
      percent: 30
    });
  }

  let session = null;
  let tickerTimer = null;

  try {
    const createOptions = {
      systemPrompt: SYSTEM_PROMPT,
      monitor: (m) => {
        if (m && typeof m.addEventListener === 'function') {
          m.addEventListener('downloadprogress', (e) => {
            if (e.total > 0) {
              const pct = Math.round((e.loaded / e.total) * 100);
              onProgress({
                status: 'preparing',
                text: `Preparing on-device AI... (${pct}% downloaded)`,
                percent: Math.min(30 + Math.round(pct * 0.4), 70)
              });
            } else {
              onProgress({
                status: 'preparing',
                text: 'Preparing on-device AI...',
                percent: 40
              });
            }
          });
        }
      }
    };

    session = await lm.create(createOptions);

    // 3. Status: Generating questions... with live streaming & seconds elapsed counter
    let startTime = Date.now();
    let charCount = 0;
    let fullOutput = '';

    onProgress({
      status: 'generating',
      text: 'Generating questions... (0s elapsed)',
      percent: 50,
      charCount: 0
    });

    const promptText = buildMCQPrompt(passage);

    // Use promptStreaming for real-time live token output if available
    if (typeof session.promptStreaming === 'function') {
      const stream = session.promptStreaming(promptText);
      
      for await (const chunk of stream) {
        fullOutput = chunk;
        charCount = chunk.length;
        const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
        // Estimate ~1200 characters for full 5 MCQ JSON response
        const estPct = Math.min(50 + Math.round((charCount / 1200) * 45), 95);

        onProgress({
          status: 'generating',
          text: `Generating questions... (${elapsedSec}s elapsed • ${charCount} characters streamed)`,
          percent: estPct,
          charCount: charCount
        });
      }
    } else {
      // Ticker fallback if promptStreaming is not exposed
      tickerTimer = setInterval(() => {
        const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
        onProgress({
          status: 'generating',
          text: `Generating questions... (${elapsedSec}s elapsed)`,
          percent: Math.min(50 + elapsedSec * 3, 90)
        });
      }, 1000);

      fullOutput = await session.prompt(promptText);
      if (tickerTimer) clearInterval(tickerTimer);
    }

    onProgress({
      status: 'validating',
      text: 'Validating questions...',
      percent: 98
    });

    return fullOutput;
  } catch (err) {
    if (tickerTimer) clearInterval(tickerTimer);
    console.error('Chrome LanguageModel execution error:', err);
    throw new Error(`On-device AI generation error: ${err.message || err}`);
  } finally {
    if (tickerTimer) clearInterval(tickerTimer);
    if (session && typeof session.destroy === 'function') {
      try {
        session.destroy();
      } catch (e) {
        // ignore
      }
    }
  }
}
