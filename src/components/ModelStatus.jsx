import React, { useState } from 'react';
import { Cpu, AlertCircle, RefreshCw, ShieldCheck, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';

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

  // Active status states: checking, preparing, ready_status, generating
  if (['checking', 'preparing', 'ready_status', 'generating'].includes(status)) {
    const isReadyState = status === 'ready_status';

    return (
      <div className="bg-slate-900/90 border border-indigo-500/30 rounded-xl p-4 shadow-md space-y-2.5">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
          {isReadyState ? (
            <CheckCircle2 size={16} className="text-emerald-400" />
          ) : (
            <Cpu size={16} className="animate-spin text-indigo-400" />
          )}
          <span>{progress.text || 'Processing on-device AI...'}</span>
        </div>

        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
          <div 
            className={`h-full bg-gradient-to-r ${isReadyState ? 'from-emerald-500 to-teal-400' : 'from-indigo-500 to-cyan-400 animate-pulse'}`} 
            style={{ width: '100%' }} 
          />
        </div>
      </div>
    );
  }

  // Error states: error, unavailable, not_supported
  if (['error', 'unavailable', 'not_supported'].includes(status)) {
    return (
      <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-rose-400 shrink-0 mt-0.5" size={20} />
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-rose-300">On-Device AI Error</h4>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {error || 'On-device AI is unavailable in this Chrome environment. Please use a supported Chrome version and device.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowTroubleshooting(!showTroubleshooting)}
          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium pt-1"
        >
          {showTroubleshooting ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>{showTroubleshooting ? 'Hide Setup Guide' : 'View Required Chrome Flags'}</span>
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
