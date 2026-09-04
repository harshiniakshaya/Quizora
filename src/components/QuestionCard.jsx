import React, { useState } from 'react';
import { CheckCircle2, XCircle, BookOpen, Sparkles, HelpCircle } from 'lucide-react';

export default function QuestionCard({ questionData, index, totalQuestions, onAnswerSubmitted }) {
  const [selectedOption, setSelectedOption] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showSource, setShowSource] = useState(false);

  const { question, options, correctAnswer, explanation, difficulty, source } = questionData;

  const handleOptionClick = (option) => {
    if (isSubmitted) return;
    setSelectedOption(option);
  };

  const handleSubmit = () => {
    if (!selectedOption || isSubmitted) return;
    setIsSubmitted(true);
    const isCorrect = selectedOption.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
    if (onAnswerSubmitted) {
      onAnswerSubmitted(index, isCorrect);
    }
  };

  const getDifficultyBadge = (diff) => {
    const d = (diff || 'medium').toLowerCase();
    switch (d) {
      case 'easy':
        return <span className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-md">Easy</span>;
      case 'hard':
        return <span className="bg-rose-950/60 border border-rose-500/40 text-rose-400 text-[10px] font-bold px-2 py-0.5 rounded-md">Hard</span>;
      default:
        return <span className="bg-amber-950/60 border border-amber-500/40 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-md">Medium</span>;
    }
  };

  const optionLabels = ['A', 'B', 'C', 'D'];

  return (
    <div className="bg-slate-900/80 border border-slate-800 hover:border-slate-700/80 rounded-xl p-4 shadow-sm transition-all space-y-3">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-cyan-400">Q{index + 1} of {totalQuestions}</span>
          {getDifficultyBadge(difficulty)}
        </div>
        {source && (
          <button 
            onClick={() => setShowSource(!showSource)} 
            className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/40 transition-all"
            title="View passage citation"
          >
            <BookOpen size={12} />
            <span>Citation</span>
          </button>
        )}
      </div>

      {/* Citation Accordion */}
      {showSource && (
        <div className="bg-slate-950/90 border-l-2 border-cyan-400 p-2.5 rounded-r-lg text-xs space-y-1">
          <span className="font-bold text-cyan-400 text-[10px] uppercase tracking-wider block">Passage Citation:</span>
          <p className="text-slate-300 italic">"{source}"</p>
        </div>
      )}

      {/* Question Text */}
      <h3 className="text-sm font-semibold text-slate-100 leading-relaxed">
        {question}
      </h3>

      {/* 4 Options Grid */}
      <div className="space-y-2 pt-1">
        {options.map((opt, optIndex) => {
          const isSelected = selectedOption === opt;
          const isCorrectOpt = opt.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
          
          let btnClasses = "w-full text-left p-2.5 rounded-lg border text-xs font-medium transition-all flex items-start gap-2.5 ";

          if (isSubmitted) {
            if (isCorrectOpt) {
              btnClasses += "bg-emerald-950/60 border-emerald-500 text-emerald-200 shadow-sm shadow-emerald-950";
            } else if (isSelected && !isCorrectOpt) {
              btnClasses += "bg-rose-950/60 border-rose-500 text-rose-200";
            } else {
              btnClasses += "bg-slate-950/40 border-slate-850 text-slate-500 opacity-60";
            }
          } else if (isSelected) {
            btnClasses += "bg-indigo-950/90 border-indigo-500 text-cyan-200 shadow-sm shadow-indigo-950";
          } else {
            btnClasses += "bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60 text-slate-200 hover:border-slate-700";
          }

          return (
            <button
              key={optIndex}
              onClick={() => handleOptionClick(opt)}
              disabled={isSubmitted}
              className={btnClasses}
            >
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                isSubmitted && isCorrectOpt ? 'bg-emerald-500 text-slate-950'
                : isSubmitted && isSelected && !isCorrectOpt ? 'bg-rose-500 text-slate-950'
                : isSelected ? 'bg-indigo-500 text-slate-950'
                : 'bg-slate-800 text-slate-400'
              }`}>
                {optionLabels[optIndex]}
              </span>
              <span className="flex-1 leading-snug">{opt}</span>
              {isSubmitted && isCorrectOpt && <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={16} />}
              {isSubmitted && isSelected && !isCorrectOpt && <XCircle className="text-rose-400 shrink-0 mt-0.5" size={16} />}
            </button>
          );
        })}
      </div>

      {/* Action Footer */}
      {!isSubmitted ? (
        <button
          onClick={handleSubmit}
          disabled={!selectedOption}
          className="w-full mt-2 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5"
        >
          <span>Submit Answer</span>
        </button>
      ) : (
        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-2 mt-2">
          <div className="flex items-center gap-1.5">
            {selectedOption.trim().toLowerCase() === correctAnswer.trim().toLowerCase() ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={16} /> Correct! Perfect recall 🎉
              </span>
            ) : (
              <span className="text-xs font-bold text-rose-400 flex items-center gap-1">
                <XCircle size={16} /> Incorrect
              </span>
            )}
          </div>

          {selectedOption.trim().toLowerCase() !== correctAnswer.trim().toLowerCase() && (
            <p className="text-xs text-slate-300">
              <strong className="text-emerald-400">Correct Answer:</strong> {correctAnswer}
            </p>
          )}

          <div className="text-xs text-slate-300 bg-slate-900 p-2 rounded border border-slate-800/80">
            <span className="font-bold text-cyan-400 flex items-center gap-1 mb-1">
              <Sparkles size={12} /> Explanation:
            </span>
            <p className="leading-relaxed">{explanation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
