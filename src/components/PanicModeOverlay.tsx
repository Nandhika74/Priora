import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Zap, 
  Play, 
  Pause, 
  RotateCcw, 
  ShieldAlert, 
  Check, 
  X,
  Clock,
  ArrowRight,
  AlertTriangle
} from "lucide-react";
import { Task } from "../types";

interface PanicModeOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  activeTasks: Task[];
  onCompleteTask: (id: string) => void;
  onToggleStep: (taskId: string, stepId: string) => void;
  onDeferTask?: (id: string) => void;
  secondsLeft: number;
  setSecondsLeft: React.Dispatch<React.SetStateAction<number>>;
  timerRunning: boolean;
  setTimerRunning: (running: boolean) => void;
}

export default function PanicModeOverlay({
  isOpen,
  onClose,
  activeTasks,
  onCompleteTask,
  onToggleStep,
  onDeferTask,
  secondsLeft,
  setSecondsLeft,
  timerRunning,
  setTimerRunning
}: PanicModeOverlayProps) {
  
  if (!isOpen) return null;

  // Find the single highest urgency task
  const highestUrgencyTask = [...activeTasks].sort((a, b) => b.urgency_score - a.urgency_score)[0];

  // Helper to format remaining sprint time
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Get the first uncompleted micro-step, or fallback to suggested_next_action
  const getImmediateAction = () => {
    if (!highestUrgencyTask) return "Celebrate! All targets cleared.";
    if (highestUrgencyTask.micro_steps && highestUrgencyTask.micro_steps.length > 0) {
      const incomplete = highestUrgencyTask.micro_steps.find(s => !s.completed);
      if (incomplete) return incomplete.text;
    }
    return highestUrgencyTask.suggested_next_action || "Start executing immediate action block.";
  };

  const handleCompleteCurrent = () => {
    if (highestUrgencyTask) {
      onCompleteTask(highestUrgencyTask.id);
    }
  };

  const handleDeferCurrent = () => {
    if (highestUrgencyTask && onDeferTask) {
      onDeferTask(highestUrgencyTask.id);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex flex-col justify-between p-6 bg-gradient-to-b from-[#1E0909] via-[#0D0F1A] to-[#090D16] text-white select-none overflow-hidden">
        {/* Glow red light ambient tint */}
        <div className="absolute inset-0 bg-[#EF4444]/5 pointer-events-none z-0" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] bg-red-500/10 rounded-full blur-[120px] pointer-events-none animate-pulse z-0" />

        {/* Exit button top right */}
        <div className="flex justify-between items-center w-full relative z-10">
          <div className="flex items-center space-x-2">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
            <span className="text-xs font-mono font-bold tracking-widest text-red-500 uppercase">Emergency Focus Active</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/40 rounded-full transition duration-150 cursor-pointer flex items-center justify-center"
            title="Deactivate Panic Mode"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Center Task Panel */}
        <div className="flex-1 flex flex-col items-center justify-center max-w-3xl mx-auto w-full text-center space-y-8 relative z-10 px-4">
          {!highestUrgencyTask ? (
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="space-y-4"
            >
              <div className="h-16 w-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-2">
                <Check className="h-8 w-8 stroke-[2.5]" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Crisis Resolved!</h1>
              <p className="text-[16px] text-slate-400 max-w-md mx-auto leading-relaxed">
                All prioritized objectives completed. No impending execution risks detected.
              </p>
              <button
                onClick={onClose}
                className="mt-4 px-6 py-2.5 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-sm font-bold transition cursor-pointer"
              >
                Back to Dashboard
              </button>
            </motion.div>
          ) : (
            <div className="space-y-8 w-full">
              {/* Emergency Banner */}
              <div className="inline-flex items-center space-x-2 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-xs font-bold text-red-400 animate-pulse mx-auto">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Highest Urgency Focus Target • Score: {highestUrgencyTask.urgency_score}/10</span>
              </div>

              {/* Large Task Name centered on screen */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4 }}
                className="space-y-2"
              >
                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight max-w-2xl mx-auto break-words">
                  {highestUrgencyTask.title}
                </h1>
                <p className="text-[14px] text-slate-400 max-w-md mx-auto italic leading-normal">
                  {highestUrgencyTask.explanation ? `"${highestUrgencyTask.explanation}"` : "Executing critical objective."}
                </p>
              </motion.div>

              {/* Countdown Timer to Deadline */}
              <div className="flex flex-col items-center justify-center space-y-2 bg-[#1E2235]/40 border border-slate-800/40 p-5 rounded-2xl max-w-xs mx-auto">
                <div className="flex items-center space-x-2 text-red-400 text-xs font-mono font-bold uppercase tracking-wider">
                  <Clock className="h-4 w-4" />
                  <span>Sprint Countdown</span>
                </div>
                <div className="text-4xl font-black font-mono text-white tracking-tight">
                  {formatTime(secondsLeft)}
                </div>
              </div>

              {/* Highlighted Micro-step immediate action */}
              <div className="bg-[#1E1111]/30 border border-red-500/10 p-4 rounded-xl max-w-lg mx-auto text-center space-y-1.5 shadow-lg">
                <span className="text-[11px] font-mono font-extrabold uppercase tracking-widest text-red-400">Immediate Tactical Duty</span>
                <p className="text-[16px] font-bold text-white leading-normal px-2">
                  {getImmediateAction()}
                </p>
              </div>

              {/* Focus Start Now, Complete & Defer actions */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-md mx-auto">
                <button
                  onClick={() => setTimerRunning(!timerRunning)}
                  className={`w-full sm:flex-1 py-3 px-5 rounded-xl text-sm font-black transition flex items-center justify-center space-x-2 shadow-lg cursor-pointer ${
                    timerRunning 
                      ? "bg-slate-900 border border-slate-800 text-red-400 hover:text-red-300" 
                      : "bg-[#7C3AED] text-white hover:bg-[#6D28D9] shadow-[#7C3AED]/20"
                  }`}
                >
                  {timerRunning ? (
                    <>
                      <Pause className="h-4 w-4 fill-red-400" />
                      <span>Pause Focus</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-white" />
                      <span>Start Now</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleCompleteCurrent}
                  className="w-full sm:flex-1 py-3 px-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-black transition flex items-center justify-center space-x-2 shadow-lg cursor-pointer"
                >
                  <Check className="h-4 w-4 stroke-[3]" />
                  <span>Complete Task</span>
                </button>

                {onDeferTask && (
                  <button
                    onClick={handleDeferCurrent}
                    className="w-full sm:flex-1 py-3 px-5 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/30 text-slate-400 hover:text-white rounded-xl text-sm font-bold transition cursor-pointer"
                  >
                    Defer Task
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer with see all tasks link */}
        <footer className="text-center py-4 border-t border-slate-900/40 relative z-10 flex flex-col items-center justify-center space-y-2">
          <span className="text-[10px] font-mono text-slate-600 tracking-wider">PRIORA TACTICAL STACK • PRESS ESC TO DEACTIVATE</span>
          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white transition underline decoration-dotted font-bold cursor-pointer"
          >
            see all tasks
          </button>
        </footer>
      </div>
    </AnimatePresence>
  );
}
