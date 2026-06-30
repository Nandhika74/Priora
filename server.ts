import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialization helper for GoogleGenAI
let aiInstance: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set. Please configure it in Settings > Secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// Helper to perform generateContent calls with retry on 503 and automatic model fallback to gemini-3.1-flash-lite
async function generateContentWithRetry(ai: any, params: any, retries = 2, delay = 1000): Promise<any> {
  let attempt = 0;
  while (attempt <= retries) {
    try {
      return await ai.models.generateContent(params);
    } catch (err: any) {
      const isTransient = err.status === 503 || 
                          err.statusCode === 503 ||
                          (err.message && err.message.includes("503")) || 
                          (err.message && err.message.toLowerCase().includes("demand"));
      if (isTransient && attempt < retries) {
        attempt++;
        console.warn(`[Priora] Gemini API 503 error on attempt ${attempt}. Retrying in ${delay}ms...`, err);
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2; // exponential backoff
      } else {
        // Fall back from gemini-3.5-flash to gemini-3.1-flash-lite if we used the primary model
        if (params.model === "gemini-3.5-flash") {
          console.warn("[Priora] Primary gemini-3.5-flash failed. Switching to fallback model gemini-3.1-flash-lite...");
          const fallbackParams = { ...params, model: "gemini-3.1-flash-lite" };
          try {
            return await ai.models.generateContent(fallbackParams);
          } catch (fallbackErr) {
            console.error("[Priora] Fallback model gemini-3.1-flash-lite also failed:", fallbackErr);
            throw fallbackErr;
          }
        }
        throw err;
      }
    }
  }
}

// API: Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// API: Extract information from transcript before plan generation
app.post("/api/extract", async (req, res) => {
  try {
    const { text, currentTime } = req.body;

    if (!text || typeof text !== "string" || text.trim() === "") {
      return res.status(400).json({ error: "Input text is required" });
    }

    const ai = getAI();

    const systemInstruction = 
      "You are 'Priora', an elite task extraction intelligence. " +
      "Your objective is to carefully analyze a messy speech transcript and extract structural information to assist schedule building.\n\n" +
      "Extract into 5 categories:\n" +
      "1. tasks: Actionable things the user has to do. Make them concise.\n" +
      "2. schedule: Any fixed scheduled events like classes, lectures, meetings, work shifts, or medical appointments.\n" +
      "3. deadlines: Express deadlines, due dates, or target times (e.g. 'tomorrow at 4 PM').\n" +
      "4. availability: Mentioned available hours or constraints (e.g. 'I am free after 4 PM' or 'only 3 hours to work').\n" +
      "5. priorities: Any explicit prioritization indications or urgency notes.";

    const prompt = `
Reference time: ${currentTime || new Date().toISOString()}
Messy Speech Transcript:
"${text}"

Extract the tasks, schedule, deadlines, availability, and priorities from the transcript. Make them clear, human-readable bullet points. If a category has no mentions, return an empty array for that category.
`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Extracted concise actionable tasks."
            },
            schedule: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Classes, meetings, and general scheduled routines."
            },
            deadlines: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Stated task deadlines or due times."
            },
            availability: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Stated available hours, free slots, or time constraints."
            },
            priorities: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Stated priority signals, important targets or urgency preferences."
            }
          },
          required: ["tasks", "schedule", "deadlines", "availability", "priorities"]
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json(parsedData);

  } catch (error: any) {
    console.warn("Gemini API call failed for extract, invoking local fallback extractor:", error);
    
    try {
      const { text } = req.body;
      const tasks: string[] = [];
      const schedule: string[] = [];
      const deadlines: string[] = [];
      const availability: string[] = [];
      const priorities: string[] = [];

      const sentences = text.split(/[.!?]|\band\b/i).map((s: string) => s.trim()).filter((s: string) => s.length > 5);

      for (const sent of sentences) {
        const lower = sent.toLowerCase();
        
        if (lower.includes("priority") || lower.includes("top") || lower.includes("important") || lower.includes("critical") || lower.includes("must")) {
          priorities.push(sent);
        }
        
        if (lower.includes("class") || lower.includes("lecture") || lower.includes("meeting") || lower.includes("appointment") || lower.includes("session") || (lower.includes("from") && (lower.includes("am") || lower.includes("pm")))) {
          schedule.push(sent);
        } else if (lower.includes("due") || lower.includes("by") || lower.includes("deadline") || lower.includes("tomorrow") || lower.includes("tonight") || lower.includes("friday")) {
          deadlines.push(sent);
        } else if (lower.includes("free") || lower.includes("available") || lower.includes("hour") || lower.includes("time to")) {
          availability.push(sent);
        } else {
          tasks.push(sent);
        }
      }

      if (tasks.length === 0 && schedule.length === 0) {
        tasks.push(text);
      }

      res.json({
        tasks,
        schedule,
        deadlines,
        availability,
        priorities
      });
    } catch (fallbackErr) {
      console.error("Local fallback extractor failed:", fallbackErr);
      res.status(500).json({ error: "Failed to parse text input." });
    }
  }
});

// API: Analyze messy tasks / input
app.post("/api/analyze", async (req, res) => {
  try {
    const { text, preferences = [], currentTime, existingTasksSummary = "" } = req.body;

    if (!text || typeof text !== "string" || text.trim() === "") {
      return res.status(400).json({ error: "Input text is required" });
    }

    const ai = getAI();

    const systemInstruction = 
      "You are 'Priora', an elite productivity execution operating system. " +
      "Your core goal is to stop procrastination by instantly converting messy inputs into prioritized execution queues.\n\n" +
      "CRITICAL RULES:\n" +
      "1. You MUST ALWAYS know exactly what the user should work on RIGHT NOW, assigning rank 1 to that task.\n" +
      "2. Calculate execution metrics for every single task: 'urgency_score' (1-10), 'deadline_proximity' (1-10), 'effort_score' (1-10), 'dependency_impact' (1-10, blockers or downstream value), 'risk_score' (1-10), and 'user_preference_weight' (1-10).\n" +
      "3. Generate 'recommended_rank' (1 for highest priority, 2 for second, etc.) and 'reason_for_rank' (e.g. 'Due in 18 hours', 'Highest future impact', or 'Can safely be delayed'). Defer lower-value tasks automatically.\n" +
      "4. Generate 'recommended_start_time' (e.g., '10:00 AM' or '02:30 PM') and a highly specific 'suggested_next_action' which is a physical action.\n" +
      "5. MICROTASK QUALITY: DO NOT generate generic subtasks. All micro-steps MUST be concrete physical actions. " +
      "Bad: 'Research topic', 'Work on project', 'Continue work'. " +
      "Good: 'Open project repository', 'Create heatmap data loader', 'Test API endpoint'.";

    const prompt = `
Reference time: ${currentTime || new Date().toISOString()}
User Preference Rules / Context:
${preferences.length > 0 ? preferences.map((p: string, i: number) => `- ${p}`).join("\n") : "No custom rules provided."}

Existing tasks on user's plate:
${existingTasksSummary || "None listed."}

Messy User Input to parse and plan:
"${text}"

Extract individual tasks and calculate the complete suite of execution metrics. For the date/time reference, infer specific targets relative to the reference time. Ensure the top-priority task has recommended_rank = 1. Ensure all micro-steps are concrete physical actions.
`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              description: "List of extracted, resolved individual tasks.",
              items: {
                type: Type.OBJECT,
                properties: {
                  title: {
                    type: Type.STRING,
                    description: "Clear, concise, and professional task name.",
                  },
                  category: {
                    type: Type.STRING,
                    description: "Task category (e.g., Work, Study, Health, Personal, Finance, Housework, Leisure). Use appropriate fits.",
                  },
                  urgency_score: {
                    type: Type.INTEGER,
                    description: "Calculated task urgency out of 10. (1 = very flexible, 10 = missed or due in minutes).",
                  },
                  effort_score: {
                    type: Type.INTEGER,
                    description: "Estimated focus/cognitive load required from 1 to 10 (1 = trivial, 10 = massive/all-day focus).",
                  },
                  risk_level: {
                    type: Type.STRING,
                    description: "Calculated procrastination or bottleneck risk: High, Medium, Low.",
                  },
                  suggested_priority: {
                    type: Type.STRING,
                    description: "Priora recommendation: Critical, High, Medium, Low.",
                  },
                  suggested_next_action: {
                    type: Type.STRING,
                    description: "The absolute first physical micro-action (e.g. 'Open project repository and clone the main branch' rather than 'Research'). Allows breaking inertia.",
                  },
                  micro_steps: {
                    type: Type.ARRAY,
                    description: "Exactly 4 logical, sequentially numbered short sub-tasks that are concrete physical actions.",
                    items: { type: Type.STRING },
                  },
                  recommended_time_block: {
                    type: Type.STRING,
                    description: "Suggested time slot or window today/tomorrow to solve this (e.g., '10:00 AM - 11:30 AM' or 'Evening block (7 PM - 8:30 PM)').",
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "A supportive 1-2 sentence voice explaining the priority & scheduling slot, respecting user rules.",
                  },
                  deadline_proximity: {
                    type: Type.INTEGER,
                    description: "Proximity to the task's deadline, from 1 (flexible/far) to 10 (extremely near/overdue).",
                  },
                  dependency_impact: {
                    type: Type.INTEGER,
                    description: "The impact of blocking or unlocking downstream tasks, from 1 (no dependencies) to 10 (critical blocker).",
                  },
                  risk_score: {
                    type: Type.INTEGER,
                    description: "Procrastination or failure risk score from 1 to 10.",
                  },
                  user_preference_weight: {
                    type: Type.INTEGER,
                    description: "Weight aligned with active user habits/rules, from 1 (violates or neutral) to 10 (highly aligned/preferred time).",
                  },
                  recommended_rank: {
                    type: Type.INTEGER,
                    description: "Sequential recommended rank across extracted tasks starting from 1.",
                  },
                  reason_for_rank: {
                    type: Type.STRING,
                    description: "A short, impact-focused reason for this specific rank (e.g., 'Due in 18 hours', 'Highest future impact', or 'Can safely be delayed').",
                  },
                  recommended_start_time: {
                    type: Type.STRING,
                    description: "Recommended specific start time (e.g., '10:00 AM' or '03:15 PM').",
                  }
                },
                required: [
                  "title",
                  "category",
                  "urgency_score",
                  "effort_score",
                  "risk_level",
                  "suggested_priority",
                  "suggested_next_action",
                  "micro_steps",
                  "recommended_time_block",
                  "explanation",
                  "deadline_proximity",
                  "dependency_impact",
                  "risk_score",
                  "user_preference_weight",
                  "recommended_rank",
                  "reason_for_rank",
                  "recommended_start_time"
                ],
              },
            },
          },
          required: ["tasks"],
        },
      },
    });

    const parsedJson = JSON.parse(response.text || "{}");
    res.json(parsedJson);

  } catch (error: any) {
    console.warn("Gemini API call failed, invoking Priora Emergency Recovery Engine:", error);
    
    // Smooth fallback parsing so that transient 503 or quota limits NEVER crash the application
    try {
      const { text, preferences = [] } = req.body;
      const tasksList: any[] = [];
      
      // Clean up punctuation, separate by "and", commas, or semicolons
      const rawPhrases = text
        .replace(/\b(and the|and also|then)\b/gi, ",")
        .split(/[;,.]|\band\b/i);

      for (let phrase of rawPhrases) {
        let cleaned = phrase.trim();
        // Remove conversational prefixes
        cleaned = cleaned.replace(/^(i have to|i need to|must|need to|should|i want to|go to|want to|please|can you)/gi, "").trim();
        if (cleaned.length < 4) continue;

        // Capitalize first letter
        cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

        // Map Category based on keywords
        let category = "Personal";
        const lowercasePhrase = cleaned.toLowerCase();
        
        if (/\b(study|prep|exam|midterm|test|quiz|physics|chemistry|chem|math|lab|homework|assignment|read|lecture|class|school|college|uni)\b/.test(lowercasePhrase)) {
          category = "Study";
        } else if (/\b(client|marketing|slide|deck|presentation|figma|meeting|develop|code|bug|auth|platform|work|report|invoice|billing|meeting|office|deploy)\b/.test(lowercasePhrase)) {
          category = "Work";
        } else if (/\b(gym|workout|cardio|doctor|run|jog|sleep|meditate|health|exercise|dentist|appointment)\b/.test(lowercasePhrase)) {
          category = "Health";
        } else if (/\b(pay|rent|finance|buy|grocery|groceries|laundry|clean|dishes|house|apartment|shop)\b/.test(lowercasePhrase)) {
          category = "Finance";
        }

        // Urgency, Effort & Priority scores
        let urgency = 5;
        let effort = 5;
        let pBlock = "Scheduled Block (3:00 PM - 4:30 PM)";
        let deadline = "Tonight";

        if (/\b(tomorrow|morning)\b/.test(lowercasePhrase)) {
          urgency = 8;
          effort = 7;
          deadline = "Tomorrow morning";
          pBlock = "Morning block (9:00 AM - 10:30 AM)";
        } else if (/\b(tonight|today|immediately|asap|urgent)\b/.test(lowercasePhrase)) {
          urgency = 9;
          effort = 6;
          deadline = "Tonight";
          pBlock = "Evening focused block (6 PM - 7:30 PM)";
        } else if (/\b(week|next week|friday)\b/.test(lowercasePhrase)) {
          urgency = 4;
          effort = 8;
          deadline = "By end of week";
          pBlock = "Mid-week deep focus session";
        }

        const riskVal = effort >= 7 || urgency >= 8 ? "High" : effort >= 4 ? "Medium" : "Low";
        const priority = urgency >= 8 ? "Critical" : urgency >= 6 ? "High" : "Medium";

        // Generate customized immediate mini steps to prevent block
        const suggestedNext = `Set up reference material and outline initial blocks for ${cleaned}`;
        const microSteps = [
          `Review exact requirements and prepare references for "${cleaned}"`,
          `Formulate initial draft, layout, or setup of "${cleaned}"`,
          `Execute main segments and refine detail variables for "${cleaned}"`,
          `Perform final pass, inspect results, and save completed work for "${cleaned}"`
        ];

        tasksList.push({
          title: cleaned,
          category,
          urgency_score: urgency,
          effort_score: effort,
          risk_level: riskVal,
          suggested_priority: priority,
          suggested_next_action: suggestedNext,
          micro_steps: microSteps,
          recommended_time_block: pBlock,
          deadline: deadline,
          explanation: `Priora Emergency Recovery Coach formulated this task from your text. Standard priority rules was executed effectively.`
        });
      }

      if (tasksList.length > 0) {
        return res.json({ tasks: tasksList });
      }
    } catch (fallbackErr) {
      console.error("Even fallback parsing failed:", fallbackErr);
    }

    res.status(500).json({ 
      error: "Google Gemini is currently experiencing extreme demand. Please check Settings > Secrets or submit your targets via + Manual Add." 
    });
  }
});

// API: Break down a task into specific micro-steps
app.post("/api/breakdown", async (req, res) => {
  try {
    const { title, category, deadline, effort_score } = req.body;
    if (!title) {
      return res.status(400).json({ error: "Task title is required" });
    }

    const ai = getAI();
    const systemInstruction = "You are a precise task breakdown assistant. Return ONLY a JSON array of strings.";
    const prompt = `You are breaking down this specific task: ${title}. The category is ${category || "General"}. Deadline is ${deadline || "None"}. Generate exactly 4 micro-steps that are specific to THIS task only. Each step must be a concrete physical action directly related to the task title. Do not generate generic steps. Do not invent unrelated actions. Return only a JSON array of step strings.`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Exactly 4 micro-steps for this specific task."
        }
      }
    });

    let steps = JSON.parse(response.text || "[]");
    if (!Array.isArray(steps) || steps.length === 0) {
      steps = [
        `Review specific requirements and prepare layout for "${title}"`,
        `Start drafting core parts and initial blocks of "${title}"`,
        `Flesh out detail items and address minor requirements of "${title}"`,
        `Double check the results, resolve errors, and complete "${title}"`
      ];
    }
    while (steps.length < 4) {
      steps.push(`Continue active progress steps for "${title}"`);
    }
    steps = steps.slice(0, 4);

    res.json({ steps });
  } catch (error) {
    console.error("Failed to generate steps:", error);
    const title = req.body.title || "Task";
    const steps = [
      `Review specific requirements and prepare layout for "${title}"`,
      `Start drafting core parts and initial blocks of "${title}"`,
      `Flesh out detail items and address minor requirements of "${title}"`,
      `Double check the results, resolve errors, and complete "${title}"`
    ];
    res.json({ steps });
  }
});

// API: Re-prioritize active task list using AI
app.post("/api/prioritize", async (req, res) => {
  try {
    const { tasks = [], preferences = [], currentTime, availableHours = 4 } = req.body;

    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.json({ prioritizedTasks: [] });
    }

    const ai = getAI();

    const systemInstruction = 
      "You are 'Priora', the server-side AI prioritization engine of an elite focus execution OS. " +
      "Your core task is to re-evaluate and compare ALL of the user's active tasks relative to each other.\n\n" +
      "CRITICAL RULES:\n" +
      "1. You MUST ALWAYS know exactly what the user should work on RIGHT NOW, assigning recommended_rank = 1 to that task.\n" +
      "2. Sort and rank all tasks sequentially: recommended_rank = 1, 2, 3... based on relative urgency, deadline proximity, effort, dependency impact, and user rules.\n" +
      "3. Generate a distinct, realistic, impact-focused 'reason_for_rank' for EACH task (e.g., 'Due in 18 hours', 'Highest future impact', or 'Can safely be delayed'). Automatically defer lower-value or less urgent tasks.\n" +
      "4. Calculate exact numeric scores from 1 to 10 for each task: urgency_score, deadline_proximity, effort_score, dependency_impact, risk_score, and user_preference_weight.\n" +
      "5. Provide a recommended specific start time (e.g., '09:00 AM') and a concrete physical next step (e.g., 'Open project repository' instead of 'Research').";

    const prompt = `
Current Time: ${currentTime || new Date().toISOString()}
Today's Available Free Window: ${availableHours} focus hours
User Rules & Preferences:
${preferences.length > 0 ? preferences.map((p: string) => `- ${p}`).join("\n") : "No custom rules provided."}

Active tasks to re-prioritize:
${JSON.stringify(tasks.map((t: any) => ({
  id: t.id,
  title: t.title,
  category: t.category,
  deadline: t.deadline || "",
  user_override_priority: t.user_override_priority || null,
  user_override_time_block: t.user_override_time_block || null,
  urgency_score: t.urgency_score || 5,
  effort_score: t.effort_score || 5,
  user_notes: t.user_notes || ""
})))}

Evaluate and return prioritized details for EACH input task. Assign realistic urgency, proximity, dependency impact, and user preference weights based on deadlines and rules. Ensure the absolute best-matching focus task for 'right now' is rank 1. All micro-steps/actions must be concrete physical actions.
`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            prioritizedTasks: {
              type: Type.ARRAY,
              description: "Re-prioritized task items aligned with the user ID schema.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: {
                    type: Type.STRING,
                    description: "The original unique task ID provided in the request.",
                  },
                  suggested_priority: {
                    type: Type.STRING,
                    description: "AI-recommended task priority: Critical, High, Medium, or Low.",
                  },
                  recommended_time_block: {
                    type: Type.STRING,
                    description: "Recommended visual time-block slot, e.g. '09:00 - 10:30' or '15:00 - 16:30'.",
                  },
                  urgency_score: {
                    type: Type.NUMBER,
                    description: "Urgency value score from 1 to 10.",
                  },
                  effort_score: {
                    type: Type.NUMBER,
                    description: "Calculated task effort score from 1 to 10.",
                  },
                  risk_level: {
                    type: Type.STRING,
                    description: "Calculated risk level: High, Medium, or Low.",
                  },
                  suggested_next_action: {
                    type: Type.STRING,
                    description: "Instant physical next step, e.g., 'Draft thesis sentence' or 'Open project repository'.",
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "A short, 1-sentence coaching explanation of why this priority/block was chosen.",
                  },
                  ai_confidence_score: {
                    type: Type.INTEGER,
                    description: "AI confidence alignment score from 1 to 100 today.",
                  },
                  deadline_proximity: {
                    type: Type.INTEGER,
                    description: "Proximity score to the task's deadline, from 1 (flexible/far) to 10 (extremely near/overdue).",
                  },
                  dependency_impact: {
                    type: Type.INTEGER,
                    description: "Downstream or dependency impact score, from 1 to 10.",
                  },
                  risk_score: {
                    type: Type.INTEGER,
                    description: "Failure/procrastination risk score, from 1 to 10.",
                  },
                  user_preference_weight: {
                    type: Type.INTEGER,
                    description: "Alignment weight with active user rules, from 1 to 10.",
                  },
                  recommended_rank: {
                    type: Type.INTEGER,
                    description: "Relative rank among the tasks starting from 1 (most critical RIGHT NOW).",
                  },
                  reason_for_rank: {
                    type: Type.STRING,
                    description: "A short, clear explanation of this rank (e.g., 'Due in 18 hours', 'Highest future impact', or 'Can safely be delayed').",
                  },
                  recommended_start_time: {
                    type: Type.STRING,
                    description: "Recommended visual start time (e.g. '09:00 AM' or '04:00 PM').",
                  }
                },
                required: [
                  "id", 
                  "suggested_priority", 
                  "recommended_time_block", 
                  "urgency_score", 
                  "risk_level", 
                  "suggested_next_action", 
                  "explanation", 
                  "ai_confidence_score",
                  "deadline_proximity",
                  "dependency_impact",
                  "risk_score",
                  "user_preference_weight",
                  "recommended_rank",
                  "reason_for_rank",
                  "recommended_start_time"
                ]
              }
            }
          },
          required: ["prioritizedTasks"]
        }
      }
    });

    const parsedData = JSON.parse(response.text);
    if (parsedData && Array.isArray(parsedData.prioritizedTasks)) {
      return res.json({ prioritizedTasks: parsedData.prioritizedTasks });
    }

    throw new Error("Invalid structure returned from Gemini prioritizing model");
  } catch (error: any) {
    console.error("AI Prioritize error:", error);
    // Secure fail-soft fallback: return tasks with client-computed priority/ordering and default engine metrics
    const fallbackSlots = [
      "09:00 - 10:00",
      "10:00 - 11:00",
      "11:00 - 12:00",
      "13:00 - 14:00",
      "14:00 - 15:00",
      "15:00 - 16:00",
      "16:00 - 17:00",
      "18:00 - 19:00",
    ];
    return res.json({
      prioritizedTasks: req.body.tasks.map((t: any, idx: number) => ({
        id: t.id,
        suggested_priority: t.user_override_priority || t.suggested_priority || "Medium",
        recommended_time_block:
          t.user_override_time_block ||
          t.recommended_time_block ||
          fallbackSlots[idx % fallbackSlots.length],
        urgency_score: t.urgency_score || 5,
        effort_score: t.effort_score || 5,
        risk_level: t.risk_level || "Medium",
        suggested_next_action: t.suggested_next_action || "Open first step of active task backlog item.",
        explanation: "Maintained baseline queue matching previous parameters due to cloud connection throttling.",
        ai_confidence_score: Math.max(60, 95 - idx * 5),
        deadline_proximity: 5,
        dependency_impact: 4,
        risk_score: 5,
        user_preference_weight: 6,
        recommended_rank: idx + 1,
        reason_for_rank: idx === 0 ? "Highest urgency based on deadline" : idx === 1 ? "Significant downstream impact" : "Can safely be delayed",
        recommended_start_time: idx === 0 ? "09:00 AM" : idx === 1 ? "11:00 AM" : "02:00 PM"
      }))
    });
  }
});

// Create the dev/prod hosting routes
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
