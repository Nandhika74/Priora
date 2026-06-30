import React from "react";
import { motion } from "motion/react";
import { 
  Zap, 
  Flame, 
  Plus, 
  Compass, 
  Calendar, 
  Sliders, 
  User, 
  Check, 
  Play, 
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Clock,
  Sparkles,
  Search,
  CheckSquare,
  Sparkle,
  Brain
} from "lucide-react";
import { Task, TaskCategory, TaskPriority } from "../types";

interface MobileDashboardProps {
  tasks: Task[];
  activeTasks: Task[];
  completedTasks: Task[];
  streakDays: number;
  availableHours: number;
  highRiskCount: number;
  onTriggerPanic: () => void;
  onStartTimer: (task: Task) => void;
  onCompleteTask: (id: string) => void;
  onAddClick: () => void;
  onSelectTab: (tab: "Dashboard" | "Planner" | "Rules" | "Brain") => void;
  activeSidebarTab: string;
  getCategoryMeta: (category: TaskCategory) => any;
  user: any;
  onSignIn: () => void;
  onSignOut: () => void;
}

export default function MobileDashboard({
  tasks,
  activeTasks,
  completedTasks,
  streakDays,
  availableHours,
  highRiskCount,
  onTriggerPanic,
  onStartTimer,
  onCompleteTask,
  onAddClick,
  onSelectTab,
  activeSidebarTab,
  getCategoryMeta,
  user,
  onSignIn,
  onSignOut,
}: MobileDashboardProps) {
  
  // Calculate Hours Needed
  const hoursNeeded = activeTasks.reduce((acc, t) => acc + (t.effort_score * 0.5), 0);
  
  const todayStr = new Date().toLocaleDateString(undefined, { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  });

  return (
    <div className="mx-auto max-w-[420px] min-h-[740px] h-[92vh] w-full bg-[#0D0F1A] border-4 border-slate-900 rounded-[38px] shadow-2xl relative flex flex-col justify-between overflow-hidden text-slate-100 select-none">
      {/* Top Status Bar Notch */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 h-5 w-32 bg-slate-950 rounded-b-2xl z-40 flex items-center justify-center">
        <div className="h-1.5 w-10 bg-slate-800 rounded-full" />
      </div>

      {/* Screen Container */}
      <div className="flex-1 flex flex-col justify-start overflow-y-auto px-4 pt-8 pb-20 scrollbar-none">
        
        {/* Mobile Header */}
        <header className="flex items-center justify-between py-3 border-b border-slate-900">
          <div className="text-left">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block font-mono">Today • {todayStr}</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-sm font-black text-white">Priora Mobile</span>
              <div className="flex items-center space-x-0.5 py-0.5 px-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-md text-[9px] font-bold font-mono">
                <Flame className="h-2.5 w-2.5 fill-amber-400" />
                <span>{streakDays}d</span>
              </div>
            </div>
          </div>

          <button
            onClick={onTriggerPanic}
            className="py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white font-black text-[10px] uppercase tracking-widest rounded-full transition flex items-center space-x-1 shadow-md shadow-red-600/25 animate-pulse cursor-pointer"
          >
            <Zap className="h-3 w-3 fill-white text-white" />
            <span>Panic Mode</span>
          </button>
        </header>

        {/* 2x2 Grid of small stat chips */}
        <div className="grid grid-cols-2 gap-3 py-3.5 shrink-0">
          {/* Chip 1: Tasks Today */}
          <div className="bg-[#1E2235] rounded-[12px] p-3 text-left flex flex-col justify-between">
            <span className="text-[20px] font-bold text-white leading-none">{activeTasks.length}</span>
            <span className="text-[12px] text-slate-400 mt-1">Tasks Today</span>
          </div>

          {/* Chip 2: Hours Needed */}
          <div className="bg-[#1E2235] rounded-[12px] p-3 text-left flex flex-col justify-between">
            <span className="text-[20px] font-bold text-white leading-none">{hoursNeeded.toFixed(1)}h</span>
            <span className="text-[12px] text-slate-400 mt-1">Hours Needed</span>
          </div>

          {/* Chip 3: Completed */}
          <div className="bg-[#1E2235] rounded-[12px] p-3 text-left flex flex-col justify-between">
            <span className="text-[20px] font-bold text-white leading-none">{completedTasks.length}</span>
            <span className="text-[12px] text-slate-400 mt-1">Completed</span>
          </div>

          {/* Chip 4: At Risk */}
          <div className="bg-[#1E2235] rounded-[12px] p-3 text-left flex flex-col justify-between">
            <span className="text-[20px] font-bold text-white leading-none text-[#EF4444]">{highRiskCount}</span>
            <span className="text-[12px] text-slate-400 mt-1">At Risk</span>
          </div>
        </div>

        {/* Cognitive Overload Simple indicator */}
        {hoursNeeded > availableHours && (
          <div className="p-3 bg-red-950/10 border border-red-500/20 rounded-2xl mb-4 text-left text-[11px] leading-relaxed text-red-200">
            <strong>Cognitive Overload!</strong> You committed {hoursNeeded.toFixed(1)}h of tasks into your {availableHours}h free window. Tap <strong>Panic Mode</strong> or defer items.
          </div>
        )}

        {/* Main Content Area based on tab */}
        {activeSidebarTab === "Dashboard" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block pl-1 text-left">
                Prioritized Action backlogs
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                Sorted by AI priority weight
              </span>
            </div>

            {activeTasks.length === 0 ? (
              <div className="text-center py-10 bg-slate-950/40 rounded-2xl border border-slate-900">
                <CheckSquare className="h-7 w-7 text-[#2CB67D] mx-auto mb-1.5" />
                <p className="text-xs text-slate-400">All prioritized objectives completed!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeTasks.map((t) => {
                  const meta = getCategoryMeta(t.category);
                  const isCritical = t.user_override_priority || t.suggested_priority === "Critical";
                  return (
                    <div
                      key={t.id}
                      className={`p-4 rounded-2xl bg-slate-950/40 border text-left transition-all relative ${
                        isCritical 
                          ? "border-red-500/30 ring-1 ring-red-500/10" 
                          : "border-slate-800/80 hover:border-slate-800"
                      }`}
                    >
                      {isCritical && (
                        <div className="absolute right-0 top-0 bg-red-500/10 text-red-400 text-[7px] uppercase font-black px-2 py-0.5 rounded-bl-lg">
                          🚨 CRITICAL TARGET
                        </div>
                      )}

                      <div className="flex items-center space-x-1.5">
                        <span className={`px-1.5 py-0.5 bg-slate-900 border border-slate-800 text-slate-400 rounded-sm text-[8px] uppercase font-bold`}>
                          {t.category}
                        </span>
                        <span className="text-[8px] text-slate-500 font-mono">{t.recommended_time_block}</span>
                      </div>

                      <h4 className="text-xs font-extrabold text-white leading-snug mt-1.5 mb-2.5">
                        {t.title}
                      </h4>

                      {/* Urgency Progress Bar */}
                      <div className="space-y-1 mb-2.5">
                        <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                          <span>Urgency Factor</span>
                          <span className="font-extrabold text-red-400">{t.urgency_score}/10</span>
                        </div>
                        <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                          <div 
                            className="bg-red-500 h-full rounded-full" 
                            style={{ width: `${t.urgency_score * 10}%` }} 
                          />
                        </div>
                      </div>

                      {/* Explain Why Now line */}
                      {t.explanation && (
                        <p className="text-[10px] text-slate-400 italic bg-slate-950/20 border border-slate-900 p-2 rounded-xl mb-3 leading-relaxed">
                          &ldquo;{t.explanation}&rdquo;
                        </p>
                      )}

                      {/* Next physical action trigger */}
                      <div className="flex items-center justify-between pt-2.5 border-t border-slate-900/60">
                        <div className="text-left flex-1 min-w-0 pr-2">
                          <span className="text-[7.5px] font-black uppercase text-slate-500 block">Next Mini Step</span>
                          <span className="text-[10px] font-bold text-[#2CB67D] block truncate">{t.suggested_next_action}</span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => onStartTimer(t)}
                            className="p-1.5 bg-[#7F5AF0] hover:bg-[#6c47df] text-white rounded-lg transition cursor-pointer flex items-center justify-center"
                            title="Start Focus Timer"
                          >
                            <Play className="h-3.5 w-3.5 fill-white" />
                          </button>
                          <button
                            onClick={() => onCompleteTask(t.id)}
                            className="p-1.5 bg-[#2CB67D] hover:bg-[#209f6a] text-slate-950 rounded-lg transition cursor-pointer flex items-center justify-center"
                            title="Check Off Task"
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeSidebarTab === "Planner" && (
          <div className="space-y-3 text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block pl-1">
              Mobile Planner & Timeline
            </span>
            <div className="space-y-2">
              {activeTasks.slice(0, 6).map((t, idx) => (
                <div key={t.id} className="p-3 bg-slate-950/30 border border-slate-900 rounded-xl flex items-center gap-3">
                  <div className="font-mono text-[10px] font-extrabold text-[#7F5AF0] shrink-0">
                    {t.recommended_time_block.slice(0, 5)}
                  </div>
                  <div className="h-6 w-px bg-slate-800" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-white block truncate">{t.title}</span>
                    <span className="text-[8px] text-slate-500 block font-mono mt-0.5">{t.category} • Urgency: {t.urgency_score}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSidebarTab === "Rules" && (
          <div className="space-y-3 text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block pl-1">
              Personalization Rules
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
              Modify active scheduling constraints on-the-go. Open Desktop view for rules creation.
            </p>
            <div className="space-y-2">
              <div className="p-3 bg-slate-950/50 border border-slate-900 rounded-xl flex items-center justify-between text-xs text-slate-300">
                <span>Health before study after 9pm</span>
                <span className="text-[9px] font-bold text-[#2CB67D] bg-[#2CB67D]/10 py-0.5 px-2 rounded font-mono">ACTIVE</span>
              </div>
              <div className="p-3 bg-slate-950/50 border border-slate-900 rounded-xl flex items-center justify-between text-xs text-slate-300">
                <span>No deep work before 10am</span>
                <span className="text-[9px] font-bold text-[#2CB67D] bg-[#2CB67D]/10 py-0.5 px-2 rounded font-mono">ACTIVE</span>
              </div>
            </div>
          </div>
        )}

        {activeSidebarTab === "Brain" && (
          <div className="space-y-3 text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block pl-1">
              Your Habits
            </span>
            <div className="p-4 bg-slate-950/50 border border-slate-900 rounded-2xl text-center space-y-2">
              <div className="h-10 w-10 bg-indigo-500/10 rounded-full flex items-center justify-center text-[#7F5AF0] mx-auto text-sm border border-indigo-500/20">
                🧠
              </div>
              <h4 className="text-xs font-bold text-white">Morning Focus Peak</h4>
              <p className="text-[10px] text-slate-400 leading-normal">
                You stay focused best during morning hours. We recommend scheduling your hardest tasks before lunch to keep your evenings relaxing.
              </p>
            </div>
          </div>
        )}

      </div>

      {/* Floating Plus Ingestion Action Trigger */}
      <button
        onClick={onAddClick}
        className="absolute bottom-16 right-5 h-12 w-12 bg-gradient-to-br from-indigo-500 to-[#7F5AF0] rounded-full flex items-center justify-center text-white shadow-lg shadow-[#7F5AF0]/30 z-30 hover:scale-105 active:scale-95 transition cursor-pointer"
      >
        <Plus className="h-5 w-5 stroke-[3]" />
      </button>

      {/* Touch-Target Compliant Bottom Navigation Bar (44px+) */}
      <nav className="absolute bottom-0 left-0 right-0 h-[52px] bg-slate-950 border-t border-slate-900 flex items-center justify-around z-30 px-2">
        <button
          onClick={() => onSelectTab("Dashboard")}
          className={`flex flex-col items-center justify-center w-12 h-10 rounded-lg cursor-pointer ${
            activeSidebarTab === "Dashboard" ? "text-[#7F5AF0]" : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <Compass className="h-4.5 w-4.5" />
          <span className="text-[8px] font-bold mt-0.5">Home</span>
        </button>

        <button
          onClick={() => onSelectTab("Planner")}
          className={`flex flex-col items-center justify-center w-12 h-10 rounded-lg cursor-pointer ${
            activeSidebarTab === "Planner" ? "text-[#7F5AF0]" : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <Calendar className="h-4.5 w-4.5" />
          <span className="text-[8px] font-bold mt-0.5">Planner</span>
        </button>

        <button
          onClick={() => onSelectTab("Rules")}
          className={`flex flex-col items-center justify-center w-12 h-10 rounded-lg cursor-pointer ${
            activeSidebarTab === "Rules" ? "text-[#7F5AF0]" : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <Sliders className="h-4.5 w-4.5" />
          <span className="text-[8px] font-bold mt-0.5">Rules</span>
        </button>

        <button
          onClick={() => onSelectTab("Brain")}
          className={`flex flex-col items-center justify-center w-12 h-10 rounded-lg cursor-pointer ${
            activeSidebarTab === "Brain" ? "text-[#7F5AF0]" : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <Brain className="h-4.5 w-4.5" />
          <span className="text-[8px] font-bold mt-0.5">Brain</span>
        </button>
      </nav>
    </div>
  );
}
