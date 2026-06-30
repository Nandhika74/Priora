import React, { useState } from "react";
import { Mic, Send, RefreshCw, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CapturePanelProps {
  onCapture: (text: string) => void;
  isAnalyzing: boolean;
  activeRules: string[];
}

export default function CapturePanel({ onCapture, isAnalyzing }: CapturePanelProps) {
  const [inputValue, setInputValue] = useState("");
  const [isDictating, setIsDictating] = useState(false);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim()) return;
    onCapture(inputValue.trim());
    setInputValue("");
  };

  const handleMicClick = () => {
    setIsDictating(true);
    // Simulate transcribing a natural voice plan
    setTimeout(() => {
      setInputValue("Draft paper outline by tonight at 11 PM and review stats chapter 3. Effort should be about 2 hours.");
      setIsDictating(false);
    }, 1500);
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center w-full">
        {/* Pill-shaped, full width input container */}
        <div className="relative flex items-center w-full bg-[#161B2E] border border-slate-800 focus-within:border-indigo-500/50 rounded-full px-4 py-2.5 shadow-lg transition duration-200">
          
          {/* Mic icon on left */}
          <button
            type="button"
            onClick={handleMicClick}
            disabled={isAnalyzing || isDictating}
            className="p-2 -ml-1 text-slate-400 hover:text-indigo-400 disabled:opacity-50 transition cursor-pointer"
            title="Voice Dictation"
          >
            <Mic className={`h-4.5 w-4.5 ${isDictating ? "text-red-400 animate-pulse" : ""}`} />
          </button>

          {/* Text Input */}
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isAnalyzing || isDictating}
            placeholder={isDictating ? "Listening... speak now" : "Add a task..."}
            className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-600 text-sm focus:outline-hidden px-2 py-0.5"
          />

          {/* Action indicator or Send Button */}
          <div className="flex items-center gap-2">
            <AnimatePresence mode="wait">
              {isDictating && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center gap-1 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-full"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-ping" />
                  <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">Rec</span>
                </motion.div>
              )}

              {isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0, rotate: 0 }}
                  animate={{ opacity: 1, rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                  className="text-indigo-400"
                >
                  <RefreshCw className="h-4 w-4" />
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={isAnalyzing || isDictating || !inputValue.trim()}
              className="p-2 bg-indigo-600 hover:bg-indigo-750 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-full transition cursor-pointer shadow-md"
              title="Add task"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
