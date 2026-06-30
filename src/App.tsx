/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent } from "react";
import { 
  Plus, 
  Trash2, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Play, 
  Pause, 
  RefreshCw, 
  Sparkles, 
  Flame, 
  Sliders, 
  BookOpen, 
  Briefcase, 
  Heart, 
  User, 
  DollarSign, 
  Home as HomeIcon, 
  Coffee,
  HelpCircle,
  Edit2,
  Check,
  Search,
  ChevronRight,
  TrendingUp,
  FolderMinus,
  CheckSquare,
  AlertOctagon,
  UserCheck,
  Zap,
  Mic,
  MessageSquare,
  Sparkle,
  Brain,
  X,
  Send
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Task, TaskCategory, TaskPriority, TaskStatus, UserRule, UserStats, MicroStep, AvailabilityPlanner } from "./types";
import { INITIAL_RULES } from "./data/sample_dumps";
import RulesManager from "./components/RulesManager";
import DopamineToast from "./components/DopamineToast";
import CommitmentCardModal from "./components/CommitmentCardModal";
import CapturePanel from "./components/CapturePanel";
import VoiceCaptureModal from "./components/VoiceCaptureModal";
import ProcrastinationFingerprint from "./components/ProcrastinationFingerprint";
import OnboardingWizard from "./components/OnboardingWizard";
import ProgressVisualizer from "./components/ProgressVisualizer";
import PanicModeOverlay from "./components/PanicModeOverlay";
import MobileDashboard from "./components/MobileDashboard";
import AICopilotCard from "./components/AICopilotCard";
import CapacityDashboard from "./components/CapacityDashboard";
import FocusTimeline from "./components/FocusTimeline";
import EffortIllusionBar from "./components/EffortIllusionBar";
import AvailabilityPlannerCard from "./components/AvailabilityPlannerCard";
import { auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged, db, User as FirebaseUser } from "./lib/firebase";
import { 
  doc, 
  setDoc, 
  getDoc, 
  deleteDoc, 
  collection, 
  getDocs, 
  query, 
  where, 
  writeBatch 
} from "firebase/firestore";

const safeLocalStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn("Storage access is restricted in this preview sandbox:", e);
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn("Storage access is restricted in this preview sandbox:", e);
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn("Storage access is restricted in this preview sandbox:", e);
    }
  }
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function App() {
  // Firebase Auth and sync states
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isLoadingDb, setIsLoadingDb] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Core Task, Rules & Stats State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [rules, setRules] = useState<UserRule[]>([]);
  const [stats, setStats] = useState<UserStats>({
    completed_on_time: 0,
    completed_with_delay: 0,
    procrastination_rescued: 0,
    streak_days: 0,
  });

  // DB Helpers
  const cleanObject = (obj: any): any => {
    if (obj === null || typeof obj !== "object") {
      return obj;
    }
    if (Array.isArray(obj)) {
      return obj.map(cleanObject);
    }
    const cleaned: any = {};
    for (const key of Object.keys(obj)) {
      const value = obj[key];
      if (value !== undefined) {
        cleaned[key] = cleanObject(value);
      }
    }
    return cleaned;
  };

  const saveTask = async (task: Task) => {
    if (!auth.currentUser) return;
    try {
      await setDoc(doc(db, "tasks", task.id), cleanObject({ ...task, userId: auth.currentUser.uid }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `tasks/${task.id}`);
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, "tasks", taskId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tasks/${taskId}`);
    }
  };

  const saveRule = async (rule: UserRule) => {
    if (!auth.currentUser) return;
    try {
      await setDoc(doc(db, "rules", rule.id), cleanObject({ ...rule, userId: auth.currentUser.uid }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rules/${rule.id}`);
    }
  };

  const deleteRule = async (ruleId: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, "rules", ruleId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `rules/${ruleId}`);
    }
  };

  const saveStats = async (updatedStats: UserStats) => {
    if (!auth.currentUser) return;
    try {
      await setDoc(doc(db, "users", auth.currentUser.uid), cleanObject({
        email: auth.currentUser.email || "",
        displayName: auth.currentUser.displayName || "",
        completed_on_time: updatedStats.completed_on_time,
        completed_with_delay: updatedStats.completed_with_delay,
        procrastination_rescued: updatedStats.procrastination_rescued,
        streak_days: updatedStats.streak_days,
        last_activity_date: updatedStats.last_activity_date || "",
        updatedAt: new Date().toISOString()
      }), { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${auth.currentUser.uid}`);
    }
  };

  const saveTasksBulk = async (newTasks: Task[]) => {
    if (!auth.currentUser) return;
    try {
      const batch = writeBatch(db);
      newTasks.forEach((task) => {
        const taskRef = doc(db, "tasks", task.id);
        batch.set(taskRef, cleanObject({ ...task, userId: auth.currentUser.uid }));
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "tasks (bulk)");
    }
  };

  const saveRulesBulk = async (newRules: UserRule[]) => {
    if (!auth.currentUser) return;
    try {
      const batch = writeBatch(db);
      newRules.forEach((rule) => {
        const ruleRef = doc(db, "rules", rule.id);
        batch.set(ruleRef, cleanObject({ ...rule, userId: auth.currentUser.uid }));
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "rules (bulk)");
    }
  };

  // Auth Handlers
  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Authentication popup error:", err);
      setAuthError(err.message || "Failed to sign in. Please verify popup blocker is disabled or open in a new tab.");
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      // Reset rules and tasks to local defaults
      setTasks([]);
      setRules(INITIAL_RULES);
      setStats({
        completed_on_time: 0,
        completed_with_delay: 0,
        procrastination_rescued: 0,
        streak_days: 0,
      });
    } catch (err: any) {
      console.error("Sign out error:", err);
    }
  };

  // Navigational & Sidebar UI state
  const [activeSidebarTab, setActiveSidebarTab] = useState<"Dashboard" | "Planner" | "Rules" | "Brain" | "Profile">("Dashboard");
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  
  // Right Column (AI Coach Panel) State
  const [inputText, setInputText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [coachMessages, setCoachMessages] = useState<Array<{ role: 'user' | 'assistant', text: string, type?: 'action' | 'standard' }>>([
    { role: 'assistant', text: "Hello! I am Priora, your Last-Minute Life Saver. Paste your messy, chaotic schedule or list of things to do, and I'll extract priorities, estimate risks, formulate time-blocks, and define absolute micro-steps to get you moving instantly!" }
  ]);

  // Selected Task Detail State
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  
  // Custom manual task creator modal
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] = useState<TaskCategory>("Work");
  const [manualPriority, setManualPriority] = useState<TaskPriority>("Medium");
  const [manualTimeBlock, setManualTimeBlock] = useState("Evening block (7:00 PM - 8:30 PM)");
  const [manualDeadline, setManualDeadline] = useState("Tonight 9 PM");
  const [manualEffort, setManualEffort] = useState(5);
  const [manualUrgency, setManualUrgency] = useState(5);

  // Active Focus Timer State
  const [activeFocusTaskId, setActiveFocusTaskId] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(1500); // 25 Min
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerTotal, setTimerTotal] = useState(1500);

  // Task inline defer/adjustment values
  const [overridePriority, setOverridePriority] = useState<TaskPriority>("Medium");
  const [overrideTimeBlock, setOverrideTimeBlock] = useState("");
  const [isDeferring, setIsDeferring] = useState<string | null>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Floating AI Coach & Bottom Input states
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInputText, setChatInputText] = useState("");
  const [bottomInputText, setBottomInputText] = useState("");
  const [isBottomMicRecording, setIsBottomMicRecording] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  // New States for requested features:
  const [isMobileSim, setIsMobileSim] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [isPanicMode, setIsPanicMode] = useState(false);
  const [panicSecondsLeft, setPanicSecondsLeft] = useState(7200); // 2 hour sprint (7200s)
  const [panicTimerRunning, setPanicTimerRunning] = useState(false);
  const [completedPanicSteps, setCompletedPanicSteps] = useState<Record<string, boolean>>({});

  // Availability Planner and Defer states
  const [availabilitySettings, setAvailabilitySettings] = useState<AvailabilityPlanner>(() => {
    const saved = safeLocalStorage.getItem("priora_availability_settings");
    return saved ? JSON.parse(saved) : {
      classHours: 2,
      workingHours: 4,
      leaveDays: ["Sunday"],
      preferredStudyWindows: 5,
      dndHours: 2
    };
  });
  const [deferringTaskId, setDeferringTaskId] = useState<string | null>(null);
  const [deferConfirmation, setDeferConfirmation] = useState<{
    taskTitle: string;
    targetDate: string;
    prevWorkload: number;
    newWorkload: number;
  } | null>(null);
  const [ignoredRecommendations, setIgnoredRecommendations] = useState<string[]>([]);

  // Effort illusion states
  const [availableHours, setAvailableHours] = useState(4); // default 4 hours free today
  const [selectedFocusSlots, setSelectedFocusSlots] = useState<number[]>(() => {
    const saved = safeLocalStorage.getItem("priora_selected_focus_slots");
    return saved ? JSON.parse(saved) : [13, 14, 15, 16]; // Default: 1pm, 2pm, 3pm, 4pm
  });

  useEffect(() => {
    setAvailableHours(selectedFocusSlots.length);
    safeLocalStorage.setItem("priora_selected_focus_slots", JSON.stringify(selectedFocusSlots));
  }, [selectedFocusSlots]);

  // Capture Tab selection ("text" | "voice" | "extension" | "sharesheet")
  const [captureMethod, setCaptureMethod] = useState<"text" | "voice" | "extension" | "sharesheet">("text");

  // Extension & sharesheet mock states
  const [extensionSourceUrl, setExtensionSourceUrl] = useState("https://canvas.stanford.edu/courses/315");
  const [extensionSelectedText, setExtensionSelectedText] = useState("Syllabus: Finish final physics practice exam problems 4, 5, and 12 before mid-term tonight at 9 PM. Needs about 3 hours of concentration.");
  const [shareSheetText, setShareSheetText] = useState("WhatsApp from Study Group: Hey, did you do the chemistry lab writeup? Doc is due tonight at 11pm. We need to submit team checklist!");

  // Notifications, Preferences, AI Settings states
  const [prefPushNotifications, setPrefPushNotifications] = useState(true);
  const [prefEmailReports, setPrefEmailReports] = useState(false);
  const [prefCoachAlerts, setPrefCoachAlerts] = useState(true);

  const [prefFocusDuration, setPrefFocusDuration] = useState(25);
  const [prefQuoteReminder, setPrefQuoteReminder] = useState(true);
  const [prefInterfaceSounds, setPrefInterfaceSounds] = useState(false);

  const [prefCoachTone, setPrefCoachTone] = useState("Warm & Encouraging");
  const [prefAutoCorrection, setPrefAutoCorrection] = useState("Moderate");
  const [prefAutoDefer, setPrefAutoDefer] = useState(true);

  // Onboarding flow
  const [onboardingCompleted, setOnboardingCompleted] = useState(() => {
    return safeLocalStorage.getItem("priora_onboarding_done") === "true";
  });
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [selectedPersona, setSelectedPersona] = useState<"student" | "professional" | "entrepreneur" | null>("student");
  const [gcalConnected, setGcalConnected] = useState(false);
  const [gcalConnecting, setGcalConnecting] = useState(false);
  const [isFreshOnboarded, setIsFreshOnboarded] = useState(false);

  // Social Commitment Card Modal
  const [showCommitmentCard, setShowCommitmentCard] = useState(false);
  const [commitmentCheckInDone, setCommitmentCheckInDone] = useState(false);

  // Procrastination calibration & finger-printing
  const [procrastinationScore, setProcrastinationScore] = useState(65); // Default index out of 100

  // Dopamine Toast for micro-wins
  const [showDopamineToast, setShowDopamineToast] = useState(false);
  const [dopamineToastText, setDopamineToastText] = useState("");
  const [stressHoursSaved, setStressHoursSaved] = useState(() => {
    const saved = safeLocalStorage.getItem("priora_stress_saved");
    return saved ? parseFloat(saved) : 4.5;
  });

  // Category Theme Utility
  const getCategoryMeta = (category: TaskCategory) => {
    switch (category) {
      case "Work":
        return { 
          bg: "bg-blue-500/10 text-blue-400 border-blue-500/20", 
          dot: "bg-blue-500", 
          icon: Briefcase,
          accent: "#3b82f6"
        };
      case "Study":
        return { 
          bg: "bg-purple-500/10 text-purple-400 border-purple-500/20", 
          dot: "bg-purple-500", 
          icon: BookOpen,
          accent: "#a855f7" 
        };
      case "Health":
        return { 
          bg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", 
          dot: "bg-emerald-500", 
          icon: Heart,
          accent: "#10b981"
        };
      case "Personal":
        return { 
          bg: "bg-orange-500/10 text-orange-400 border-orange-500/20", 
          dot: "bg-orange-500", 
          icon: User,
          accent: "#f97316"
        };
      case "Finance":
        return { 
          bg: "bg-amber-500/10 text-amber-400 border-amber-500/20", 
          dot: "bg-amber-500", 
          icon: DollarSign,
          accent: "#f59e0b"
        };
      case "Housework":
        return { 
          bg: "bg-teal-500/10 text-teal-400 border-teal-500/20", 
          dot: "bg-teal-500", 
          icon: HomeIcon,
          accent: "#14b8a6"
        };
      default:
        return { 
          bg: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20", 
          dot: "bg-indigo-500", 
          icon: Coffee,
          accent: "#6366f1"
        };
    }
  };

  const handleToggleRule = (id: string) => {
    let ruleToSave: UserRule | null = null;
    setRules((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updatedRule = { ...r, enabled: !r.enabled };
          ruleToSave = updatedRule;
          return updatedRule;
        }
        return r;
      })
    );
    if (auth.currentUser && ruleToSave) {
      saveRule(ruleToSave);
    }
  };

  const triggerAIBreakdown = async (task: Task) => {
    try {
      const response = await fetch("/api/breakdown", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: task.title,
          category: task.category,
          deadline: task.deadline,
          effort_score: task.effort_score,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data && Array.isArray(data.steps)) {
          const generatedSteps = data.steps.map((text: string, sIdx: number) => ({
            id: `step-${Date.now()}-${sIdx}`,
            text,
            completed: false,
          }));
          setTasks((prev) =>
            prev.map((t) => {
              if (t.id === task.id) {
                const updated = { ...t, micro_steps: generatedSteps };
                if (auth.currentUser) {
                  saveTask(updated);
                }
                return updated;
              }
              return t;
            })
          );
        }
      }
    } catch (err) {
      console.error("Error breaking down task:", err);
    }
  };

  const handleOnboardingComplete = (
    personaChosen: "student" | "professional" | "entrepreneur", 
    selectedRuleIds: string[],
    customTasksText?: string
  ) => {
    setSelectedPersona(personaChosen);
    setRules(prev => prev.map(rule => {
      // If the rule is included in selection, enable it
      const match = selectedRuleIds.some(id => id.includes(rule.id) || rule.id.includes(id));
      return { ...rule, enabled: match };
    }));

    // Generate ranked plan ready to execute
    let initialOnboardingTasks: Task[] = [];
    
    if (customTasksText && customTasksText.trim()) {
      // User entered custom messy tasks! Parse them dynamically and prioritize.
      const lines = customTasksText.split("\n").map(l => l.trim()).filter(l => l.length > 0);
      
      initialOnboardingTasks = lines.slice(0, 5).map((line, idx) => {
        // Sequentially rank them
        const uScore = Math.max(5, 9.5 - idx * 1.2);
        const selectedCategory = personaChosen === "student" ? "Study" : "Work";
        
        return {
          id: `onboarding-task-${Date.now()}-${idx}`,
          title: line,
          category: selectedCategory as TaskCategory,
          urgency_score: parseFloat(uScore.toFixed(1)),
          effort_score: 6 - idx,
          risk_level: uScore >= 8 ? "High" : uScore >= 6 ? "Medium" : "Low",
          suggested_priority: uScore >= 8 ? "Critical" : uScore >= 6 ? "High" : "Medium",
          suggested_next_action: `Open workspace and outline first steps for "${line}"`,
          micro_steps: [],
          recommended_time_block: idx === 0 ? "10:00 - 11:30" : idx === 1 ? "13:00 - 14:30" : "15:00 - 16:30",
          explanation: "Prioritized immediately through active onboarding calibration filters.",
          status: "pending" as TaskStatus,
          date_created: new Date().toISOString(),
          deadline: idx === 0 ? "Due in 18 hours" : idx === 1 ? "Due in 3 days" : "Due in 1 week",
          deadline_proximity: 10 - idx * 2,
          dependency_impact: 8 - idx * 2,
          risk_score: 9 - idx * 2,
          user_preference_weight: 9 - idx,
          recommended_rank: idx + 1,
          reason_for_rank: idx === 0 ? "Due in 18 hours" : idx === 1 ? "Highest future impact" : "Can safely be delayed",
          recommended_start_time: idx === 0 ? "10:00 AM" : idx === 1 ? "01:00 PM" : "03:00 PM"
        };
      });
    }

    setTasks(initialOnboardingTasks);
    if (auth.currentUser) {
      saveTasksBulk(initialOnboardingTasks);
    } else {
      safeLocalStorage.setItem("priora_tasks_saved", JSON.stringify(initialOnboardingTasks));
    }

    setOnboardingCompleted(true);
    setIsFreshOnboarded(true);
    safeLocalStorage.setItem("priora_onboarding_done", "true");

    // Trigger real AI breakdown and prioritization
    if (initialOnboardingTasks.length > 0) {
      runServerSidePrioritization(initialOnboardingTasks);
      initialOnboardingTasks.forEach(task => {
        triggerAIBreakdown(task);
      });
    }
    
    setCoachMessages(prev => [
      ...prev,
      { 
        role: "assistant", 
        text: initialOnboardingTasks.length > 0 
          ? `🎯 Here is your plan! Based on your **${personaChosen.toUpperCase()}** archetype, we have run AI prioritization on your active backlogs. Ready to execute!`
          : `🎯 Welcome! Your Priora focus dashboard is set up and ready. Use the bottom bar to type or dictate tasks to get started!`
      }
    ]);
  };

  const handleAutoDeferOverload = () => {
    const activeToDefer = [...activeTasks];
    if (activeToDefer.length === 0) return;
    const lowestPriorityTask = activeToDefer[activeToDefer.length - 1];
    if (lowestPriorityTask) {
      setTasks(prev => prev.map(t => {
        if (t.id === lowestPriorityTask.id) {
          return {
            ...t,
            user_override_priority: "Low",
            user_override_time_block: "Deferred to tomorrow block",
            status: "blocked" as TaskStatus
          };
        }
        return t;
      }));
      setCoachMessages(prev => [
        ...prev,
        { role: "assistant", text: `🛡️ Effort Illusion Shield: Automatically deferred "${lowestPriorityTask.title}" to tomorrow block to keep your focus stress within healthy boundaries.` }
      ]);
    }
  };

  const handleAddRule = (text: string) => {
    if (!text.trim()) return;
    const newRule: UserRule = {
      id: `rule-${Date.now()}`,
      text: text.trim(),
      enabled: true,
      isDefault: false
    };
    setRules((prev) => [...prev, newRule]);
    if (auth.currentUser) {
      saveRule(newRule);
    }
  };

  const handleDeleteRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
    if (auth.currentUser) {
      deleteRule(id);
    }
  };

  const handleResetRules = async () => {
    setRules(INITIAL_RULES);
    if (auth.currentUser) {
      try {
        const rulesQ = query(collection(db, "rules"), where("userId", "==", auth.currentUser.uid));
        const rulesSnapshot = await getDocs(rulesQ);
        const batch = writeBatch(db);
        rulesSnapshot.forEach((docSnap) => {
          batch.delete(docSnap.ref);
        });
        INITIAL_RULES.forEach((rule) => {
          batch.set(doc(db, "rules", rule.id), { ...rule, userId: auth.currentUser!.uid });
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "rules/reset");
      }
    }
  };

  // Preload and hydrate cached user state (Firebase + safe LocalStorage fallback)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setIsLoadingDb(true);
        try {
          // 1. Fetch User Stats
          let loadedStats: UserStats;
          try {
            const userDoc = await getDoc(doc(db, "users", currentUser.uid));
            if (userDoc.exists()) {
              const d = userDoc.data();
              loadedStats = {
                completed_on_time: d.completed_on_time ?? 0,
                completed_with_delay: d.completed_with_delay ?? 0,
                procrastination_rescued: d.procrastination_rescued ?? 0,
                streak_days: d.streak_days ?? 0,
                last_activity_date: d.last_activity_date || ""
              };
            } else {
              loadedStats = {
                completed_on_time: 0,
                completed_with_delay: 0,
                procrastination_rescued: 0,
                streak_days: 0,
                last_activity_date: new Date().toDateString()
              };
              await setDoc(doc(db, "users", currentUser.uid), cleanObject({
                email: currentUser.email || "",
                displayName: currentUser.displayName || "",
                ...loadedStats,
                createdAt: new Date().toISOString()
              }));
            }
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, `users/${currentUser.uid}`);
            throw e;
          }
          setStats(loadedStats);

          // 2. Fetch User Rules
          let loadedRules: UserRule[] = [];
          try {
            const rulesQ = query(collection(db, "rules"), where("userId", "==", currentUser.uid));
            const rulesSnapshot = await getDocs(rulesQ);
            if (!rulesSnapshot.empty) {
              rulesSnapshot.forEach((docSnap) => {
                const d = docSnap.data();
                loadedRules.push({
                  id: d.id,
                  text: d.text,
                  enabled: d.enabled,
                  isDefault: d.isDefault || false
                });
              });
            } else {
              loadedRules = INITIAL_RULES.map(r => ({ ...r }));
              const rBatch = writeBatch(db);
              loadedRules.forEach((rule) => {
                rBatch.set(doc(db, "rules", rule.id), { ...rule, userId: currentUser.uid });
              });
              await rBatch.commit();
            }
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, "rules");
            throw e;
          }
          setRules(loadedRules);

          // 3. Fetch Tasks
          let loadedTasks: Task[] = [];
          try {
            const tasksQ = query(collection(db, "tasks"), where("userId", "==", currentUser.uid));
            const tasksSnapshot = await getDocs(tasksQ);
            if (!tasksSnapshot.empty) {
              tasksSnapshot.forEach((docSnap) => {
                const d = docSnap.data();
                loadedTasks.push({
                  id: d.id,
                  title: d.title,
                  category: d.category,
                  urgency_score: d.urgency_score,
                  effort_score: d.effort_score,
                  risk_level: d.risk_level,
                  suggested_priority: d.suggested_priority,
                  suggested_next_action: d.suggested_next_action,
                  micro_steps: d.micro_steps || [],
                  recommended_time_block: d.recommended_time_block,
                  explanation: d.explanation,
                  status: d.status,
                  date_created: d.date_created,
                  date_completed: d.date_completed || undefined,
                  user_override_priority: d.user_override_priority || null,
                  user_override_time_block: d.user_override_time_block || null,
                  user_notes: d.user_notes || "",
                  deadline: d.deadline || ""
                });
              });
              loadedTasks.sort((a, b) => new Date(b.date_created).getTime() - new Date(a.date_created).getTime());
            } else {
              loadedTasks = [];
            }
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, "tasks");
            throw e;
          }
          setTasks(loadedTasks);
        } catch (err) {
          console.error("Firestore data fetch failed:", err);
        } finally {
          setIsLoadingDb(false);
        }
      } else {
        // Fallback to guest mode
        const cachedTasks = safeLocalStorage.getItem("priora_tasks");
        const cachedRules = safeLocalStorage.getItem("priora_rules");
        const cachedStats = safeLocalStorage.getItem("priora_stats");

        if (cachedTasks) {
          try {
            setTasks(JSON.parse(cachedTasks));
          } catch (e) {
            console.error("Failed parsing cached tasks:", e);
          }
        } else {
          setTasks([]);
        }

        if (cachedRules) {
          try {
            setRules(JSON.parse(cachedRules));
          } catch (e) {
            setRules(INITIAL_RULES);
          }
        } else {
          setRules(INITIAL_RULES);
        }

        if (cachedStats) {
          try {
            setStats(JSON.parse(cachedStats));
          } catch (e) {
            // default fallback
          }
        } else {
          setStats({
            completed_on_time: 8,
            completed_with_delay: 2,
            procrastination_rescued: 5,
            streak_days: 4,
            last_activity_date: new Date().toDateString()
          });
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Sync state modifications
  useEffect(() => {
    safeLocalStorage.setItem("priora_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    safeLocalStorage.setItem("priora_rules", JSON.stringify(rules));
  }, [rules]);

  useEffect(() => {
    safeLocalStorage.setItem("priora_stats", JSON.stringify(stats));
  }, [stats]);

  // Track viewport changes for responsive layouts and mobile-only gestures
  useEffect(() => {
    const handleResize = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Keep Clock ticking
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Countdown timer clock
  useEffect(() => {
    let timer: any = null;
    if (timerRunning && timerSeconds > 0) {
      timer = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && timerRunning) {
      setTimerRunning(false);
      if (activeFocusTaskId) {
        handleCompleteTask(activeFocusTaskId);
        setCoachMessages((prev) => [
          ...prev,
          { role: 'assistant', text: "⏱️ Focus countdown block completed! Outstanding work. I have checked off this task on your executive schedule for you." }
        ]);
      }
    }
    return () => clearInterval(timer);
  }, [timerRunning, timerSeconds, activeFocusTaskId]);

  // Panic Mode Countdown timer clock
  useEffect(() => {
    let timer: any = null;
    if (panicTimerRunning && panicSecondsLeft > 0) {
      timer = setInterval(() => {
        setPanicSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (panicSecondsLeft === 0 && panicTimerRunning) {
      setPanicTimerRunning(false);
      setIsPanicMode(false);
      setCoachMessages((prev) => [
        ...prev,
        { role: 'assistant', text: "🚨 2-Hour Sprint completed! You successfully crushed inertia under fire. War-room mode deactivated." }
      ]);
    }
    return () => clearInterval(timer);
  }, [panicTimerRunning, panicSecondsLeft]);

  useEffect(() => {
    safeLocalStorage.setItem("priora_stress_saved", stressHoursSaved.toString());
  }, [stressHoursSaved]);

  useEffect(() => {
    safeLocalStorage.setItem("priora_onboarding_done", onboardingCompleted ? "true" : "false");
  }, [onboardingCompleted]);

  useEffect(() => {
    const getTodayWeekday = () => {
      // In this preview sandbox we use June 29, 2026, which is Monday
      const fixedDate = new Date("2026-06-29T12:00:00");
      return fixedDate.toLocaleDateString("en-US", { weekday: "long" });
    };

    const isLeaveDay = availabilitySettings.leaveDays.includes(getTodayWeekday());
    if (isLeaveDay) {
      setAvailableHours(0);
      setSelectedFocusSlots([]);
    } else {
      const remainingHours = Math.max(0, 16 - availabilitySettings.classHours - availabilitySettings.workingHours - availabilitySettings.dndHours);
      const calculated = Math.min(availabilitySettings.preferredStudyWindows, remainingHours);
      setAvailableHours(calculated);
      
      // Sync selectedFocusSlots if its length doesn't match the new calculated capacity
      // Default: select slots starting from 1pm (13) up to the calculated size
      setSelectedFocusSlots((prev) => {
        if (prev.length === calculated) return prev;
        const newSlots = [];
        for (let i = 0; i < calculated; i++) {
          newSlots.push(13 + i); // afternoon slots (1pm, 2pm, etc.)
        }
        return newSlots;
      });
    }
    safeLocalStorage.setItem("priora_availability_settings", JSON.stringify(availabilitySettings));
  }, [availabilitySettings]);

  const handleTriggerPanic = () => {
    setPanicSecondsLeft(7200); // 2 hour sprint
    setPanicTimerRunning(true);
    setIsPanicMode(true);
  };

  // Handle Coach Input Generation (Analyze messy statements)
  const handleDictateInput = async (customText?: string) => {
    const targetText = customText || inputText;
    if (!targetText.trim()) return;

    // Append to message history
    setCoachMessages((prev) => [...prev, { role: 'user', text: targetText }]);
    setInputText("");
    setIsAnalyzing(true);
    setApiError(null);

    const activePrefStrings = rules.filter((r) => r.enabled).map((r) => r.text);
    const existingBrief = tasks
      .map((t) => `- [${t.category}] ${t.title} (${t.status}, recommended priority: ${t.suggested_priority})`)
      .join("\n");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: targetText,
          preferences: activePrefStrings,
          currentTime: currentTime.toISOString(),
          existingTasksSummary: existingBrief,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed communicating with backend.");
      }

      const data = await response.json();
      if (data && Array.isArray(data.tasks)) {
        // Convert parsed array items
        const parsedItems: Task[] = data.tasks.map((parsed: any, idx: number) => ({
          id: `task-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
          title: parsed.title || "Unnamed Task Entry",
          category: (parsed.category as TaskCategory) || "Personal",
          urgency_score: typeof parsed.urgency_score === "number" ? parsed.urgency_score : 5,
          effort_score: typeof parsed.effort_score === "number" ? parsed.effort_score : 5,
          risk_level: parsed.risk_level || "Medium",
          suggested_priority: (parsed.suggested_priority as TaskPriority) || "Medium",
          suggested_next_action: parsed.suggested_next_action || "Set up references and review target goals",
          micro_steps: Array.isArray(parsed.micro_steps)
            ? parsed.micro_steps.map((text: string, sIdx: number) => ({
                id: `step-${Date.now()}-${idx}-${sIdx}`,
                text,
                completed: false,
              }))
            : [],
          recommended_time_block: "",
          explanation: parsed.explanation || "Dynamically aligned with active scheduling guidelines.",
          status: "pending",
          date_created: new Date().toISOString(),
          deadline: parsed.deadline || "Dynamic targets"
        }));

        const combinedTasks = [...parsedItems, ...tasks];
        setTasks(combinedTasks);
        if (auth.currentUser) {
          saveTasksBulk(parsedItems);
        }

        await runServerSidePrioritization(combinedTasks);

        const topTitles = parsedItems.slice(0, 3).map((t) => t.title).join(", ");
        const coachRemarks =
          parsedItems.length === 1
            ? `Added "${parsedItems[0].title}" to your plan. Open Dashboard to see your ranked queue, or Planner to adjust time blocks.`
            : `Added ${parsedItems.length} tasks to your plan (${topTitles}${parsedItems.length > 3 ? ", …" : ""}). Open Dashboard to see your ranked queue, or Planner to adjust time blocks on the timeline.`;

        setCoachMessages((prev) => [...prev, { role: "assistant", text: coachRemarks }]);
        setActiveSidebarTab("Dashboard");

        // Boost activity stats
        const todayStr = new Date().toDateString();
        if (stats.last_activity_date !== todayStr) {
          const updatedStats = {
            ...stats,
            streak_days: stats.streak_days + 1,
            last_activity_date: todayStr
          };
          setStats(updatedStats);
          if (auth.currentUser) {
            saveStats(updatedStats);
          }
        }

      } else {
        throw new Error("Received incomplete schema from backend analyzer.");
      }
    } catch (err: any) {
      console.error(err);
      setApiError(err.message);
      setCoachMessages((prev) => [...prev, { role: "assistant", text: `I encountered an issue parsing that: "${err.message}". However, you can add it manually using the "+ Add Task" modal at the top anytime!` }]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendBottomInput = async () => {
    if (!bottomInputText.trim()) return;
    const textToSend = bottomInputText;
    setBottomInputText("");
    await handleDictateInput(textToSend);
  };

  const handleSendMessageToCoach = async (userMessage: string) => {
    if (!userMessage.trim()) return;

    setCoachMessages((prev) => [...prev, { role: 'user', text: userMessage }]);
    setIsAnalyzing(true);

    const normalizedMsg = userMessage.toLowerCase().trim();

    // 1. "What should I do now?"
    if (normalizedMsg.includes("do now") || normalizedMsg.includes("what should i do")) {
      setTimeout(() => {
        const topTask = activeTasks[0];
        let reply = "";
        if (topTask) {
          reply = `🎯 **Your absolute #1 focus target right now is:**\n\n### **${topTask.title}**\n\n- **Category:** ${topTask.category}\n- **Slot:** ${topTask.user_override_time_block || topTask.recommended_time_block}\n- **Deadline:** ${topTask.deadline || "Tonight"}\n\n**Immediate physical action to bypass starting friction:**\n👉 **${topTask.suggested_next_action || "Open resources and start deep work."}**\n\nClick the **Start Focus Session** button in your recommended focus card above to lock down distractions and initiate your focus loop!`;
        } else {
          reply = "✨ **All clear!** There are no active tasks in your execution operating system queue today. Dump new tasks into the input below to schedule your next sprint.";
        }
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
        setIsAnalyzing(false);
      }, 600);
      return;
    }

    // 2. "Why is this task first?"
    if (normalizedMsg.includes("why is this task first") || normalizedMsg.includes("why first") || normalizedMsg.includes("why this task")) {
      setTimeout(() => {
        const topTask = activeTasks[0];
        let reply = "";
        if (topTask) {
          reply = `⚖️ **Prioritization Breakdown for: "${topTask.title}"**\n\nPriora's central execution engine calculated that this task holds your highest leverage due to these factors:\n\n- **Urgency score:** ${topTask.urgency_score}/10\n- **Deadline proximity:** ${topTask.deadline_proximity ?? 8}/10 (Due: ${topTask.deadline || "Tonight"})\n- **Risk of procrastination:** ${topTask.risk_score ?? 7}/10\n- **User rules applied:** ${rules.filter(r => r.enabled).length} rules calibrated\n\n**AI Rationale:**\n*"${topTask.reason_for_rank || topTask.explanation || "This task represents your most immediate risk path and maximum downstream value output if completed now."}"*`;
        } else {
          reply = "There is no task currently positioned first because your queue is completely clear! Type a messy task list below to let the prioritization engine configure one.";
        }
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
        setIsAnalyzing(false);
      }, 600);
      return;
    }

    // 3. "What can be deferred?"
    if (normalizedMsg.includes("deferred") || normalizedMsg.includes("defer") || normalizedMsg.includes("what can i defer")) {
      setTimeout(() => {
        const deferrable = activeTasks.slice(1).sort((a, b) => (a.urgency_score || 0) - (b.urgency_score || 0));
        let reply = "";
        if (deferrable.length > 0) {
          reply = `💤 **The following lower-value items can be deferred to reduce cognitive load:**\n\n${deferrable.slice(0, 3).map((t, i) => `${i + 1}. **${t.title}** (Urgency: ${t.urgency_score}/10)\n   *Reason to defer: ${t.reason_for_rank || "Can safely be postponed to protect higher value focus windows."}*`).join("\n\n")}\n\nTo postpone any of these, click on the task card and click **Defer Task** to shift them out of today's focus sprints automatically.`;
        } else {
          reply = "All active tasks on your plate are high-urgency and cannot be deferred without risking immediate deadline penalties today!";
        }
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
        setIsAnalyzing(false);
      }, 600);
      return;
    }

    // 4. "Can I finish everything today?"
    if (normalizedMsg.includes("finish everything") || normalizedMsg.includes("can i finish") || normalizedMsg.includes("everything today")) {
      setTimeout(() => {
        const count = activeTasks.length;
        const totalEstimatedTime = activeTasks.reduce((sum, t) => sum + (t.effort_score || 5) * 0.4, 0);
        let reply = "";
        if (count === 0) {
          reply = "Your schedule is empty, so yes, you have 100% capacity free today!";
        } else if (totalEstimatedTime > availableHours) {
          reply = `⚠️ **Cognitive Capacity Alert:**\n\nYou have **${count} active tasks** requiring approximately **${totalEstimatedTime.toFixed(1)} focus hours** to complete, but you only have **${availableHours} hours** left in your calendar today.\n\n**Recommendation:**\n1. Defer lower urgency tasks using the Defer button.\n2. Or, click the **Enter Panic Mode** action below to block out distractions and sprint on your #1 target.`;
        } else {
          reply = `✅ **Calendar Capacity Safe:**\n\nYour active sprint demands around **${totalEstimatedTime.toFixed(1)} focus hours** and you have **${availableHours} hours** left today. You are fully calibrated for a high-probability completion rate today. Stay focused!`;
        }
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
        setIsAnalyzing(false);
      }, 600);
      return;
    }

    // 5. "Rebuild my schedule"
    if (normalizedMsg.includes("rebuild my schedule") || normalizedMsg.includes("rebuild schedule") || normalizedMsg.includes("rebuild")) {
      try {
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: "🔄 **Re-calibrating Prioritization Engine...** Accessing database, active user preferences, and real-time urgency metrics..." }]);
        await runServerSidePrioritization(tasks);
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: "🚀 **Schedule Rebuilt!** All relative rankings, start slots, and anti-inertia microsteps are now freshly calibrated with your active operating system rules." }]);
      } catch (err: any) {
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: "Prioritization re-calibration failed. Please check internet connection or manually adjust task metrics." }]);
      } finally {
        setIsAnalyzing(false);
      }
      return;
    }

    // 6. "Enter panic mode"
    if (normalizedMsg.includes("panic mode") || normalizedMsg.includes("enter panic")) {
      setTimeout(() => {
        setIsPanicMode(true);
        setIsChatOpen(false);
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: "🚨 **Initiating Panic Mode Overlay...** Distraction filters engaged. Focus locked on #1 priority target." }]);
        setIsAnalyzing(false);
      }, 400);
      return;
    }

    // Default fallback to existing Gemini analyze endpoint
    const activePrefStrings = rules.filter((r) => r.enabled).map((r) => r.text);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: userMessage,
          preferences: activePrefStrings,
          currentTime: currentTime.toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error("Network error");
      }

      const data = await response.json();
      if (data && Array.isArray(data.tasks) && data.tasks.length > 0) {
        const formattedNewTasks: Task[] = data.tasks.map((parsed: any, idx: number) => ({
          id: `task-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
          title: parsed.title || "Unnamed Task Entry",
          category: (parsed.category as TaskCategory) || "Personal",
          urgency_score: typeof parsed.urgency_score === "number" ? parsed.urgency_score : 5,
          effort_score: typeof parsed.effort_score === "number" ? parsed.effort_score : 5,
          risk_level: parsed.risk_level || "Medium",
          suggested_priority: (parsed.suggested_priority as TaskPriority) || "Medium",
          suggested_next_action: parsed.suggested_next_action || "Set up references and review target goals",
          micro_steps: Array.isArray(parsed.micro_steps)
            ? parsed.micro_steps.map((text: string, sIdx: number) => ({
                id: `step-${Date.now()}-${idx}-${sIdx}`,
                text,
                completed: false,
              }))
            : [],
          recommended_time_block: parsed.recommended_time_block || "14:00 - 15:30",
          explanation: parsed.explanation || "Dynamically aligned with active scheduling guidelines.",
          status: "pending",
          date_created: new Date().toISOString(),
          deadline: parsed.deadline || "Dynamic targets"
        }));

        const firstTask = formattedNewTasks[0];
        const nextAction = firstTask.suggested_next_action || "Start focusing on your target task.";
        const explanation = firstTask.explanation || "I've structured this to reduce friction and bypass initial inertia.";
        
        // Save the newly analyzed task into the database/state!
        const updatedTasks = [...formattedNewTasks, ...tasks];
        setTasks(updatedTasks);
        await saveTasksBulk(formattedNewTasks);
        
        const aiResponseText = `I have parsed your statement and integrated **${formattedNewTasks.length} new task(s)** into your priorities!\n\n**Immediate recommendation:** ${explanation}\n\nImmediate next action to bypass inertia: **${nextAction}**`;
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: aiResponseText }]);
        setActiveSidebarTab("Dashboard");
        
        // Trigger server-side prioritization alignment
        runServerSidePrioritization(updatedTasks);
      } else {
        setCoachMessages((prev) => [...prev, { role: 'assistant', text: "I have registered your thoughts, but I didn't extract any specific, actionable tasks from them. Let me know if you want to rebuild your schedule or tackle a specific objective!" }]);
      }
    } catch (err) {
      console.error("Coach API error:", err);
      setCoachMessages((prev) => [
        ...prev,
        { role: 'assistant', text: "Google Gemini is currently experiencing extreme demand — please try again." }
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleMicClickInBottomBar = () => {
    setIsVoiceModalOpen(true);
  };

  // Task controllers
  const handleToggleStep = (taskId: string, stepId: string) => {
    let taskToSave: Task | null = null;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const updated = (t.micro_steps || []).map((s) =>
            s.id === stepId ? { ...s, completed: !s.completed } : s
          );
          const updatedTask = { ...t, micro_steps: updated };
          taskToSave = updatedTask;
          return updatedTask;
        }
        return t;
      })
    );
    if (auth.currentUser && taskToSave) {
      saveTask(taskToSave);
    }
  };

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    let taskToSave: Task | null = null;
    let nextStats: UserStats | null = null;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const completedAt = newStatus === "completed" ? new Date().toISOString() : undefined;
          
          if (newStatus === "completed" && t.status !== "completed") {
            const isRescued = t.risk_level === "High";
            const updatedStats = {
              ...stats,
              completed_on_time: stats.completed_on_time + 1,
              procrastination_rescued: isRescued ? stats.procrastination_rescued + 1 : stats.procrastination_rescued,
            };
            nextStats = updatedStats;
            setStats(updatedStats);

            // Trigger dopamine celebration
            const hoursSaved = (t.effort_score || 5) * 0.5;
            setStressHoursSaved((prev) => {
              const val = prev + hoursSaved;
              safeLocalStorage.setItem("priora_stress_saved", val.toString());
              return val;
            });
            setDopamineToastText(`🎉 Crushed: "${t.title}". Saved ${hoursSaved}h of impending anxiety!`);
            setShowDopamineToast(true);
            setTimeout(() => {
              setShowDopamineToast(false);
            }, 4500);

            setCoachMessages((prevMsgs) => [
              ...prevMsgs,
              { role: 'assistant', text: `🎉 Outstanding! You completed "**${t.title}**". ${isRescued ? "That was labeled as a high procrastination risk! You successfully broke inertia." : "Consistent output guarantees low friction daily!"}` }
            ]);
          }

          const updatedTask = { ...t, status: newStatus, date_completed: completedAt };
          taskToSave = updatedTask;
          return updatedTask;
        }
        return t;
      })
    );
    if (auth.currentUser) {
      if (taskToSave) saveTask(taskToSave);
      if (nextStats) saveStats(nextStats);
    }
  };

  const handleCompleteTask = (taskId: string) => {
    handleStatusChange(taskId, "completed");
  };

  const handleDeferTaskInPanic = (taskId: string) => {
    let taskToSave: Task | null = null;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const updated = {
            ...t,
            user_override_time_block: "Tomorrow",
            urgency_score: Math.max(1, t.urgency_score - 4)
          };
          taskToSave = updated;
          return updated;
        }
        return t;
      })
    );
    if (auth.currentUser && taskToSave) {
      saveTask(taskToSave);
    }
    setCoachMessages((prev) => [
      ...prev,
      { role: "assistant", text: "Task deferred from tactical war-room to tomorrow. Emergency list updated." }
    ]);
  };

  const getAiSuggestedDate = (allTasks: Task[]) => {
    const dates = ["2026-06-30", "2026-07-01", "2026-07-02", "2026-07-03", "2026-07-04", "2026-07-05"];
    let minLoad = Infinity;
    let bestDate = "2026-06-30";
    for (const d of dates) {
      const load = allTasks
        .filter(t => t.status !== "completed" && t.scheduled_date === d)
        .reduce((sum, t) => sum + (t.effort_score || 5) * 0.5, 0);
      if (load < minLoad) {
        minLoad = load;
        bestDate = d;
      }
    }
    return { date: bestDate, load: minLoad };
  };

  const [customDeferDate, setCustomDeferDate] = useState("2026-07-01");

  const handleInitiateDefer = (taskId: string) => {
    setDeferringTaskId(taskId);
  };

  const handleExecuteDefer = (taskId: string, targetOption: "tomorrow" | "weekend" | "custom" | "ai", customDateStr?: string) => {
    const taskToDefer = tasks.find(t => t.id === taskId);
    if (!taskToDefer) return;

    let targetDateString = "";
    let displayTargetDate = "";

    if (targetOption === "tomorrow") {
      targetDateString = "2026-06-30";
      displayTargetDate = "June 30";
    } else if (targetOption === "weekend") {
      targetDateString = "2026-07-04"; // Saturday July 4
      displayTargetDate = "July 4";
    } else if (targetOption === "custom") {
      if (!customDateStr) return;
      targetDateString = customDateStr;
      const d = new Date(customDateStr + "T12:00:00");
      displayTargetDate = d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
    } else if (targetOption === "ai") {
      const aiSug = getAiSuggestedDate(tasks);
      targetDateString = aiSug.date;
      const d = new Date(aiSug.date + "T12:00:00");
      displayTargetDate = d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
    }

    // Workload calculation (Today is Monday, June 29, 2026)
    const todayIso = new Date().toISOString().slice(0, 10);
    const currentTodayActive = tasks.filter(t => t.status !== "completed" && (!t.scheduled_date || t.scheduled_date === todayIso));
    const prevWorkload = currentTodayActive.reduce((sum, t) => sum + (t.effort_score || 5) * 0.5, 0);
    const taskEffort = (taskToDefer.effort_score || 5) * 0.5;
    const newWorkload = Math.max(0, prevWorkload - taskEffort);

    let updatedTask: Task | null = null;
    setTasks(prev => 
      prev.map(t => {
        if (t.id === taskId) {
          updatedTask = {
            ...t,
            scheduled_date: targetDateString,
            user_override_time_block: "", // Shift out of focus slot
            urgency_score: Math.max(1, t.urgency_score - 2), // Recalculate: Urgency score drops because deferred
            risk_level: t.urgency_score - 2 <= 4 ? "Low" : t.urgency_score - 2 <= 7 ? "Medium" : "High" // Recalculate risk
          };
          return updatedTask;
        }
        return t;
      })
    );

    setDeferringTaskId(null);
    setDeferConfirmation({
      taskTitle: taskToDefer.title,
      targetDate: displayTargetDate,
      prevWorkload: prevWorkload,
      newWorkload: newWorkload
    });

    if (auth.currentUser && updatedTask) {
      saveTask(updatedTask);
    }
  };

  const handleDeleteTask = (id: string) => {
    if (activeFocusTaskId === id) {
      setActiveFocusTaskId(null);
      setTimerRunning(false);
    }
    if (selectedTaskId === id) {
      setSelectedTaskId(null);
    }
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (auth.currentUser) {
      deleteTask(id);
    }
  };

  // Open task override inline
  const handleOpenOverride = (task: Task) => {
    setIsDeferring(task.id);
    setOverridePriority(task.user_override_priority || task.suggested_priority);
    setOverrideTimeBlock(task.user_override_time_block || task.recommended_time_block);
  };

  const handleSaveOverride = (taskId: string) => {
    let taskToSave: Task | null = null;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const updatedTask = {
            ...t,
            user_override_priority: overridePriority,
            user_override_time_block: overrideTimeBlock,
          };
          taskToSave = updatedTask;
          return updatedTask;
        }
        return t;
      })
    );
    setIsDeferring(null);
    setCoachMessages((prev) => [
      ...prev,
      { role: "assistant", text: `I've updated the planning constraints according to your preference rules. Strategic alignment sustained.` }
    ]);
    if (auth.currentUser && taskToSave) {
      saveTask(taskToSave);
    }
  };

  const runServerSidePrioritization = async (currentTasks: Task[]): Promise<Task[]> => {
    setIsAnalyzing(true);
    try {
      const activePrefStrings = rules.filter((r) => r.enabled).map((r) => r.text);
      const response = await fetch("/api/prioritize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tasks: currentTasks,
          preferences: activePrefStrings,
          currentTime: currentTime.toISOString(),
          availableHours: availableHours,
        }),
      });

      if (!response.ok) {
        throw new Error("Prioritization endpoint failed");
      }

      const data = await response.json();
      if (data && Array.isArray(data.prioritizedTasks)) {
        const updatedTasks = currentTasks.map((t) => {
          const prioritized = data.prioritizedTasks.find((p: any) => p.id === t.id);
          if (prioritized) {
            return {
              ...t,
              suggested_priority: prioritized.suggested_priority as TaskPriority,
              recommended_time_block: prioritized.recommended_time_block,
              urgency_score: prioritized.urgency_score,
              effort_score: prioritized.effort_score,
              risk_level: prioritized.risk_level,
              suggested_next_action: prioritized.suggested_next_action,
              explanation: prioritized.explanation,
              ai_confidence_score: prioritized.ai_confidence_score,
              deadline_proximity: prioritized.deadline_proximity,
              dependency_impact: prioritized.dependency_impact,
              risk_score: prioritized.risk_score,
              user_preference_weight: prioritized.user_preference_weight,
              recommended_rank: prioritized.recommended_rank,
              reason_for_rank: prioritized.reason_for_rank,
              recommended_start_time: prioritized.recommended_start_time,
            };
          }
          return t;
        });

        setTasks(updatedTasks);
        if (auth.currentUser) {
          await saveTasksBulk(updatedTasks);
        } else {
          safeLocalStorage.setItem("priora_tasks_saved", JSON.stringify(updatedTasks));
        }
        return updatedTasks;
      }
    } catch (err) {
      console.error("Failed to run server-side prioritization:", err);
    } finally {
      setIsAnalyzing(false);
    }
    return currentTasks;
  };

  const handleAssignTimeBlock = (taskId: string, timeBlock: string) => {
    let taskToSave: Task | null = null;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const updated = {
            ...t,
            user_override_time_block: timeBlock,
          };
          taskToSave = updated;
          return updated;
        }
        return t;
      })
    );
    if (auth.currentUser && taskToSave) {
      saveTask(taskToSave);
    }
    setCoachMessages((prev) => [
      ...prev,
      { role: "assistant", text: `Rescheduled task slot to "${timeBlock}". Timeline synced.` }
    ]);
  };

  // Manual Creation
  const handleCreateManualTask = (e: FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    const riskVal = manualEffort >= 7 || manualUrgency >= 8 ? "High" : manualEffort >= 4 ? "Medium" : "Low";

    const newTask: Task = {
      id: `task-manual-${Date.now()}`,
      title: manualTitle,
      category: manualCategory,
      urgency_score: Number(manualUrgency),
      effort_score: Number(manualEffort),
      risk_level: riskVal,
      suggested_priority: manualPriority,
      suggested_next_action: "Set up references and declare starting boundaries.",
      micro_steps: [],
      recommended_time_block: "",
      explanation: "Manually established action card dynamically scheduled.",
      status: "pending",
      date_created: new Date().toISOString(),
      deadline: manualDeadline
    };

    const updatedTasksList = [newTask, ...tasks];
    setTasks(updatedTasksList);
    setManualTitle("");
    setShowManualForm(false);
    setCoachMessages((prev) => [
      ...prev,
      { role: "assistant", text: `Manually added "**${newTask.title}**" as an unscheduled backlog. Use the Focus Timeline below to budget it.` }
    ]);
    if (auth.currentUser) {
      saveTask(newTask);
    }
    triggerAIBreakdown(newTask);
    runServerSidePrioritization(updatedTasksList);
  };

  // Launch Focus Companion widget
  const handleStartTimer = (task: Task) => {
    setActiveFocusTaskId(task.id);
    setTimerSeconds(1500);
    setTimerTotal(1500);
    setTimerRunning(true);
    setCoachMessages((prev) => [
      ...prev,
      { role: "assistant", text: `Engaged focus focus-timer block for '**${task.title}**'. Take standard lightweight steps right away to break procrastination inertia!` }
    ]);
  };

  // Filters and priority resolving
  const getTaskPriorityWeight = (t: Task) => {
    const p = t.user_override_priority || t.suggested_priority;
    if (p === "Critical") return 4;
    if (p === "High") return 3;
    if (p === "Medium") return 2;
    return 1;
  };

  const getFilteredTasks = () => {
    return tasks.filter((t) => {
      if (!searchQuery.trim()) return true;
      return (
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.suggested_priority.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  };

  const filteredTasks = getFilteredTasks();
  const activeTasks = filteredTasks
    .filter((t) => t.status !== "completed")
    .sort((a, b) => {
      // Sort by recommended_rank ascending if both exist
      const rankA = a.recommended_rank;
      const rankB = b.recommended_rank;
      if (rankA !== undefined && rankA !== null && rankB !== undefined && rankB !== null) {
        return rankA - rankB;
      }
      if (rankA !== undefined && rankA !== null) return -1;
      if (rankB !== undefined && rankB !== null) return 1;

      // Sort priority weight high to low, then urgency score high to low
      const pDiff = getTaskPriorityWeight(b) - getTaskPriorityWeight(a);
      if (pDiff !== 0) return pDiff;
      return b.urgency_score - a.urgency_score;
    });

  const completedTasks = filteredTasks.filter((t) => t.status === "completed");

  const todayDateString = new Date().toISOString().slice(0, 10);

  // Today vs. Deferred queues
  const todayActiveTasks = activeTasks.filter(
    (t) => !t.scheduled_date || t.scheduled_date === todayDateString
  );
  const todayCompletedTasks = completedTasks.filter(
    (t) => !t.scheduled_date || t.scheduled_date === todayDateString
  );
  const deferredActiveTasks = activeTasks.filter(
    (t) => t.scheduled_date && t.scheduled_date !== todayDateString
  );
  const deferredCompletedTasks = completedTasks.filter(
    (t) => t.scheduled_date && t.scheduled_date !== todayDateString
  );

  const requiredHoursToday = todayActiveTasks.reduce((acc, t) => acc + (t.effort_score * 0.5), 0);

  // Top critical task recommendation context (Only for today's tasks!)
  const topTaskRecommendation = todayActiveTasks[0] || null;

  // Selected task model details
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  // Analytics Helpers (Filtered for today's focus window)
  const todayTotalCount = todayActiveTasks.length + todayCompletedTasks.length;
  const percentageCompleted = todayTotalCount > 0 
    ? Math.round((todayCompletedTasks.length / todayTotalCount) * 100) 
    : 0;
  const highRiskTasksCount = todayActiveTasks.filter((t) => t.risk_level === "High").length;
  
  // Dynamic time block mapping
  const timelineHours = [
    { label: "09:00", block: "Morning Slot (10:00 AM - 10:30 AM)", hours: "09:00 - 10:00" },
    { label: "10:00", block: "Morning block (9:00 AM - 10:30 AM)", hours: "10:00 - 11:00" },
    { label: "11:00", block: "10:30 - 11:30", hours: "11:00 - 12:00" },
    { label: "12:00", block: "Mid-day check", hours: "12:00 - 13:00" },
    { label: "13:00", block: "13:00 - 14:30", hours: "13:00 - 14:00" },
    { label: "14:00", block: "Afternoon Block (2 PM - 4 PM)", hours: "14:00 - 15:30" },
    { label: "15:00", block: "Upcoming hour block", hours: "15:00 - 16:00" },
    { label: "16:00", block: "Late afternoon block", hours: "16:00 - 17:00" },
    { label: "17:00", block: "17:00 - 18:00", hours: "17:00 - 18:00" },
    { label: "18:00", block: "Evening focused block (6 PM - 7:30 PM)", hours: "18:00 - 19:30" },
    { label: "19:00", block: "Tonight (7:30 PM - 9:00 PM)", hours: "19:00 - 20:30" },
    { label: "20:00", block: "Evening block (7:00 PM - 8:30 PM)", hours: "20:00 - 21:00" },
    { label: "21:00", block: "Late night study session", hours: "21:00 - 22:30" },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#090d16] text-[#f1f5f9] antialiased font-sans select-none">
      
      {/* Dynamic Overlays and global toasts */}
      {!onboardingCompleted && (
        <OnboardingWizard onComplete={handleOnboardingComplete} />
      )}

      <PanicModeOverlay
        isOpen={isPanicMode}
        onClose={() => setIsPanicMode(false)}
        activeTasks={activeTasks}
        onCompleteTask={(id) => handleStatusChange(id, "completed")}
        onToggleStep={handleToggleStep}
        onDeferTask={handleDeferTaskInPanic}
        secondsLeft={panicSecondsLeft}
        setSecondsLeft={setPanicSecondsLeft}
        timerRunning={panicTimerRunning}
        setTimerRunning={setPanicTimerRunning}
      />

      <CommitmentCardModal
        isOpen={showCommitmentCard}
        onClose={() => setShowCommitmentCard(false)}
        tasks={activeTasks}
        streakDays={stats.streak_days}
      />

      <VoiceCaptureModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onGeneratePlan={handleDictateInput}
        isAnalyzing={isAnalyzing}
      />

      <DopamineToast
        show={showDopamineToast}
        message={dopamineToastText}
      />
      
      {/* ========================================== */}
      {/* LEFT SIDEBAR: Match image visual mockup */}
      {/* ========================================== */}
      <aside className="hidden md:flex md:w-16 lg:w-[240px] bg-[#0d1220] border-r border-slate-800/80 flex-col justify-between shrink-0 transition-all duration-300">
        
        {/* Workspace info & Search */}
        <div className="p-2 lg:p-4 space-y-4">
          <div className="flex items-center justify-center lg:justify-between p-2 rounded-xl bg-[#161B2E] border border-slate-800">
            <div className="flex items-center space-x-0 lg:space-x-2.5">
              <div className="h-8 w-8 rounded-lg bg-[#7C3AED]/10 flex items-center justify-center text-[#7C3AED] font-bold text-sm tracking-widest border border-[#7C3AED]/20 shrink-0">
                P
              </div>
              <div className="text-left lg:block hidden">
                <span className="text-sm font-bold text-white block">Workspace</span>
                <span className="text-[14px] text-slate-400 font-medium block">Personal Premium</span>
              </div>
            </div>
            <div className="flex-col space-y-0.5 text-right font-mono text-[14px] text-slate-500 lg:flex hidden">
              <span className="text-[#7C3AED] font-bold">PRO</span>
            </div>
          </div>

          {/* Quick Search */}
          <div className="relative lg:block hidden">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-[14px] bg-slate-950/70 border border-slate-800 rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-hidden focus:border-[#7C3AED]"
            />
          </div>

          {/* Core Navigation Options */}
          <div className="space-y-1">
            <span className="text-[14px] text-slate-400 pl-2 pb-1 lg:block hidden">Navigation</span>
            
            <button
              id="sidebar-btn-dashboard"
              onClick={() => setActiveSidebarTab("Dashboard")}
              className={`w-full flex items-center justify-center lg:justify-between px-2 py-2 lg:px-3 rounded-lg text-[14px] font-medium transition cursor-pointer ${
                activeSidebarTab === "Dashboard" 
                  ? "bg-slate-800 text-white border-l-2 border-[#7C3AED]" 
                  : "text-slate-400 hover:text-white hover:bg-slate-900/40"
              }`}
              title="Dashboard"
            >
              <div className="flex items-center space-x-0 lg:space-x-2.5">
                <TrendingUp className="h-4 w-4 text-[#7C3AED] shrink-0" />
                <span className="lg:block hidden truncate">Dashboard</span>
              </div>
              <span className="lg:block hidden text-[14px] font-bold text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded-sm shrink-0">
                {activeTasks.length}
              </span>
            </button>

            <button
              id="sidebar-btn-planner"
              onClick={() => setActiveSidebarTab("Planner")}
              className={`w-full flex items-center justify-center lg:justify-start px-2 py-2 lg:px-3 rounded-lg text-[14px] font-medium transition cursor-pointer ${
                activeSidebarTab === "Planner" 
                  ? "bg-slate-800 text-white border-l-2 border-[#7C3AED]" 
                  : "text-slate-400 hover:text-white hover:bg-slate-900/40"
              }`}
              title="Planner"
            >
              <div className="flex items-center space-x-0 lg:space-x-2.5">
                <Calendar className="h-4 w-4 text-indigo-400 shrink-0" />
                <span className="lg:block hidden truncate">Planner</span>
              </div>
            </button>

            <button
              id="sidebar-btn-rules"
              onClick={() => setActiveSidebarTab("Rules")}
              className={`w-full flex items-center justify-center lg:justify-start px-2 py-2 lg:px-3 rounded-lg text-[14px] font-medium transition cursor-pointer ${
                activeSidebarTab === "Rules" 
                  ? "bg-slate-800 text-white border-l-2 border-[#7C3AED]" 
                  : "text-slate-400 hover:text-white hover:bg-slate-900/40"
              }`}
              title="Rules"
            >
              <div className="flex items-center space-x-0 lg:space-x-2.5">
                <Sliders className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="lg:block hidden truncate">Rules</span>
              </div>
            </button>

            <button
              id="sidebar-btn-brain"
              onClick={() => setActiveSidebarTab("Brain")}
              className={`w-full flex items-center justify-center lg:justify-start px-2 py-2 lg:px-3 rounded-lg text-[14px] font-medium transition cursor-pointer ${
                activeSidebarTab === "Brain" 
                  ? "bg-slate-800 text-white border-l-2 border-[#7C3AED]" 
                  : "text-slate-400 hover:text-white hover:bg-slate-900/40"
              }`}
              title="Brain"
            >
              <div className="flex items-center space-x-0 lg:space-x-2.5">
                <Brain className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="lg:block hidden truncate">Brain</span>
              </div>
            </button>

            <button
              id="sidebar-btn-profile"
              onClick={() => setActiveSidebarTab("Profile")}
              className={`w-full flex items-center justify-center lg:justify-start px-2 py-2 lg:px-3 rounded-lg text-[14px] font-medium transition cursor-pointer ${
                activeSidebarTab === "Profile" 
                  ? "bg-slate-800 text-white border-l-2 border-[#7C3AED]" 
                  : "text-slate-400 hover:text-white hover:bg-slate-900/40"
              }`}
              title="Profile"
            >
              <div className="flex items-center space-x-0 lg:space-x-2.5">
                <User className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="lg:block hidden truncate">Profile</span>
              </div>
            </button>
          </div>

          {/* SIMULATOR CHANNELS */}
          <div className="space-y-1.5 pt-2 border-t border-slate-900 lg:block hidden">
            <span className="text-[14px] text-slate-400 block pl-2">Viewport</span>
            <div className="grid grid-cols-2 gap-1.5 px-2">
              <button
                onClick={() => setIsMobileSim(false)}
                className={`py-1 rounded-md text-[14px] font-bold transition cursor-pointer ${
                  !isMobileSim 
                    ? "bg-[#7C3AED] text-white border border-[#7C3AED]/40" 
                    : "bg-slate-950/40 text-slate-400 hover:text-white border border-slate-900"
                }`}
              >
                Desktop
              </button>
              <button
                onClick={() => setIsMobileSim(true)}
                className={`py-1 rounded-md text-[14px] font-bold transition cursor-pointer ${
                  isMobileSim 
                    ? "bg-[#7C3AED] text-white border border-[#7C3AED]/40" 
                    : "bg-slate-950/40 text-slate-400 hover:text-white border border-slate-900"
                }`}
              >
                Mobile Sim
              </button>
            </div>
            
            <button
              onClick={() => {
                setOnboardingCompleted(false);
                safeLocalStorage.removeItem("priora_onboarding_done");
              }}
              className="w-full text-center py-1 text-[14px] text-slate-400 hover:text-white block bg-[#7C3AED]/10 rounded hover:bg-[#7C3AED]/20 transition cursor-pointer"
            >
              Reset Tour
            </button>
          </div>

          {/* Active Teams / Areas representation */}
          <div className="space-y-1 pt-2 lg:block hidden">
            <span className="text-[14px] text-slate-400 block pl-2 pb-1">Activity Areas</span>
            <div className="space-y-1 text-[14px] text-slate-400">
              <button onClick={() => setSearchQuery("Study")} className="w-full text-left px-3 py-1.5 hover:text-white hover:bg-slate-900/20 rounded-md flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-[#7C3AED]" />
                  <span>College & Study</span>
                </span>
                <span className="text-slate-500">{tasks.filter(t=>t.category==="Study").length}</span>
              </button>
              <button onClick={() => setSearchQuery("Work")} className="w-full text-left px-3 py-1.5 hover:text-white hover:bg-slate-900/20 rounded-md flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-[#7C3AED]" />
                  <span>Client Work</span>
                </span>
                <span className="text-slate-500">{tasks.filter(t=>t.category==="Work").length}</span>
              </button>
              <button onClick={() => setSearchQuery("Health")} className="w-full text-left px-3 py-1.5 hover:text-white hover:bg-slate-900/20 rounded-md flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-[#7C3AED]" />
                  <span>Personal Health</span>
                </span>
                <span className="text-slate-500">{tasks.filter(t=>t.category==="Health").length}</span>
              </button>
              <button onClick={() => setSearchQuery("")} className="w-full text-left px-3 py-1 text-slate-500 hover:text-slate-350 italic pl-3">
                Clear filter tags
              </button>
            </div>
          </div>
        </div>

        {/* User Card Profile bottom bar */}
        <div className="p-2 lg:p-3 border-t border-slate-800/80 bg-slate-950/40 space-y-2 flex flex-col items-center lg:items-stretch">
          {user ? (
            <div className="space-y-1.5 animate-fadeIn w-full flex flex-col items-center lg:items-stretch">
              <div className="flex items-center justify-center lg:justify-between p-1 rounded-lg w-full">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Profile" className="h-7 w-7 rounded-full object-cover border border-indigo-500/30 shrink-0" referrerPolicy="no-referrer" />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-black text-white uppercase shrink-0">
                    {(user.displayName || user.email || "U").slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0 flex-1 lg:block hidden ml-2.5">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold text-white block truncate">{user.displayName || "Leader"}</span>
                    {isLoadingDb && (
                      <span className="text-[8px] font-mono text-indigo-400 animate-pulse">(Syncing...)</span>
                    )}
                  </div>
                  <span className="text-[9px] text-slate-500 block truncate">{user.email}</span>
                </div>
                <div className="h-2 w-2 rounded-full bg-emerald-500 lg:block hidden shrink-0" title="Priora Cloud Backup Active" />
              </div>
              <button
                onClick={handleSignOut}
                className="w-full py-1 px-2 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-md text-[10px] uppercase font-bold tracking-wider hover:bg-slate-900 transition text-center cursor-pointer lg:block hidden"
              >
                Disconnect Cloud
              </button>
            </div>
          ) : (
            <div className="space-y-1.5 w-full flex flex-col items-center">
              <div className="lg:block hidden">
                <p className="text-[9px] text-slate-500 leading-normal">
                  Sign in with Google to secure cloud backup, dynamic coaching across devices & persistent streak tracking.
                </p>
              </div>
              <button
                onClick={handleSignIn}
                className="w-full py-1.5 px-2 bg-indigo-650 hover:bg-indigo-600 text-white rounded-md text-[10px] font-semibold tracking-wide transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-sm shadow-indigo-600/20"
                title="Sign in with Google"
              >
                <Zap className="h-3 w-3 text-amber-400 fill-amber-400 animate-pulse shrink-0" />
                <span className="lg:block hidden truncate">Sign in with Google</span>
              </button>
              {authError && (
                <p className="text-[9px] text-rose-500 font-medium leading-normal bg-rose-950/20 p-1.5 rounded-md border border-rose-500/10 lg:block hidden">
                  {authError}
                </p>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* ========================================== */}
      {/* CENTER WORKSPACE: Today Panel, Grid, Analytics */}
      {/* ========================================== */}
      <section className="flex-1 flex flex-col min-w-0 bg-[#0b0f19] relative">
        <div className="flex-1 overflow-y-auto p-5 space-y-6 pb-28">
        
        {isFreshOnboarded ? (
          <div className="max-w-3xl mx-auto py-8 px-4 space-y-8">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#7F5AF0]/10 border border-[#7F5AF0]/20 rounded-full text-xs font-semibold text-[#7F5AF0]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Prioritization Complete</span>
              </div>
              <h2 className="text-3xl font-black text-white tracking-tight">
                Here is your plan
              </h2>
              <p className="text-slate-400 text-sm max-w-lg mx-auto">
                We analyzed your tasks, energy curves, and preference rules. Here is your ranked execution pipeline for today:
              </p>
            </div>

            <div className="space-y-4">
              {activeTasks.slice(0, 3).map((task, idx) => {
                const isTask1 = idx === 0;
                return (
                  <div 
                    key={task.id} 
                    className={`relative p-6 rounded-2xl border transition-all ${
                      isTask1 
                        ? "bg-[#1C1635] border-[#7F5AF0] shadow-lg shadow-[#7F5AF0]/10 animate-pulse" 
                        : "bg-[#161B2E] border-slate-800"
                    }`}
                  >
                    {/* Rank Badge */}
                    <div className="absolute top-4 right-4 flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Urgency</span>
                      <div className="px-2.5 py-1 bg-slate-900/60 border border-slate-800 rounded-lg text-xs font-black text-[#7F5AF0]">
                        {task.urgency_score}/10
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className={`h-8 w-8 rounded-xl flex items-center justify-center font-bold text-sm ${
                          isTask1 ? "bg-[#7F5AF0] text-white" : "bg-slate-800 text-slate-400"
                        }`}>
                          {idx + 1}
                        </div>
                        <div className="space-y-1 pr-20">
                          <h4 className="text-lg font-black text-white leading-snug">
                            {task.title}
                          </h4>
                          <div className="flex items-center gap-2.5 text-xs text-slate-400">
                            <span className="px-2 py-0.5 bg-slate-900/40 rounded-md font-medium text-[10px]">
                              {task.category}
                            </span>
                            <span>•</span>
                            <span>{task.recommended_time_block}</span>
                          </div>
                        </div>
                      </div>

                      {/* Detail section */}
                      <div className="pl-11 space-y-3 text-left">
                        <p className="text-xs text-slate-400 leading-relaxed">
                          <strong className="text-slate-300">Next Physical Action:</strong> {task.suggested_next_action}
                        </p>
                        
                        {task.explanation && (
                          <p className="text-[11px] text-slate-500 italic">
                            {task.explanation}
                          </p>
                        )}

                        {isTask1 && (
                          <div className="pt-3">
                            <button
                              onClick={() => {
                                handleStartTimer(task);
                                setIsFreshOnboarded(false);
                              }}
                              className="w-full sm:w-auto px-6 py-3 bg-[#7F5AF0] hover:bg-[#6c47df] text-white rounded-xl text-xs font-black transition cursor-pointer shadow-md shadow-[#7F5AF0]/20 flex items-center justify-center gap-2"
                            >
                              <Play className="h-4 w-4 fill-white" />
                              <span>Start</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center pt-4">
              <button
                onClick={() => setIsFreshOnboarded(false)}
                className="text-xs font-bold text-slate-400 hover:text-white transition underline cursor-pointer"
              >
                Skip to full interactive workspace
              </button>
            </div>
          </div>
        ) : isMobileSim ? (
          <div className="flex-1 flex flex-col items-center justify-center py-4 bg-[#090d16]/30 rounded-3xl">
            <div className="flex items-center gap-3 mb-4 text-xs text-slate-400">
              <span>📱 Mobile Device Sandbox Simulator</span>
              <button
                onClick={() => setIsMobileSim(false)}
                className="py-1 px-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded text-[10px] uppercase font-black tracking-wide transition cursor-pointer"
              >
                Back to full Desktop
              </button>
            </div>
            
            <MobileDashboard
              tasks={tasks}
              activeTasks={activeTasks}
              completedTasks={completedTasks}
              streakDays={stats.streak_days}
              availableHours={availableHours}
              highRiskCount={highRiskTasksCount}
              onTriggerPanic={() => setIsPanicMode(true)}
              onStartTimer={(t) => handleStartTimer(t)}
              onCompleteTask={(id) => handleStatusChange(id, "completed")}
              onAddClick={() => setShowManualForm(true)}
              onSelectTab={(tab) => {
                if (tab === "Dashboard") setActiveSidebarTab("Dashboard");
                if (tab === "Planner") setActiveSidebarTab("Planner");
                if (tab === "Rules") setActiveSidebarTab("Rules");
                if (tab === "Brain") setActiveSidebarTab("Brain");
              }}
              activeSidebarTab={activeSidebarTab}
              getCategoryMeta={getCategoryMeta}
              user={user}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
            />
          </div>
        ) : (
          <>
            {/* Upper Header & Custom triggers */}
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <h1 className="text-[20px] font-bold text-white">
              Welcome, Leader
            </h1>
            <span className="text-[14px] text-slate-500 font-mono">
              {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center space-x-1 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[14px] text-slate-400">
              <Flame className="h-4 w-4 text-amber-500 animate-pulse" />
              <span>{stats.streak_days} days</span>
            </div>

            <button
              id="top-btn-panic-mode"
              onClick={handleTriggerPanic}
              className="py-1.5 px-3 bg-transparent border border-slate-800 hover:border-red-500/50 hover:bg-red-500/10 text-slate-400 hover:text-red-400 rounded-lg text-[14px] font-bold transition flex items-center space-x-1.5 cursor-pointer"
              title="Activate Panic Mode"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Panic Mode</span>
            </button>
            
          </div>
        </header>

        {/* Dashboard Tab Rendering */}
        {activeSidebarTab === "Dashboard" && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Optional warning card */}
            {((requiredHoursToday > availableHours) || todayActiveTasks.some(t => t.risk_level === "High" || t.urgency_score > 8)) && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-3 animate-fadeIn">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider font-mono">
                    {requiredHoursToday > availableHours ? "Capacity Exceeded" : "Deadline at Risk"}
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {requiredHoursToday > availableHours 
                      ? `You have scheduled ${requiredHoursToday.toFixed(1)} hours of focus today, which exceeds your daily available working window of ${availableHours} hours.` 
                      : "Some high-urgency tasks have pressing deadlines today. Try starting focus sprints now to stay on schedule."}
                  </p>
                </div>
              </div>
            )}

            {/* AI-Recommended Focus Card (Principle 1) */}
            <AICopilotCard 
              task={topTaskRecommendation} 
              onStartSession={handleStartTimer} 
              onDeferTask={handleDeferTaskInPanic}
            />

            {/* Today's Progress Visualizer (Principle 4) */}
            <ProgressVisualizer tasks={tasks} />

            {/* List agenda card layout */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[20px] font-bold text-white pl-1">Up Next</h3>
                </div>
                <div className="text-[14px] text-slate-400 font-mono">
                  Next 3 prioritized tasks
                </div>
              </div>

              {activeTasks.filter(t => t.id !== topTaskRecommendation?.id).length === 0 ? (
                <div className="text-center py-10 bg-[#161B2E] rounded-2xl border border-slate-800">
                  <CheckSquare className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-[14px] text-slate-400">No other pending targets. You're fully focused!</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {activeTasks
                    .filter(t => t.id !== topTaskRecommendation?.id)
                    .slice(0, 3)
                    .map((task, idx) => {
                      const theme = getCategoryMeta(task.category);
                      const CategoryIcon = theme.icon;
                      const estimatedHours = (task.effort_score * 0.5).toFixed(1);
                      const isTaskSelected = selectedTaskId === task.id;
                      const rankNum = idx + 1;

                      // Severity accent border
                      let borderAccentClass = "border-l-slate-700";
                      let priorityBadgeClass = "bg-slate-900 border-slate-850 text-slate-400";
                      const displayPriority = task.user_override_priority || task.suggested_priority;

                    if (displayPriority === "Critical") {
                      borderAccentClass = "border-l-red-500 shadow-md shadow-red-950/5";
                      priorityBadgeClass = "bg-red-500/10 border-red-500/20 text-red-400";
                    } else if (displayPriority === "High") {
                      borderAccentClass = "border-l-amber-500";
                      priorityBadgeClass = "bg-amber-500/10 border-amber-500/20 text-amber-400";
                    } else if (displayPriority === "Medium") {
                      borderAccentClass = "border-l-indigo-500";
                      priorityBadgeClass = "bg-indigo-500/10 border-indigo-500/20 text-indigo-400";
                    } else if (displayPriority === "Low") {
                      borderAccentClass = "border-l-slate-500";
                      priorityBadgeClass = "bg-slate-850 border-slate-800 text-slate-500";
                    }

                    return (
                      <div 
                        key={task.id} 
                        draggable={true}
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}
                        className={`bg-[#111625] border-y border-r border-l-4 rounded-xl p-4 transition-all duration-200 hover:border-slate-700 cursor-grab active:cursor-grabbing select-none ${borderAccentClass} ${
                          isTaskSelected ? "border-slate-700 bg-slate-900/60 ring-1 ring-indigo-500/10" : "border-slate-800/80"
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          
                          {/* Left Section: Rank, priority, title details */}
                          <div className="flex items-center gap-3.5 flex-1 min-w-0">
                            {/* Rank Badge */}
                            <div className="h-8 w-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0 font-mono">
                              #{rankNum}
                            </div>

                            {/* Priority Badge */}
                            <span className={`px-2.5 py-0.5 border rounded-md text-[9px] font-black shrink-0 uppercase tracking-wider font-mono ${priorityBadgeClass}`}>
                              {displayPriority}
                            </span>

                            {/* Task Info */}
                            <div className="space-y-1 min-w-0 flex-1 text-left">
                              <h4 
                                onClick={() => setSelectedTaskId(isTaskSelected ? null : task.id)}
                                className="text-sm font-black text-white hover:text-indigo-400 transition cursor-pointer leading-snug truncate"
                              >
                                {task.title}
                              </h4>
                              
                              <div className="flex items-center gap-2.5 text-xs text-slate-400 flex-wrap">
                                <span className="inline-flex items-center space-x-1 py-0.5 px-2 rounded-md bg-slate-950 border border-slate-900 text-[10px]">
                                  <CategoryIcon className="h-3 w-3" />
                                  <span>{task.category}</span>
                                </span>
                                <span>•</span>
                                <span className="font-mono text-[11px] text-slate-500">{estimatedHours} hrs</span>
                                {task.deadline ? (
                                  <>
                                    <span>•</span>
                                    <span className="text-amber-500 font-medium">Due: {task.deadline}</span>
                                  </>
                                ) : (
                                  <>
                                    <span>•</span>
                                    <span className="text-slate-600">No deadline</span>
                                  </>
                                )}
                                <span>•</span>
                                <span className="text-indigo-400/80 font-mono text-[11px] font-bold">
                                  {task.ai_confidence_score || 94}% Match
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Right Section: Direct quick actions */}
                          <div className="flex items-center gap-2 shrink-0 justify-end md:justify-start">
                            {/* Start Timer now */}
                            <button
                              id={`btn-focus-direct-${task.id}`}
                              onClick={() => handleStartTimer(task)}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                              title="Start focused session now"
                            >
                              <Play className="h-3 w-3 fill-white" />
                              <span>Start</span>
                            </button>

                            {/* Complete Task */}
                            <button
                              onClick={() => handleCompleteTask(task.id)}
                              className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300 border border-emerald-500/20 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1"
                              title="Mark task complete"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Done</span>
                            </button>

                            {/* One-click Defer */}
                            <button
                              id={`btn-inline-defer-${task.id}`}
                              onClick={() => handleDeferTaskInPanic(task.id)}
                              className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-800/80 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                              title="One-click Defer to Tomorrow"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              <span>Defer</span>
                            </button>

                            {/* Options and expansion */}
                            <button
                              onClick={() => {
                                handleOpenOverride(task);
                                setSelectedTaskId(isTaskSelected ? null : task.id);
                              }}
                              className={`p-1.5 rounded-lg border text-slate-500 hover:text-slate-300 transition ${
                                isTaskSelected ? "bg-slate-800 border-slate-700" : "bg-transparent border-transparent"
                              }`}
                              title="Toggle steps & options"
                            >
                              <Sliders className="h-3.5 w-3.5" />
                            </button>

                            {/* Trash */}
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="p-1.5 text-slate-500 hover:text-red-400 transition"
                              title="Delete Task"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                        </div>

                        {/* Expandable sub-section for steps and prioritization */}
                        {isTaskSelected && (
                          <div className="mt-4 pt-4 border-t border-slate-800/60 space-y-4 animate-fadeIn">
                            {/* Micro steps */}
                            {task.micro_steps && task.micro_steps.length > 0 ? (
                              <div className="space-y-2">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block text-left mb-1">
                                  Tactical micro-steps:
                                </span>
                                {task.micro_steps.map((step) => (
                                  <div 
                                    key={step.id}
                                    onClick={() => handleToggleStep(task.id, step.id)}
                                    className="flex items-start gap-2.5 cursor-pointer group text-left"
                                  >
                                    <div className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                                      step.completed 
                                        ? "bg-indigo-600 border-indigo-600 text-white" 
                                        : "border-slate-700 bg-slate-900 group-hover:border-slate-500"
                                    }`}>
                                      {step.completed && <Check className="h-2.5 w-2.5 text-white" />}
                                    </div>
                                    <span className={`text-xs transition-colors duration-150 ${
                                      step.completed ? "text-slate-500 line-through font-medium" : "text-slate-300 group-hover:text-white"
                                    }`}>
                                      {step.text}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500 italic text-left">No micro-steps outlined. Create steps or dictate input to refine.</p>
                            )}

                            {/* Adjustment Controls */}
                            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900/60 space-y-3">
                              <span className="text-xs font-bold text-slate-400 block text-left">Adjust priorities & schedule block</span>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1 text-left">
                                  <label className="text-[10px] text-slate-500 uppercase font-mono">Priority Level</label>
                                  <select
                                    value={overridePriority}
                                    onChange={(e) => setOverridePriority(e.target.value as TaskPriority)}
                                    className="w-full text-xs bg-[#161B2E] border border-slate-850 text-slate-300 p-2 rounded-lg focus:outline-none focus:border-indigo-500"
                                  >
                                    <option value="Critical">Critical</option>
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Low">Low</option>
                                  </select>
                                </div>
                                <div className="space-y-1 text-left">
                                  <label className="text-[10px] text-slate-500 uppercase font-mono">Time Block</label>
                                  <input
                                    type="text"
                                    value={overrideTimeBlock}
                                    onChange={(e) => setOverrideTimeBlock(e.target.value)}
                                    className="w-full text-xs bg-[#161B2E] border border-slate-850 text-slate-300 p-2 rounded-lg focus:outline-none focus:border-indigo-500"
                                    placeholder="e.g. 10:00 - 11:30"
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2 justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleSaveOverride(task.id)}
                                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition"
                                >
                                  Save Adjustment
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        )}

        {/* Planner Tab Rendering */}
        {activeSidebarTab === "Planner" && (
          <div className="space-y-6 animate-fadeIn text-left">
            {/* Calendar & Available Hours Header */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Elegant Horizontal Mini Calendar */}
              <div className="lg:col-span-2 bg-[#121829] border border-slate-800/80 rounded-2xl p-5 text-left">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-[#7C3AED]" />
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">Focus Schedule</h3>
                  </div>
                  <span className="text-xs text-indigo-300 font-bold bg-[#7C3AED]/10 px-2.5 py-0.5 rounded font-mono">
                    Today
                  </span>
                </div>
                
                {/* Visual day blocks */}
                <div className="grid grid-cols-7 gap-2">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, idx) => {
                    const isToday = idx === (new Date().getDay() + 6) % 7; // Align Mon starts
                    return (
                      <div
                        key={day}
                        className={`p-3 rounded-xl flex flex-col items-center justify-center text-center transition-all border ${
                          isToday
                            ? "bg-[#7C3AED] border-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/20"
                            : "bg-slate-950/40 border-slate-900/60 text-slate-400"
                        }`}
                      >
                        <span className="text-[10px] uppercase font-bold tracking-wider font-mono">{day}</span>
                        <span className="text-sm font-black mt-1">{(1 + idx)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Focus Budget Summary Card */}
              <div className="bg-[#121829] border border-slate-800/80 rounded-2xl p-5 text-left flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Clock className="h-4 w-4 text-indigo-400" />
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Available focus window</span>
                  </div>
                  <div className="text-3xl font-black text-white tracking-tight">
                    {availableHours.toFixed(1)} hrs
                  </div>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Based on your active class hours, deep work slots, DND, and leave day configurations.
                  </p>
                </div>
                
                {/* Mini progress slider */}
                <div className="space-y-1.5 mt-4">
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>Allocated focus blocks</span>
                    <span>{requiredHoursToday.toFixed(1)} / {availableHours.toFixed(1)} hrs</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        requiredHoursToday > availableHours ? "bg-red-500" : "bg-[#7C3AED]"
                      }`}
                      style={{ width: `${Math.min(100, (requiredHoursToday / (availableHours || 1)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

            </div>

            {/* Main Interactive Row: Timeline and Unscheduled/Deferred sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Focus Timeline Column (Answers 'When will I do this?') */}
              <div className="lg:col-span-2">
                <FocusTimeline
                  tasks={tasks}
                  onAssignTimeBlock={handleAssignTimeBlock}
                  selectedTaskId={selectedTaskId}
                  onSelectTask={setSelectedTaskId}
                />
              </div>

              {/* Sidebar: Availability planner fine-tuning & Deferred tasks list */}
              <div className="space-y-6">
                
                {/* Deferred / Skipped Tasks Queue */}
                <div className="bg-[#121829] border border-slate-800/80 rounded-2xl p-5 text-left">
                  <h4 className="text-xs font-black text-white uppercase tracking-widest font-mono mb-3">
                    Deferred & Postponed Tasks
                  </h4>
                  
                  {tasks.filter(t => t.status === "active" && (t.user_override_time_block?.toLowerCase().includes("defer") || t.user_override_time_block?.toLowerCase().includes("tomorrow"))).length === 0 ? (
                    <div className="text-center py-6 bg-slate-950/20 border border-dashed border-slate-900 rounded-xl">
                      <p className="text-xs text-slate-500">No deferred tasks right now.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {tasks
                        .filter(t => t.status === "active" && (t.user_override_time_block?.toLowerCase().includes("defer") || t.user_override_time_block?.toLowerCase().includes("tomorrow")))
                        .map(task => (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}
                            onClick={() => setSelectedTaskId(task.id)}
                            className={`p-3 bg-slate-950/40 border rounded-xl cursor-pointer transition text-xs flex justify-between items-center ${
                              selectedTaskId === task.id ? "border-[#7C3AED] bg-[#7C3AED]/5" : "border-slate-800 hover:border-slate-700"
                            }`}
                          >
                            <span className="font-bold text-slate-200 truncate pr-2">{task.title}</span>
                            <span className="text-[10px] text-amber-400 shrink-0 font-mono">Deferred</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Quick Availability Adjuster */}
                <AvailabilityPlannerCard
                  settings={availabilitySettings}
                  onSettingsChange={setAvailabilitySettings}
                  calculatedAvailableHours={availableHours}
                />

              </div>

            </div>
          </div>
        )}

        {/* Rules Tab Rendering */}
        {activeSidebarTab === "Rules" && (
          <div className="space-y-4 animate-fadeIn">
            <RulesManager
              rules={rules}
              onToggleRule={handleToggleRule}
              onAddRule={handleAddRule}
              onDeleteRule={handleDeleteRule}
              onResetRules={handleResetRules}
            />
          </div>
        )}

        {/* Brain Tab Rendering */}
        {activeSidebarTab === "Brain" && (
          <div className="space-y-6 animate-fadeIn">
            <ProcrastinationFingerprint
              score={procrastinationScore}
              setScore={setProcrastinationScore}
              persona={selectedPersona || "student"}
              onAddRule={handleAddRule}
              rules={rules}
            />
          </div>
        )}

        {/* Profile Tab Rendering */}
        {activeSidebarTab === "Profile" && (
          <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
            
            {/* User Profile and Cloud Backup */}
            <div className="p-6 bg-[#121829] border border-slate-800/80 rounded-2xl space-y-6">
              <div className="flex items-center space-x-4 pb-4 border-b border-slate-800">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="User profile"
                    className="h-16 w-16 rounded-full object-cover border-2 border-[#7C3AED] shadow-md shadow-[#7C3AED]/20 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-[#7C3AED] flex items-center justify-center text-xl font-black text-white uppercase shrink-0 shadow-md shadow-[#7C3AED]/20">
                    {(user?.displayName || user?.email || "U").slice(0, 2)}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-black text-white">{user?.displayName || "Executive Leader"}</h2>
                  <p className="text-xs text-slate-400">{user?.email || "nandhikas3@gmail.com (Local Session)"}</p>
                  <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider text-[#7C3AED] bg-[#7C3AED]/10 px-2 py-0.5 rounded">
                    Individual Professional
                  </span>
                </div>
              </div>

              {/* Cloud Synchronization and Backup Area */}
              <div className="p-4 rounded-xl bg-slate-950/20 border border-slate-900 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${user ? "bg-emerald-500 animate-pulse" : "bg-slate-600"}`} />
                      <span>Priora Cloud Sync</span>
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      {user 
                        ? "Your task lists, custom rules, and focus metrics are securely backed up to Firebase Firestore."
                        : "Connect your Google Account to unlock persistent multi-device syncing & prevent data loss."}
                    </p>
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 uppercase">
                    {user ? "CONNECTED" : "OFFLINE"}
                  </span>
                </div>

                <div className="pt-2">
                  {user ? (
                    <button
                      onClick={handleSignOut}
                      className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-lg border border-slate-800 hover:border-slate-700 transition text-center cursor-pointer"
                    >
                      Disconnect Cloud Storage
                    </button>
                  ) : (
                    <button
                      onClick={handleSignIn}
                      className="w-full sm:w-auto px-4 py-2 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs rounded-lg transition text-center cursor-pointer shadow-md shadow-[#7C3AED]/20"
                    >
                      Secure Sync with Google
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Class schedule, Availability settings, and Working hours constraint planner */}
            <AvailabilityPlannerCard
              settings={availabilitySettings}
              onSettingsChange={setAvailabilitySettings}
              calculatedAvailableHours={availableHours}
            />

            {/* Notifications, Preferences, and AI Coach Settings (Strictly No Analytics) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Notifications Card */}
              <div className="bg-[#121829] border border-slate-800/80 rounded-2xl p-5 space-y-4 text-left">
                <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs uppercase tracking-wider font-mono">
                  <span>Notifications</span>
                </div>
                <div className="space-y-3.5 pt-1">
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>Push Notifications</span>
                    <input
                      type="checkbox"
                      checked={prefPushNotifications}
                      onChange={(e) => setPrefPushNotifications(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-[#7C3AED] focus:ring-0 h-4 w-4 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>Email Reports</span>
                    <input
                      type="checkbox"
                      checked={prefEmailReports}
                      onChange={(e) => setPrefEmailReports(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-[#7C3AED] focus:ring-0 h-4 w-4 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>Coach Advice Alerts</span>
                    <input
                      type="checkbox"
                      checked={prefCoachAlerts}
                      onChange={(e) => setPrefCoachAlerts(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-[#7C3AED] focus:ring-0 h-4 w-4 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Preferences Card */}
              <div className="bg-[#121829] border border-slate-800/80 rounded-2xl p-5 space-y-4 text-left">
                <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs uppercase tracking-wider font-mono">
                  <span>Preferences</span>
                </div>
                <div className="space-y-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 uppercase font-mono block">Focus Sprint Duration</label>
                    <select
                      value={prefFocusDuration}
                      onChange={(e) => setPrefFocusDuration(parseInt(e.target.value))}
                      className="w-full text-xs bg-slate-950 border border-slate-850 text-slate-300 p-2 rounded-lg focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="25">25 mins (Pomodoro)</option>
                      <option value="45">45 mins</option>
                      <option value="60">60 mins</option>
                    </select>
                  </div>
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-1">
                    <span>Daily Quote Reminder</span>
                    <input
                      type="checkbox"
                      checked={prefQuoteReminder}
                      onChange={(e) => setPrefQuoteReminder(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-[#7C3AED] focus:ring-0 h-4 w-4 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>Interface Sounds</span>
                    <input
                      type="checkbox"
                      checked={prefInterfaceSounds}
                      onChange={(e) => setPrefInterfaceSounds(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-[#7C3AED] focus:ring-0 h-4 w-4 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* AI Settings Card */}
              <div className="bg-[#121829] border border-slate-800/80 rounded-2xl p-5 space-y-4 text-left">
                <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs uppercase tracking-wider font-mono">
                  <span>AI Coach Settings</span>
                </div>
                <div className="space-y-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 uppercase font-mono block">Coach Tone</label>
                    <select
                      value={prefCoachTone}
                      onChange={(e) => setPrefCoachTone(e.target.value)}
                      className="w-full text-xs bg-slate-950 border border-slate-850 text-slate-300 p-2 rounded-lg focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="Warm & Encouraging">Warm & Encouraging</option>
                      <option value="Tough & Analytical">Tough & Analytical</option>
                      <option value="Minimalist & Direct">Minimalist & Direct</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 uppercase font-mono block">Auto-Correction Level</label>
                    <select
                      value={prefAutoCorrection}
                      onChange={(e) => setPrefAutoCorrection(e.target.value)}
                      className="w-full text-xs bg-slate-950 border border-slate-850 text-slate-300 p-2 rounded-lg focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="Conservative">Conservative</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Aggressive">Aggressive</option>
                    </select>
                  </div>
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-1">
                    <span>Auto-Defer Overloads</span>
                    <input
                      type="checkbox"
                      checked={prefAutoDefer}
                      onChange={(e) => setPrefAutoDefer(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-[#7C3AED] focus:ring-0 h-4 w-4 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

            </div>

          </div>
        )}

        </>
        )}
        </div>

        {/* Fixed bottom task input bar */}
        <div className="fixed md:relative bottom-16 md:bottom-0 left-0 right-0 h-[56px] bg-[#161B2E] border-t border-[#2A2F4A] flex items-center px-4 w-full shrink-0 z-40">
          <div className="flex items-center bg-[#0d1220] border border-slate-800 rounded-full px-4 py-1.5 w-full">
            <button 
              onClick={handleMicClickInBottomBar} 
              className={`p-1 transition mr-2 cursor-pointer ${isBottomMicRecording ? 'text-rose-500 animate-pulse' : 'text-slate-400 hover:text-indigo-400'}`}
              title="Voice Dictation Simulator"
            >
              <Mic className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={bottomInputText}
              onChange={(e) => setBottomInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSendBottomInput();
                }
              }}
              placeholder="e.g. 'I have a board meeting Friday and 3 deliverables' - AI will restructure your plan..."
              className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-500 text-xs focus:outline-hidden"
              disabled={isAnalyzing}
            />
            <button
              onClick={handleSendBottomInput}
              disabled={isAnalyzing || !bottomInputText.trim()}
              className="p-1 text-indigo-400 hover:text-indigo-300 disabled:text-slate-650 transition ml-2 cursor-pointer"
              title="Send to Coach"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Native Mobile Bottom Nav Bar */}
        <div className="flex md:hidden bg-[#0d111d] border-t border-slate-800 justify-around items-center h-[56px] fixed bottom-0 left-0 right-0 z-50">
          <button
            onClick={() => setActiveSidebarTab("Dashboard")}
            className={`flex flex-col items-center justify-center w-12 h-full transition cursor-pointer ${
              activeSidebarTab === "Dashboard" ? "text-[#7C3AED]" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            <span className="text-[9px] font-bold mt-1">Home</span>
          </button>
          
          <button
            onClick={() => setActiveSidebarTab("Planner")}
            className={`flex flex-col items-center justify-center w-12 h-full transition cursor-pointer ${
              activeSidebarTab === "Planner" ? "text-[#7C3AED]" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span className="text-[9px] font-bold mt-1">Planner</span>
          </button>

          <button
            onClick={() => setActiveSidebarTab("Rules")}
            className={`flex flex-col items-center justify-center w-12 h-full transition cursor-pointer ${
              activeSidebarTab === "Rules" ? "text-[#7C3AED]" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span className="text-[9px] font-bold mt-1">Rules</span>
          </button>
          
          <button
            onClick={() => setActiveSidebarTab("Brain")}
            className={`flex flex-col items-center justify-center w-12 h-full transition cursor-pointer ${
              activeSidebarTab === "Brain" ? "text-[#7C3AED]" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Brain className="h-4 w-4" />
            <span className="text-[9px] font-bold mt-1">Brain</span>
          </button>
          
          <button
            onClick={() => setActiveSidebarTab("Profile")}
            className={`flex flex-col items-center justify-center w-12 h-full transition cursor-pointer ${
              activeSidebarTab === "Profile" ? "text-[#7C3AED]" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <User className="h-4 w-4" />
            <span className="text-[9px] font-bold mt-1">Profile</span>
          </button>
        </div>

      </section>

      {/* ========================================== */}
      {/* FLOATING AI COACH BUTTON & CHAT BUBBLE PANEL */}
      {/* ========================================== */}
      <div className="fixed z-50 bottom-[70px] md:bottom-[80px] right-4 md:right-6 flex flex-col items-end">
        
        {/* Chat Bubble Expandable Panel */}
        <AnimatePresence>
          {isChatOpen && (
            <>
              {/* Backdrop on mobile */}
              <div 
                className="fixed inset-0 bg-black/60 backdrop-blur-md z-45 md:hidden" 
                onClick={() => setIsChatOpen(false)} 
              />
              
              <motion.div
                initial={{ opacity: 0, y: isMobileViewport ? "100%" : 20, scale: isMobileViewport ? 1 : 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: isMobileViewport ? "100%" : 20, scale: isMobileViewport ? 1 : 0.9 }}
                transition={{ type: "spring", damping: 25, stiffness: 350 }}
                drag={isMobileViewport ? "y" : false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.8 }}
                onDragEnd={(event, info) => {
                  if (info.offset.y > 100) {
                    setIsChatOpen(false);
                  }
                }}
                className="fixed md:absolute bottom-0 md:bottom-full left-0 right-0 md:left-auto md:right-0 w-full md:w-[320px] h-[90vh] md:h-[420px] bg-[#0d1220] border-t md:border border-[#2a2f4a]/60 shadow-[0_10px_30px_rgba(0,0,0,0.6)] rounded-t-[20px] md:rounded-[20px] flex flex-col overflow-hidden mb-0 md:mb-4 z-50"
              >
                {/* Drag Handle (Mobile only) */}
                <div className="flex md:hidden items-center justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing" onClick={() => setIsChatOpen(false)}>
                  <div className="w-12 h-1.5 bg-slate-700/60 rounded-full" />
                </div>

                {/* Header */}
                <div className="p-3 bg-[#121829] border-b border-[#2a2f4a]/50 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="h-6 w-6 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center">
                      <Sparkles className="h-3 w-3 text-white" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white uppercase tracking-wider">Priora AI Coach</h4>
                      <span className="text-[8px] text-indigo-400 font-semibold uppercase tracking-wider">Active</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsChatOpen(false)}
                    className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-md transition cursor-pointer"
                    title="Close Coach"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Chat Messages */}
                <div className="flex-1 p-3 overflow-y-auto space-y-3 scrollbar-thin scrollbar-thumb-slate-800">
                  {coachMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col max-w-[85%] space-y-0.5 ${
                        msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                      }`}
                    >
                      <div className={`p-2.5 rounded-2xl text-[10.5px] leading-relaxed ${
                        msg.role === 'user'
                          ? "bg-[#7C3AED] text-white rounded-tr-none shadow-sm shadow-[#7C3AED]/20"
                          : "bg-[#161B2E] border border-[#2a2f4a]/40 text-slate-200 rounded-tl-none"
                      }`}>
                        {msg.text}
                      </div>
                      <span className="text-[7px] font-bold text-slate-500 uppercase tracking-wider">
                        {msg.role === 'user' ? "You" : "Coach"}
                      </span>
                    </div>
                  ))}
                  
                  {isAnalyzing && (
                    <div className="flex items-center space-x-1.5 p-2 bg-indigo-950/20 rounded-xl border border-indigo-500/10 text-[10px] text-indigo-300 animate-pulse mr-auto max-w-[85%]">
                      <RefreshCw className="h-2.5 w-2.5 animate-spin text-indigo-400" />
                      <span>Priora is thinking...</span>
                    </div>
                  )}
                </div>

                {/* Coach suggestion chips */}
                <div className="px-2.5 py-1.5 bg-[#0f1424] border-t border-[#2a2f4a]/30 flex gap-1.5 overflow-x-auto scrollbar-none whitespace-nowrap">
                  {[
                    "What should I do now?",
                    "Why is this task first?",
                    "What can be deferred?",
                    "Can I finish everything today?",
                    "Rebuild my schedule",
                    "Enter panic mode"
                  ].map((chipText) => (
                    <button
                      key={chipText}
                      onClick={() => handleSendMessageToCoach(chipText)}
                      className="px-2.5 py-1 bg-[#161B2E] hover:bg-[#1E2542] border border-[#2a2f4a]/50 text-indigo-300 hover:text-white rounded-full text-[9px] font-bold tracking-wide transition cursor-pointer shrink-0"
                    >
                      {chipText}
                    </button>
                  ))}
                </div>

                {/* Input field */}
                <div className="p-2.5 bg-[#121829] border-t border-[#2a2f4a]/50">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!chatInputText.trim()) return;
                      handleSendMessageToCoach(chatInputText);
                      setChatInputText("");
                    }}
                    className="flex items-center bg-[#0d1220] border border-slate-800 rounded-xl px-2.5 py-1"
                  >
                    <input
                      type="text"
                      value={chatInputText}
                      onChange={(e) => setChatInputText(e.target.value)}
                      placeholder="Message the coach..."
                      className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-600 text-[10.5px] focus:outline-hidden py-1"
                    />
                    <button
                      type="submit"
                      disabled={isAnalyzing || !chatInputText.trim()}
                      className="p-1 text-indigo-400 hover:text-[#7C3AED] disabled:text-slate-750 transition ml-1 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>

              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Circular Glowing Button */}
        <motion.button
          id="btn-floating-coach"
          onClick={() => setIsChatOpen(!isChatOpen)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          animate={{
            boxShadow: isChatOpen 
              ? "0 0 15px rgba(124, 58, 237, 0.4)" 
              : ["0 0 10px rgba(124,58,237,0.3)", "0 0 25px rgba(124,58,237,0.7)", "0 0 10px rgba(124,58,237,0.3)"]
          }}
          transition={{ repeat: isChatOpen ? 0 : Infinity, duration: 2 }}
          className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] flex items-center justify-center text-white cursor-pointer transition duration-300 outline-hidden border border-violet-400/20 shadow-[0_0_20px_rgba(124,58,237,0.5)] shrink-0"
          title="Ask AI Coach"
        >
          <Sparkle className="h-5.5 w-5.5 md:h-6 md:w-6 text-white animate-[spin_12s_linear_infinite]" />
        </motion.button>

      </div>

      {/* ========================================== */}
      {/* MOBILE BOTTOM NAVIGATION BAR */}
      {/* ========================================== */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#0d1220] border-t border-slate-800/80 z-40 flex items-center justify-around px-4 pb-[env(safe-area-inset-bottom)]">
        
        {/* Home Option */}
        <button
          onClick={() => setActiveSidebarTab("Dashboard")}
          className="flex flex-col items-center justify-center w-10 h-12 relative cursor-pointer"
          title="Dashboard"
        >
          <TrendingUp className={`h-4.5 w-4.5 ${activeSidebarTab === "Dashboard" ? "text-[#7C3AED]" : "text-slate-400"}`} />
          {activeSidebarTab === "Dashboard" && (
            <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
          )}
        </button>

        {/* Planner Option */}
        <button
          onClick={() => setActiveSidebarTab("Planner")}
          className="flex flex-col items-center justify-center w-10 h-12 relative cursor-pointer"
          title="Planner"
        >
          <Calendar className={`h-4.5 w-4.5 ${activeSidebarTab === "Planner" ? "text-[#7C3AED]" : "text-slate-400"}`} />
          {activeSidebarTab === "Planner" && (
            <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
          )}
        </button>

        {/* Personalization Rules Option */}
        <button
          onClick={() => setActiveSidebarTab("Rules")}
          className="flex flex-col items-center justify-center w-10 h-12 relative cursor-pointer"
          title="Rules"
        >
          <Sliders className={`h-4.5 w-4.5 ${activeSidebarTab === "Rules" ? "text-[#7C3AED]" : "text-slate-400"}`} />
          {activeSidebarTab === "Rules" && (
            <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
          )}
        </button>

        {/* AI Insights Option */}
        <button
          onClick={() => setActiveSidebarTab("Brain")}
          className="flex flex-col items-center justify-center w-10 h-12 relative cursor-pointer"
          title="Brain"
        >
          <Brain className={`h-4.5 w-4.5 ${activeSidebarTab === "Brain" ? "text-[#7C3AED]" : "text-slate-400"}`} />
          {activeSidebarTab === "Brain" && (
            <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
          )}
        </button>

        {/* Profile Option */}
        <button
          onClick={() => setActiveSidebarTab("Profile")}
          className="flex flex-col items-center justify-center w-10 h-12 relative cursor-pointer"
          title="Profile"
        >
          <User className={`h-4.5 w-4.5 ${activeSidebarTab === "Profile" ? "text-[#7C3AED]" : "text-slate-400"}`} />
          {activeSidebarTab === "Profile" && (
            <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
          )}
        </button>

      </nav>

      {/* ========================================== */}
      {/* DRAWER MODAL: Detailed Task View */}
      {/* ========================================== */}
      <AnimatePresence>
        {selectedTaskId && selectedTask && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, x: 200 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 200 }}
              className="w-100 bg-[#0d1220] border-l border-slate-800 p-6 flex flex-col justify-between h-full text-slate-100"
            >
              
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <span className="text-[10px] font-black tracking-widest text-[#64748b] uppercase">Task Exploration Card</span>
                  <button
                    id="btn-close-explore-drawer"
                    onClick={() => setSelectedTaskId(null)}
                    className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-md"
                  >
                    Close
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-md text-[10px] font-bold uppercase">
                      {selectedTask.category}
                    </span>
                    <span className="text-[10.5px] text-slate-400">Created {new Date(selectedTask.date_created).toLocaleDateString()}</span>
                  </div>

                  <h2 className="text-base font-black text-white leading-normal">{selectedTask.title}</h2>
                  <p className="text-[11.5px] text-slate-400 italic bg-slate-950/40 p-3 rounded-xl border border-slate-900 leading-normal">
                    &ldquo;{selectedTask.explanation}&rdquo;
                  </p>
                </div>

                {/* Cognitive analytics graphs */}
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-850">
                  <div className="text-center p-2 bg-slate-950/20 rounded-lg">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase tracking-widest block mb-0.5">Urgency</span>
                    <span className="text-sm font-black text-red-400">{selectedTask.urgency_score}/10</span>
                  </div>
                  <div className="text-center p-2 bg-slate-950/20 rounded-lg">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase tracking-widest block mb-0.5">Effort Gauge</span>
                    <span className="text-sm font-black text-indigo-400">{selectedTask.effort_score}/10</span>
                  </div>
                  <div className="text-center p-2 bg-slate-950/20 rounded-lg">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase tracking-widest block mb-0.5">Risk Score</span>
                    <span className="text-[11px] font-extrabold text-amber-500">{selectedTask.risk_level}</span>
                  </div>
                </div>

                {/* Micro-steps checklists */}
                <div className="space-y-3">
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block">Detailed Strategic Milestones (Micro-steps):</span>
                  <div className="space-y-2">
                    {(selectedTask.micro_steps || []).map((step) => (
                      <div
                        id={`explore-step-checkbox-${step.id}`}
                        key={step.id}
                        onClick={() => handleToggleStep(selectedTask.id, step.id)}
                        className={`p-3 rounded-xl border flex items-start space-x-3 cursor-pointer ${
                          step.completed
                            ? "bg-indigo-950/20 border-indigo-900/40 text-slate-500 line-through"
                            : "bg-[#121829] border-slate-800 hover:border-slate-750 text-slate-200"
                        }`}
                      >
                        <div className={`mt-0.5 h-4 w-4 rounded-sm border flex items-center justify-center shrink-0 transition ${
                          step.completed ? "bg-emerald-500 border-emerald-500 text-white" : "border-indigo-500 bg-transparent"
                        }`}>
                          {step.completed && <Check className="h-3 w-3" />}
                        </div>
                        <span className="text-xs leading-snug">{step.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Action controller triggers down panel */}
              <div className="space-y-2 pt-4 border-t border-slate-800">
                <button
                  id="explore-drawer-btn-focus"
                  onClick={() => {
                    handleStartTimer(selectedTask);
                    setSelectedTaskId(null);
                  }}
                  className="w-full py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900 rounded-xl text-xs font-black transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-md shadow-amber-900/10"
                >
                  <Play className="h-4 w-4 fill-slate-900 text-slate-900" />
                  <span>Start Focus Companion session (25 min)</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="explore-drawer-btn-complete"
                    onClick={() => {
                      handleCompleteTask(selectedTask.id);
                      setSelectedTaskId(null);
                    }}
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition cursor-pointer"
                  >
                    Mark Complete
                  </button>
                  <button
                    id="explore-drawer-btn-delete"
                    onClick={() => handleDeleteTask(selectedTask.id)}
                    className="py-2.5 bg-slate-900 hover:bg-red-950/20 text-slate-400 hover:text-red-400 border border-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Delete Entry
                  </button>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================== */}
      {/* DIALOG MODAL: Custom Manual Task form */}
      {/* ========================================== */}
      <AnimatePresence>
        {showManualForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0e1322] border border-slate-800 p-6 rounded-2xl w-full max-w-md shadow-xl text-slate-100"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-xs font-black tracking-wider text-slate-400 uppercase">Construct Custom Task Card</span>
                <button
                  id="btn-close-manual-modal"
                  onClick={() => setShowManualForm(false)}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <form id="modal-task-form" onSubmit={handleCreateManualTask} className="space-y-4 pt-4 text-xs font-medium text-slate-300">
                
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1" htmlFor="modal-input-title">
                    Task Title *
                  </label>
                  <input
                    id="modal-input-title"
                    type="text"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="e.g. Finish chemistry formulae overview"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1" htmlFor="modal-select-category">
                      Category
                    </label>
                    <select
                      id="modal-select-category"
                      value={manualCategory}
                      onChange={(e) => setManualCategory(e.target.value as TaskCategory)}
                      className="w-full px-2 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    >
                      <option value="Work">Work</option>
                      <option value="Study">Study</option>
                      <option value="Health">Health</option>
                      <option value="Personal">Personal</option>
                      <option value="Finance">Finance</option>
                      <option value="Housework">Housework</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1" htmlFor="modal-select-priority">
                      Priora Priority
                    </label>
                    <select
                      id="modal-select-priority"
                      value={manualPriority}
                      onChange={(e) => setManualPriority(e.target.value as TaskPriority)}
                      className="w-full px-2 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Cognitive Effort Load (1-10)
                    </label>
                    <input
                      id="modal-range-effort"
                      type="range"
                      min="1"
                      max="10"
                      value={manualEffort}
                      onChange={(e) => setManualEffort(Number(e.target.value))}
                      className="w-full accent-indigo-500 mt-1"
                    />
                    <span className="text-[10px] text-indigo-400 font-bold block text-right mt-0.5">Weight: {manualEffort}/10</span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Deadline Urgency (1-10)
                    </label>
                    <input
                      id="modal-range-urgency"
                      type="range"
                      min="1"
                      max="10"
                      value={manualUrgency}
                      onChange={(e) => setManualUrgency(Number(e.target.value))}
                      className="w-full accent-indigo-500 mt-1"
                    />
                    <span className="text-[10px] text-indigo-400 font-bold block text-right mt-0.5">Urg: {manualUrgency}/10</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1" htmlFor="modal-input-block">
                      Target Time-Block
                    </label>
                    <input
                      id="modal-input-block"
                      type="text"
                      value={manualTimeBlock}
                      onChange={(e) => setManualTimeBlock(e.target.value)}
                      placeholder="e.g. 15:00 - 16:30"
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1" htmlFor="modal-input-deadline">
                      Deadline human friendly
                    </label>
                    <input
                      id="modal-input-deadline"
                      type="text"
                      value={manualDeadline}
                      onChange={(e) => setManualDeadline(e.target.value)}
                      placeholder="e.g. Wednesday 10 AM"
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                </div>

                <div className="flex gap-2.5 pt-4 border-t border-slate-800">
                  <button
                    id="modal-btn-submit"
                    type="submit"
                    className="flex-1 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white text-xs font-black rounded-lg hover:from-indigo-600 hover:to-indigo-700 transition"
                  >
                    Create Action Card
                  </button>
                  <button
                    id="modal-btn-cancel"
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-850 text-slate-400 rounded-lg text-xs font-semibold border border-slate-800 transition"
                  >
                    Cancel
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
