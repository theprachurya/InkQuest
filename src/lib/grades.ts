export interface AssessmentItem {
  id: string;
  name: string;
  weightPct: number;
  scorePct: number | null; // null means upcoming / not yet graded
}

export interface GradeCourseRecord {
  _id?: string;
  id: string;
  userId: string;
  notebookId?: string;
  courseName: string;
  courseCode?: string;
  credits: number;
  targetPct: number;
  assessments: AssessmentItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface CourseMetrics {
  totalDeclaredWeight: number;
  completedWeight: number;
  remainingWeight: number;
  earnedWeightedPoints: number;
  currentStandingPct: number;
  projectedLetterGrade: string;
  gpa4: number;
  cgpa10: number;
  requiredOnRemainingPct: number | null;
  maxPossiblePct: number;
  isTargetReachable: boolean;
}

export function pctToGradePoints(pct: number): { letter: string; gpa4: number; cgpa10: number } {
  const p = Math.max(0, Math.min(100, pct));
  if (p >= 93) return { letter: "A", gpa4: 4.0, cgpa10: 10.0 };
  if (p >= 90) return { letter: "A-", gpa4: 3.7, cgpa10: 9.5 };
  if (p >= 87) return { letter: "B+", gpa4: 3.3, cgpa10: 9.0 };
  if (p >= 83) return { letter: "B", gpa4: 3.0, cgpa10: 8.5 };
  if (p >= 80) return { letter: "B-", gpa4: 2.7, cgpa10: 8.0 };
  if (p >= 77) return { letter: "C+", gpa4: 2.3, cgpa10: 7.5 };
  if (p >= 73) return { letter: "C", gpa4: 2.0, cgpa10: 7.0 };
  if (p >= 70) return { letter: "C-", gpa4: 1.7, cgpa10: 6.5 };
  if (p >= 65) return { letter: "D+", gpa4: 1.3, cgpa10: 6.0 };
  if (p >= 60) return { letter: "D", gpa4: 1.0, cgpa10: 5.5 };
  return { letter: "F", gpa4: 0.0, cgpa10: 0.0 };
}

export function computeCourseMetrics(
  course: Pick<GradeCourseRecord, "assessments" | "targetPct">,
): CourseMetrics {
  const assessments = Array.isArray(course.assessments) ? course.assessments : [];
  let totalDeclaredWeight = 0;
  let completedWeight = 0;
  let earnedWeightedPoints = 0;

  for (const item of assessments) {
    const w = Math.max(0, Number(item.weightPct) || 0);
    totalDeclaredWeight += w;
    if (item.scorePct !== null && item.scorePct !== undefined && Number.isFinite(Number(item.scorePct))) {
      const score = Math.max(0, Math.min(100, Number(item.scorePct)));
      completedWeight += w;
      earnedWeightedPoints += (score * w) / 100;
    }
  }

  const remainingWeight = Math.max(0, 100 - completedWeight);
  const currentStandingPct =
    completedWeight > 0 ? Math.round((earnedWeightedPoints / completedWeight) * 1000) / 10 : 0;
  const maxPossiblePct = Math.round((earnedWeightedPoints + remainingWeight) * 10) / 10;

  let requiredOnRemainingPct: number | null = null;
  if (remainingWeight > 0) {
    const neededPoints = course.targetPct - earnedWeightedPoints;
    requiredOnRemainingPct = Math.round(((neededPoints / remainingWeight) * 100) * 10) / 10;
  }

  const isTargetReachable =
    remainingWeight > 0
      ? requiredOnRemainingPct !== null && requiredOnRemainingPct <= 100
      : currentStandingPct >= course.targetPct;

  const { letter, gpa4, cgpa10 } = pctToGradePoints(currentStandingPct);

  return {
    totalDeclaredWeight: Math.round(totalDeclaredWeight * 10) / 10,
    completedWeight: Math.round(completedWeight * 10) / 10,
    remainingWeight: Math.round(remainingWeight * 10) / 10,
    earnedWeightedPoints: Math.round(earnedWeightedPoints * 100) / 100,
    currentStandingPct,
    projectedLetterGrade: completedWeight > 0 ? letter : "—",
    gpa4: completedWeight > 0 ? gpa4 : 0,
    cgpa10: completedWeight > 0 ? cgpa10 : 0,
    requiredOnRemainingPct,
    maxPossiblePct,
    isTargetReachable,
  };
}

export function computeSemesterGpa(
  courses: Pick<GradeCourseRecord, "assessments" | "targetPct" | "credits">[],
): { gpa4: number; cgpa10: number; totalCredits: number; gradedCredits: number } {
  let totalCredits = 0;
  let gradedCredits = 0;
  let sum4 = 0;
  let sum10 = 0;

  for (const c of courses) {
    const credits = Math.max(0, Number(c.credits) || 0);
    totalCredits += credits;
    const metrics = computeCourseMetrics(c);
    if (metrics.completedWeight > 0 && credits > 0) {
      gradedCredits += credits;
      sum4 += metrics.gpa4 * credits;
      sum10 += metrics.cgpa10 * credits;
    }
  }

  return {
    gpa4: gradedCredits > 0 ? Math.round((sum4 / gradedCredits) * 100) / 100 : 0,
    cgpa10: gradedCredits > 0 ? Math.round((sum10 / gradedCredits) * 100) / 100 : 0,
    totalCredits,
    gradedCredits,
  };
}
