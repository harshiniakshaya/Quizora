import React, { useState } from 'react';
import { Cpu, AlertCircle, RefreshCw, ShieldCheck, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

export default function ModelStatus({ status, progress, error, onRetry }) {
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);

  if (status === 'idle') {
    return (
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">100% On-Device Privacy</h3>
            <p className="text-xs text-slate-400 mt-0.5">Powered by Chrome's built-in LanguageModel / Gemini Nano. Zero remote server calls or API keys.</p>
          </div>
        </div>
      </div>
    );
  }

  if (['checking', 'preparing', 'generating', 'validating'].includes(status)) {
    return (
      <div className="bg-slate-900/90 border border-indigo-500/30 rounded-xl p-4 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
            <Cpu size={16} className="animate-spin text-indigo-400" />
            <span>{progress.text || 'Generating questions...'}</span>
          </span>
          {progress.percent && (
            <span className="text-xs font-mono font-bold text-indigo-300 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800/50">
              {progress.percent}%
            </span>
          )}
        </div>

        {/* Live Progress Bar */}
        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700/50">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-200 ease-out" 
            style={{ width: `${progress.percent || 40}%` }} 
          />
        </div>

        {/* Streaming Info Notice */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
          <span className="flex items-center gap-1">
            <Sparkles size={12} className="text-cyan-400" />
            <span>Chrome Gemini Nano on-device LLM active</span>
          </span>
          <span className="font-mono text-cyan-300">
            {progress.charCount ? `${progress.charCount} chars streamed` : 'Processing tokens...'}
          </span>
        </div>
      </div>
    );
  }

  if (['error', 'unavailable', 'not_supported'].includes(status)) {
    return (
      <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-rose-400 shrink-0 mt-0.5" size={20} />
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-rose-300">On-Device AI Status</h4>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {error || 'On-device AI is not available in this Chrome environment. Please use a supported Chrome version and device.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowTroubleshooting(!showTroubleshooting)}
          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium pt-1"
        >
          {showTroubleshooting ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>{showTroubleshooting ? 'Hide Chrome Requirements' : 'View Required Chrome Flags'}</span>
        </button>

        {showTroubleshooting && (
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs space-y-2 text-slate-300">
            <p className="font-bold text-cyan-400">Required Chrome Configuration:</p>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-300">
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://flags/#prompt-api-for-gemini-nano</code> and set to <strong>Enabled</strong>.</li>
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://flags/#optimization-guide-on-device-model</code> and set to <strong>Enabled BypassPerfRequirement</strong>.</li>
              <li>Relaunch Chrome completely.</li>
              <li>Go to <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://components</code> and click <strong>Check for update</strong> on <em>Optimization Guide On Device Model</em>.</li>
            </ol>
          </div>
        )}

        {onRetry && (
          <button
            onClick={onRetry}
            className="w-full py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all border border-slate-700"
          >
            <RefreshCw size={14} /> Retry On-Device AI
          </button>
        )}
      </div>
    );
  }

  return null;
}
