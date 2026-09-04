import React, { useState, useEffect } from 'react';
import { SAMPLE_PASSAGE } from './data/sampleContent.js';
import { generateMCQsWithLocalAI, checkModelAvailability } from './ai/languageModel.js';
import { validateQuizResponse } from './validation/quizValidator.js';
import ModelStatus from './components/ModelStatus.jsx';
import Quiz from './components/Quiz.jsx';
import { Sparkles, BookOpen, ShieldCheck, ChevronDown, ChevronUp, Cpu, Terminal, AlertCircle, FileText, Layers } from 'lucide-react';

export default function SidePanel() {
  const [modelStatus, setModelStatus] = useState('idle');
  const [progress, setProgress] = useState({ text: '' });
  const [errorMessage, setErrorMessage] = useState('');
  const [questions, setQuestions] = useState([]);
  const [showPassage, setShowPassage] = useState(true);

  // Debugging Stream Inspector State
  const [debugData, setDebugData] = useState({
    promptSent: '',
    accumulatedResponse: '',
    chunkCount: 0,
    lastChunk: '',
    charCount: 0,
    validationError: ''
  });

  useEffect(() => {
    async function initCheck() {
      const avail = await checkModelAvailability();
      if (avail.status === 'not_supported' || avail.status === 'unavailable') {
        setModelStatus(avail.status);
        setErrorMessage(avail.message);
      }
    }
    initCheck();
  }, []);

  const handleGenerateMCQs = async () => {
    setErrorMessage('');
    setQuestions([]);
    setModelStatus('checking');
    setProgress({ text: 'Checking on-device AI...' });
    setDebugData({ promptSent: '', accumulatedResponse: '', chunkCount: 0, lastChunk: '', charCount: 0, validationError: '' });

    try {
      const { promptText, rawOutput, chunkCount } = await generateMCQsWithLocalAI(SAMPLE_PASSAGE.content, (prog) => {
        setProgress(prog);
        if (prog.status) setModelStatus(prog.status);
        
        // Accumulate and update live streaming debug view
        if (prog.rawOutput || prog.promptText) {
          setDebugData(prev => ({
            ...prev,
            promptSent: prog.promptText || prev.promptSent,
            accumulatedResponse: prog.rawOutput || prev.accumulatedResponse,
            chunkCount: prog.chunkCount || prev.chunkCount,
            lastChunk: prog.lastChunk || prev.lastChunk,
            charCount: prog.rawOutput ? prog.rawOutput.length : prev.charCount
          }));
        }
      });

      // Stream completely finished! Set final accumulated response
      setDebugData(prev => ({
        ...prev,
        promptSent: promptText,
        accumulatedResponse: rawOutput,
        chunkCount: chunkCount || prev.chunkCount,
        charCount: rawOutput ? rawOutput.length : 0,
        validationError: ''
      }));

      // Parse and validate ONLY after stream finishes completely
      const validation = validateQuizResponse(rawOutput);

      if (!validation.valid) {
        setDebugData(prev => ({
          ...prev,
          validationError: validation.error
        }));
        throw new Error(validation.error);
      }

      setQuestions(validation.data);
      setModelStatus('ready');
      setShowPassage(false);
    } catch (err) {
      console.error('Quiz Generation Error:', err);
      setModelStatus('error');
      const cleanMsg = err.message === 'API_UNAVAILABLE' 
        ? 'On-device AI is unavailable in this Chrome environment. Please use a supported Chrome version and device.'
        : err.message || 'On-device AI generation failed.';
      setErrorMessage(cleanMsg);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 flex flex-col gap-3">
      {/* Header */}
      <header className="pb-2 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 text-cyan-400">
            <Sparkles size={18} />
          </div>
          <div>
            <h1 className="text-base font-extrabold bg-gradient-to-r from-white via-cyan-100 to-indigo-200 bg-clip-text text-transparent">
              Quizora [STREAM DEBUG]
            </h1>
            <p className="text-[11px] text-amber-400 font-medium flex items-center gap-1">
              <Terminal size={12} /> Accumulating Stream Chunks
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
          <ShieldCheck size={12} />
          <span>On-Device</span>
        </span>
      </header>

      {/* Main Body */}
      <main className="flex-1 space-y-3">
        {/* Sample Passage Viewer */}
        <section className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <button 
            onClick={() => setShowPassage(!showPassage)}
            className="w-full p-3 flex items-center justify-between text-left hover:bg-slate-850 transition-all"
          >
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen size={16} className="text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">{SAMPLE_PASSAGE.topic}</span>
                <h2 className="text-xs font-bold text-slate-100 truncate">{SAMPLE_PASSAGE.title}</h2>
              </div>
            </div>
            {showPassage ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
          </button>

          {showPassage && (
            <div className="p-3 pt-0 text-xs text-slate-300 border-t border-slate-800/80 mt-1 leading-relaxed max-h-48 overflow-y-auto">
              <p className="whitespace-pre-line text-slate-300/90">{SAMPLE_PASSAGE.content}</p>
            </div>
          )}
        </section>

        {/* Model Status Indicator */}
        <ModelStatus
          status={modelStatus}
          progress={progress}
          error={errorMessage}
          onRetry={handleGenerateMCQs}
        />

        {/* Action Button */}
        {questions.length === 0 && !['generating', 'checking', 'preparing'].includes(modelStatus) && (
          <button
            onClick={handleGenerateMCQs}
            className="w-full py-3 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-indigo-950 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99]"
          >
            <Cpu size={16} />
            <span>Generate MCQs (Stream Accumulator)</span>
          </button>
        )}

        {/* Debug Stream Inspector Card */}
        {(debugData.promptSent || debugData.accumulatedResponse || debugData.validationError) && (
          <section className="bg-slate-900 border border-indigo-500/40 rounded-xl p-3 shadow-md space-y-3 font-mono text-[11px]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-cyan-400 flex items-center gap-1.5">
                <Layers size={14} /> Stream Inspector ({debugData.chunkCount} chunks)
              </span>
              <span className="text-[10px] text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800/60 font-bold">
                Total Length: {debugData.charCount} chars
              </span>
            </div>

            {/* Validation Error if any */}
            {debugData.validationError && (
              <div className="bg-rose-950/60 border border-rose-500/50 p-2.5 rounded-lg text-rose-200 space-y-1">
                <span className="font-bold flex items-center gap-1 text-rose-400">
                  <AlertCircle size={13} /> Validation / Parsing Error:
                </span>
                <p className="text-[11px] leading-relaxed">{debugData.validationError}</p>
              </div>
            )}

            {/* Latest Chunk Received */}
            {debugData.lastChunk && (
              <div className="space-y-1">
                <span className="text-slate-400 font-bold flex items-center gap-1 text-[10px]">
                  <Terminal size={11} className="text-amber-400" /> Latest Chunk #{debugData.chunkCount} ({debugData.lastChunk.length} chars):
                </span>
                <pre className="bg-slate-950 p-2 rounded border border-slate-800 text-amber-300 max-h-20 overflow-y-auto whitespace-pre-wrap break-all leading-snug text-[10px]">
                  {debugData.lastChunk}
                </pre>
              </div>
            )}

            {/* Final Accumulated Response */}
            {debugData.accumulatedResponse && (
              <div className="space-y-1">
                <span className="text-slate-400 font-bold flex items-center gap-1">
                  <Terminal size={12} className="text-emerald-400" /> Complete Accumulated Response ({debugData.charCount} chars):
                </span>
                <pre className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/90 text-emerald-300 max-h-64 overflow-y-auto whitespace-pre-wrap break-all leading-snug">
                  {debugData.accumulatedResponse}
                </pre>
              </div>
            )}

            {/* Exact Prompt Sent */}
            {debugData.promptSent && (
              <div className="space-y-1 pt-1 border-t border-slate-800/60">
                <span className="text-slate-400 font-bold flex items-center gap-1">
                  <FileText size={12} className="text-indigo-400" /> Exact Prompt Sent:
                </span>
                <pre className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/90 text-slate-300 max-h-28 overflow-y-auto whitespace-pre-wrap break-all leading-snug text-[10px]">
                  {debugData.promptSent}
                </pre>
              </div>
            )}
          </section>
        )}

        {/* Active Quiz View */}
        {questions.length > 0 && modelStatus === 'ready' && (
          <Quiz questions={questions} onGenerateAgain={handleGenerateMCQs} />
        )}
      </main>

      {/* Footer */}
      <footer className="pt-2 border-t border-slate-900 text-center">
        <p className="text-[10px] text-slate-500 font-medium">
          Quizora Phase 1 MVP • Stream Accumulator Active
        </p>
      </footer>
    </div>
  );
}
