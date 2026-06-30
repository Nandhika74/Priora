import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Flame, Share2, Sparkles, Check, Copy } from "lucide-react";
import { Task } from "../types";

interface CommitmentCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  streakDays: number;
}

export default function CommitmentCardModal({ isOpen, onClose, tasks, streakDays }: CommitmentCardModalProps) {
  const [copied, setCopied] = useState(false);
  const [commitmentText, setCommitmentText] = useState("Today, I'm cutting through cognitive noise to execute my top priority blocks. No more excuses.");

  const activeWorkList = tasks.filter(t => t.status !== "completed").slice(0, 3);

  const handleCopy = () => {
    const textToCopy = `🛡️ MY DAILY COGNITIVE COMMITMENT (Priora AI)
🔥 Current Streak: ${streakDays} Days
🎯 Focus Objectives:
${activeWorkList.map((t, i) => `${i + 1}. [${t.category}] ${t.title} (${t.recommended_time_block})`).join("\n")}
💪 Statement: "${commitmentText}"
-- Built with Priora Last-Minute Lifesaver`;
    
    try {
      navigator.clipboard.writeText(textToCopy);
    } catch (err) {
      console.warn("Clipboard restricted in iframe, simulated copy!");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            className="w-full max-w-md bg-[#111425] border border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl text-slate-100"
          >
            {/* Header */}
            <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center space-x-2">
                <div className="h-6 w-6 rounded bg-indigo-500/20 flex items-center justify-center text-xs">
                  🤝
                </div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white">Daily Commitment Card</h3>
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-white transition p-1">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Core Card Graphic */}
            <div className="p-6 space-y-5">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1b1c30] to-[#0f111e] border-2 border-[#7F5AF0]/40 relative overflow-hidden shadow-lg">
                <div className="absolute right-0 top-0 bg-[#7F5AF0]/20 text-[#c2b2f6] text-[8px] uppercase tracking-widest font-black px-3 py-1 rounded-bl-xl border-l border-b border-[#7F5AF0]/30 flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5 text-amber-400" />
                  Social Proof Ready
                </div>

                <div className="flex items-center space-x-2 mb-4">
                  <div className="h-5 w-5 rounded-full bg-amber-500/10 flex items-center justify-center text-[10px] text-amber-400 font-bold border border-amber-500/20">
                    🔥
                  </div>
                  <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">
                    {streakDays} Day Active Streak
                  </span>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-black text-white leading-tight">My Focus Contract today:</h4>
                  
                  {activeWorkList.length === 0 ? (
                    <p className="text-xs text-emerald-400 italic font-semibold">
                      All objectives fully completed! An absolute clean slate today.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {activeWorkList.map((t, idx) => (
                        <div key={t.id} className="flex items-start space-x-2 text-xs bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/80">
                          <span className="font-mono text-indigo-400 font-black">{idx + 1}.</span>
                          <div className="text-left flex-1 min-w-0">
                            <span className="font-extrabold text-white block truncate text-[11px]">{t.title}</span>
                            <span className="text-[9px] text-slate-400 block mt-0.5">{t.category} block • {t.recommended_time_block}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Custom Pledge Statement:</span>
                    <input
                      type="text"
                      value={commitmentText}
                      onChange={(e) => setCommitmentText(e.target.value)}
                      className="w-full bg-[#0a0c16] text-[11px] text-slate-200 border border-slate-800 p-2.5 rounded-xl focus:outline-hidden focus:border-indigo-500/50"
                      placeholder="Commit to your pledge statement..."
                    />
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-800 flex items-center justify-between text-[9px] text-slate-500 font-mono">
                  <span>Priora Tactical Companion</span>
                  <span>SECURE SYNC: ACTIVE</span>
                </div>
              </div>

              <div className="text-xs text-slate-400 text-left bg-[#0c0f1b] p-3.5 rounded-xl border border-slate-900 leading-normal space-y-1">
                <span className="font-black text-[#2CB67D] block">💡 Why share your commitments?</span>
                <p>Public accountability increases task follow-through by up to <strong>85%</strong>. Copy this card to share on Slack, Discord, Twitter, or with your accountability partner.</p>
              </div>

              {/* Action triggers */}
              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={handleCopy}
                  className="flex-1 py-3 bg-[#7F5AF0] hover:bg-[#6c47df] text-white rounded-xl text-xs font-black transition flex items-center justify-center space-x-2 cursor-pointer shadow-md shadow-[#7F5AF0]/20"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied contract!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Accountability Card</span>
                    </>
                  )}
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-3 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
