import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Flame, Sparkles, ShieldAlert } from "lucide-react";

interface DopamineToastProps {
  show: boolean;
  message: string;
}

export default function DopamineToast({ show, message }: DopamineToastProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9 }}
          className="fixed bottom-6 right-6 z-50 max-w-sm bg-[#161b33]/90 backdrop-blur-xl border border-indigo-500/40 rounded-2xl p-4 shadow-2xl shadow-indigo-500/20 flex items-start gap-3.5"
        >
          <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-lg shadow-lg shadow-indigo-500/20">
            🔥
          </div>
          <div className="flex-1 text-left">
            <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 animate-spin text-amber-400" />
              Micro-Win Unlocked
            </h4>
            <p className="text-xs text-slate-100 font-semibold mt-1 leading-relaxed">
              {message}
            </p>
            <div className="flex items-center gap-2 mt-2 text-[10px] text-emerald-400 font-bold bg-emerald-500/10 py-0.5 px-2 rounded border border-emerald-500/20 w-fit">
              <span>Stress Relieved</span>
              <span>•</span>
              <span className="font-mono text-white">Anxiety level dropping...</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
