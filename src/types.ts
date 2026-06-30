export type TaskCategory = 
  | "Work" 
  | "Study" 
  | "Health" 
  | "Personal" 
  | "Finance" 
  | "Housework" 
  | "Leisure";

export type TaskPriority = "Critical" | "High" | "Medium" | "Low";

export type TaskRiskLevel = "High" | "Medium" | "Low";

export type TaskStatus = "pending" | "in_progress" | "blocked" | "completed";

export interface MicroStep {
  id: string;
  text: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  urgency_score: number; // 1 to 10
  effort_score: number;  // 1 to 10
  risk_level: TaskRiskLevel;
  suggested_priority: TaskPriority;
  suggested_next_action: string;
  micro_steps: MicroStep[];
  recommended_time_block: string;
  explanation: string;
  status: TaskStatus;
  date_created: string;
  date_completed?: string;
  user_override_priority?: TaskPriority | null;
  user_override_time_block?: string | null;
  user_notes?: string;
  deadline?: string; // Human-friendly deadline, e.g. "Tonight by 9 PM"
  ai_confidence_score?: number;
  
  // Execution engine fields
  deadline_proximity?: number;      // 1 to 10
  dependency_impact?: number;       // 1 to 10
  risk_score?: number;              // 1 to 10
  user_preference_weight?: number;  // 1 to 10
  recommended_rank?: number;        // Aligned rank 1, 2, 3...
  reason_for_rank?: string;         // Supporting reason why
  recommended_start_time?: string;  // e.g. "10:30 AM"
  scheduled_date?: string;          // YYYY-MM-DD format
}

export interface UserRule {
  id: string;
  text: string;
  enabled: boolean;
  isDefault?: boolean;
}

export interface UserStats {
  completed_on_time: number;
  completed_with_delay: number;
  procrastination_rescued: number;
  streak_days: number;
  last_activity_date?: string;
}

export interface AvailabilityPlanner {
  classHours: number;
  workingHours: number;
  leaveDays: string[];
  preferredStudyWindows: number;
  dndHours: number;
}
