import { z } from "zod";

export const UserSchema = z.object({
  _id: z.string().optional(),
  name: z.string().optional(),
  email: z.string().optional(),
  passwordHash: z.string().optional(),
  image: z.string().optional(),
  oauthProvider: z.string().optional(),
  createdAt: z.string().or(z.date()),
  preferences: z
    .object({
      theme: z.string().default("pastel"),
      fontScale: z.number().default(1.0),
      reducedMotion: z.boolean().default(false),
      soundOn: z.boolean().default(true),
    })
    .default({
      theme: "pastel",
      fontScale: 1.0,
      reducedMotion: false,
      soundOn: true,
    }),
});

export const NotebookSchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  subjects: z.array(z.string()),
  startDate: z.string(), // YYYY-MM-DD
  endDate: z.string(), // YYYY-MM-DD
  hoursPerDay: z.number().min(0.5),
  offDays: z.array(z.string()).default([]),
  difficulty: z.record(z.string(), z.string()).optional(), // subject -> 'easy'|'medium'|'hard'
  subjectPriorities: z.record(z.string(), z.enum(["low", "medium", "high"])).optional(),
  subjectExamDates: z.record(z.string(), z.string()).optional(),
  topicsBySubject: z.record(z.string(), z.array(z.string())).optional(),
  learningGoal: z.string().optional(),
  status: z.enum(["active", "completed", "archived"]).default("active"),
  generatedGuide: z.string().optional(),
  generatedSchedule: z.any().optional(), // Raw JSON schedule block map
  resources: z.string().optional(),
  completedBlocks: z.array(z.string()).default([]),
  createdAt: z.string().or(z.date()),
});

export const ScheduleItemSchema = z.object({
  _id: z.string().optional(),
  notebookId: z.string(),
  date: z.string(), // YYYY-MM-DD
  startTime: z.string(), // HH:MM
  endTime: z.string(), // HH:MM
  subject: z.string(),
  topicTag: z.string().optional(),
  task: z.string(),
  videoRecommendation: z.any().optional(),
  completed: z.boolean().default(false),
});

export const PomodoroSessionSchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  notebookId: z.string().optional(),
  startedAt: z.string().or(z.date()),
  durationMinutes: z.number(),
  mode: z.enum(["focus", "break"]),
  completed: z.boolean().default(false),
});

export const StudyEventSchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  date: z.string(), // YYYY-MM-DD
  durationMinutes: z.number(),
  type: z.string(), // e.g., 'focus', 'hydration', 'break'
});

export const JournalEntrySchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  notebookId: z.string().optional(),
  content: z.string(),
  moodRating: z.number().min(1).max(5).optional(),
  createdAt: z.string().or(z.date()),
});

export const AmbientSoundSchema = z.object({
  _id: z.string().optional(),
  name: z.string(),
  url: z.string(),
  category: z.string(),
  isUserUploaded: z.boolean().default(false),
  userId: z.string().optional(),
});

export const UsageCounterSchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  date: z.string(), // YYYY-MM-DD
  geminiCalls: z.number().default(0),
  embeddingCalls: z.number().default(0),
  youtubeUnits: z.number().default(0),
});

export const QaMessageSchema = z.object({
  _id: z.string().optional(),
  notebookId: z.string(),
  userId: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  citedChunkIds: z.array(z.string()).optional(),
  createdAt: z.string().or(z.date()),
});

// Infer types
export type User = z.infer<typeof UserSchema>;
export type Notebook = z.infer<typeof NotebookSchema>;
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
export type PomodoroSession = z.infer<typeof PomodoroSessionSchema>;
export type StudyEvent = z.infer<typeof StudyEventSchema>;
export type JournalEntry = z.infer<typeof JournalEntrySchema>;
export type AmbientSound = z.infer<typeof AmbientSoundSchema>;
export type UsageCounter = z.infer<typeof UsageCounterSchema>;
export type QaMessage = z.infer<typeof QaMessageSchema>;
