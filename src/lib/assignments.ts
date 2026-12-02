export type AssignmentStatus = "todo" | "in_progress" | "done";
export type AssignmentPriority = "low" | "medium" | "high";

export interface AssignmentRecord {
  _id?: string;
  id: string;
  userId: string;
  notebookId?: string;
  course: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  priority: AssignmentPriority;
  weightPct?: number;
  status: AssignmentStatus;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}
