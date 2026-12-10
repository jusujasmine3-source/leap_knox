/**
 * CONFIGURABLE UNIVERSITY POLICY
 * ==============================
 * The COMP 217 brief explicitly forbids inventing university policy
 * (assessment weightings, grading scales, deadlines). Every value here is a
 * PLACEHOLDER that must be confirmed by the university before production.
 *
 * Each item is flagged with `confirmed: false`. The UI surfaces a visible
 * "Policy pending confirmation" marker wherever these values are used so a
 * reviewer is never misled into thinking they are official.
 */

export interface PolicyItem<T> {
  value: T;
  confirmed: boolean;
  note: string;
}

export interface AssessmentCriterion {
  key: string;
  label: string;
  weight: number; // percentage, must total 100 when confirmed
}

export const POLICIES = {
  assessmentCriteria: {
    value: [
      { key: "technical", label: "Technical Competence", weight: 30 },
      { key: "professionalism", label: "Professionalism & Conduct", weight: 20 },
      { key: "communication", label: "Communication", weight: 20 },
      { key: "initiative", label: "Initiative & Problem Solving", weight: 20 },
      { key: "attendance", label: "Attendance & Punctuality", weight: 10 },
    ] as AssessmentCriterion[],
    confirmed: false,
    note: "Placeholder weighting. Confirm official criteria and weightings with the university.",
  } as PolicyItem<AssessmentCriterion[]>,

  gradingScale: {
    value: [
      { min: 80, label: "A", descriptor: "Excellent" },
      { min: 70, label: "B", descriptor: "Very Good" },
      { min: 60, label: "C", descriptor: "Good" },
      { min: 50, label: "D", descriptor: "Satisfactory" },
      { min: 0, label: "F", descriptor: "Unsatisfactory" },
    ],
    confirmed: false,
    note: "Placeholder grading scale. Confirm official grade boundaries.",
  } as PolicyItem<{ min: number; label: string; descriptor: string }[]>,

  applicationDeadlineDays: {
    value: 14,
    confirmed: false,
    note: "Placeholder application window. Confirm official deadline policy.",
  } as PolicyItem<number>,

  minInternshipWeeks: {
    value: 12,
    confirmed: false,
    note: "Placeholder minimum internship duration. Confirm official requirement.",
  } as PolicyItem<number>,
} as const;

/** True when at least one policy is still unconfirmed (drives UI markers). */
export function hasUnconfirmedPolicy(): boolean {
  return Object.values(POLICIES).some((p) => !p.confirmed);
}

/** Compute a letter grade from a 0..100 score using the (placeholder) scale. */
export function gradeForScore(score: number): string {
  const scale = POLICIES.gradingScale.value;
  for (const band of scale) {
    if (score >= band.min) return band.label;
  }
  return "F";
}