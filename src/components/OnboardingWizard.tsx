import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  GraduationCap, 
  Briefcase, 
  Rocket, 
  Sliders, 
  Calendar, 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  Check, 
  RefreshCw,
  Lock
} from "lucide-react";
import { UserRule } from "../types";

interface OnboardingWizardProps {
  onComplete: (persona: "student" | "professional" | "entrepreneur", selectedRuleIds: string[], customTasksText?: string) => void;
}

export default function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [persona, setPersona] = useState<"student" | "professional" | "entrepreneur">("student");
  const [customTasksText, setCustomTasksText] = useState("");
  
  // Rule selectors (initially all enabled for best experience)
  const [enabledRules, setEnabledRules] = useState<Record<string, boolean>>({
    "rule-deep-work": true,
    "rule-health-night": true,
    "rule-client-work": true,
  });

  // Calendar sync simulator
  const [calConnecting, setCalConnecting] = useState(false);
  const [calConnected, setCalConnected] = useState(false);

  const handleToggleRule = (id: string) => {
    setEnabledRules(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConnectCalendar = () => {
    setCalConnecting(true);
    setTimeout(() => {
      setCalConnecting(false);
      setCalConnected(true);
    }, 1800);
  };

  const handleNext = () => {
    if (step < 3) {
      setStep(prev => prev + 1);
    } else {
      // Assemble selected rules to pass to parent
      const selectedRuleIds = Object.keys(enabledRules).filter(key => enabledRules[key]);
      onComplete(persona, selectedRuleIds, customTasksText);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(prev => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl my-auto bg-[#0D0F1A] border-2 border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl relative flex flex-col max-h-[min(90vh,calc(100vh-2rem))]"
      >
        {/* Glow Effects */}
        <div className="absolute top-0 left-1/4 h-40 w-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 h-40 w-40 bg-[#2CB67D]/5 rounded-full blur-3xl pointer-events-none" />

        {/* Progress Bar Header */}
        <div className="shrink-0 p-6 border-b border-slate-900 bg-slate-950/40">
          <div className="flex items-center justify-between mb-3 text-xs font-black text-slate-500 uppercase tracking-widest">
            <span>Step {step} of 3</span>
            <span className="text-[#7F5AF0]">
              {step === 1 ? "Select Persona" : step === 2 ? "Personalize Rules" : "Secure Integrations"}
            </span>
          </div>
          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden p-0.5 border border-slate-800">
            <div 
              className="bg-gradient-to-r from-indigo-500 to-[#7F5AF0] h-full rounded-full transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 text-left"
              >
                <div>
                  <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-amber-400 animate-pulse" />
                    Who are we scheduling today?
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Priora tunes its AI scoring engines and priority algorithms to match your daily life parameters. Select the persona that best aligns with your daily tasks:
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Student Card */}
                  <button
                    onClick={() => setPersona("student")}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer text-left flex flex-col justify-between h-44 ${
                      persona === "student"
                        ? "bg-[#1b1c30] border-[#7F5AF0] shadow-md shadow-[#7F5AF0]/10"
                        : "bg-[#111425]/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/10"
                    }`}
                  >
                    <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                      <GraduationCap className="h-5 w-5 text-purple-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white">Student / Scholar</h4>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                        Heavy lecture checklist, late night homework grunches, and exam focus blocks.
                      </p>
                    </div>
                  </button>

                  {/* Professional Card */}
                  <button
                    onClick={() => setPersona("professional")}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer text-left flex flex-col justify-between h-44 ${
                      persona === "professional"
                        ? "bg-[#1b1c30] border-[#7F5AF0] shadow-md shadow-[#7F5AF0]/10"
                        : "bg-[#111425]/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/10"
                    }`}
                  >
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                      <Briefcase className="h-5 w-5 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white">Industry Pro</h4>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                        SaaS milestones, client requests, deep-work buffers, and calendar meetings.
                      </p>
                    </div>
                  </button>

                  {/* Entrepreneur Card */}
                  <button
                    onClick={() => setPersona("entrepreneur")}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer text-left flex flex-col justify-between h-44 ${
                      persona === "entrepreneur"
                        ? "bg-[#1b1c30] border-[#7F5AF0] shadow-md shadow-[#7F5AF0]/10"
                        : "bg-[#111425]/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/10"
                    }`}
                  >
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                      <Rocket className="h-5 w-5 text-[#2CB67D]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white">Entrepreneur</h4>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                        Multi-project timelines, administrative tax files, and urgent business fires.
                      </p>
                    </div>
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 text-left"
              >
                <div>
                  <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                    <Sliders className="h-5 w-5 text-indigo-400" />
                    Calibrate Preference Rules
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Priora leverages declarative rules to prioritize schedules around your physical limitations. Tweak your starting rules below (they are added directly to your personal AI database):
                  </p>
                </div>

                <div className="space-y-3.5">
                  {/* Rule 1 */}
                  <div className="p-4 bg-[#111425]/40 border border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                    <div className="text-left flex-1 min-w-0">
                      <span className="text-[9px] font-black text-[#7F5AF0] uppercase tracking-widest block">No-Deep-Work Buffer</span>
                      <p className="text-xs text-slate-100 font-semibold mt-0.5 leading-snug">No intense brainwork blocks before 10 AM</p>
                      <p className="text-[10px] text-slate-400 leading-normal mt-0.5">Shifts demanding tasks to afternoon peak energy.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enabledRules["rule-deep-work"]}
                        onChange={() => handleToggleRule("rule-deep-work")}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-800 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#7F5AF0]" />
                    </label>
                  </div>

                  {/* Rule 2 */}
                  <div className="p-4 bg-[#111425]/40 border border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                    <div className="text-left flex-1 min-w-0">
                      <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest block">Health Safe-Guard</span>
                      <p className="text-xs text-slate-100 font-semibold mt-0.5 leading-snug">Priority of physical health over study/work after 9 PM</p>
                      <p className="text-[10px] text-slate-400 leading-normal mt-0.5">Guards sleep hygiene against endless screen grunching.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enabledRules["rule-health-night"]}
                        onChange={() => handleToggleRule("rule-health-night")}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-800 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#7F5AF0]" />
                    </label>
                  </div>

                  {/* Rule 3 */}
                  <div className="p-4 bg-[#111425]/40 border border-[#7F5AF0]/25 rounded-2xl flex items-center justify-between gap-4">
                    <div className="text-left flex-1 min-w-0">
                      <span className="text-[9px] font-black text-[#2CB67D] uppercase tracking-widest block">Inertia Shield</span>
                      <p className="text-xs text-slate-100 font-semibold mt-0.5 leading-snug">Always prioritize high-urgency client requests over personal tasks</p>
                      <p className="text-[10px] text-slate-400 leading-normal mt-0.5">Establishes clear professional boundaries when panic mounts.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enabledRules["rule-client-work"]}
                        onChange={() => handleToggleRule("rule-client-work")}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-800 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#7F5AF0]" />
                    </label>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 text-left"
              >
                <div>
                  <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-[#2CB67D]" />
                    Synchronize Calendars
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Connect Google Calendar or Outlook. This maps your exact event blocks and busy hours into Priora&apos;s <strong>Effort Illusion Fix</strong> calculations instantly.
                  </p>
                </div>

                <div className="p-8 bg-[#111425]/40 border border-slate-800 rounded-3xl flex flex-col items-center justify-center space-y-4 text-center">
                  <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 relative shadow-inner">
                    <Calendar className="h-6 w-6 text-indigo-400 animate-pulse" />
                    <div className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-[#2CB67D] rounded-full flex items-center justify-center text-[8px] text-slate-900 border border-[#0D0F1A]">
                      ✓
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-black text-white">Google OAuth Sync Sandbox</h4>
                    <p className="text-[11px] text-slate-500 max-w-sm">
                      Read-only secure connection. We scan empty slots to guarantee you never schedule overlapping intensive deep sessions.
                    </p>
                  </div>

                  {calConnected ? (
                    <div className="py-2.5 px-4 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400 font-extrabold text-xs flex items-center gap-2 animate-bounce">
                      <Check className="h-4 w-4" />
                      <span>Stanford Calendar Synchronized: 3 event blocks loaded!</span>
                    </div>
                  ) : (
                    <button
                      onClick={handleConnectCalendar}
                      disabled={calConnecting}
                      className="py-2.5 px-6 bg-slate-900 hover:bg-slate-800 text-slate-100 font-bold text-xs rounded-xl border border-slate-800 transition flex items-center space-x-2.5 cursor-pointer disabled:opacity-50 shadow-md shadow-slate-950"
                    >
                      {calConnecting ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                          <span>Establishing OAuth channel...</span>
                        </>
                      ) : (
                        <>
                          <span>🔗 Connect Google Calendar</span>
                        </>
                      )}
                    </button>
                  )}

                  <div className="text-[10px] text-slate-600 flex items-center gap-1.5 font-mono">
                    <Lock className="h-3 w-3" />
                    <span>Industry standard 256-bit encryption active</span>
                  </div>
                </div>

                {/* Brain-dump messy tasks input */}
                <div className="mt-5 border-t border-slate-900/60 pt-4">
                  <label className="text-xs font-black text-[#7F5AF0] uppercase tracking-widest block mb-1">
                    Or, Brain-dump your current messy tasks here:
                  </label>
                  <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                    Type what's currently stressing you out (one task per line). We'll instantly structure and prioritize them as soon as you finish setup!
                  </p>
                  <textarea
                    value={customTasksText}
                    onChange={(e) => setCustomTasksText(e.target.value)}
                    placeholder="e.g.&#10;Study for organic chemistry final midterm&#10;Email TechCorp about invoice discrepancy&#10;Draft slide deck for project pitch"
                    className="w-full h-20 bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-[#7F5AF0] font-sans resize-none"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Wizard Actions Footer */}
        <div className="shrink-0 p-6 border-t border-slate-900 flex justify-between bg-slate-950/40">
          <button
            onClick={handleBack}
            disabled={step === 1}
            className="px-5 py-2.5 bg-transparent hover:bg-slate-900 text-slate-400 hover:text-white rounded-xl text-xs font-semibold border border-transparent transition cursor-pointer disabled:opacity-0 disabled:pointer-events-none"
          >
            <div className="flex items-center space-x-1">
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </div>
          </button>

          <button
            onClick={handleNext}
            className="px-6 py-2.5 bg-[#7F5AF0] hover:bg-[#6c47df] text-white rounded-xl text-xs font-black transition cursor-pointer shadow-md shadow-[#7F5AF0]/20"
          >
            <div className="flex items-center space-x-1">
              <span>{step === 3 ? "Complete & Activate Priora" : "Continue"}</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
