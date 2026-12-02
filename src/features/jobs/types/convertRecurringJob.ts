export type RecurringFrequency = "Weekly" | "Monthly" | "Quarterly";

export interface ConvertRecurringJobPayload {
  frequency: RecurringFrequency;
  startDate: string;
  endDate: string;
  reminderDates: { day: string }[];
}

export interface ConvertRecurringJobForm {
  frequency: string;
  startDate: string;
  endDate: string;
  reminderDates: string[];
}
