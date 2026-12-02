import { calendarDay } from "./recurringJobAction";
import type { ConvertRecurringJobForm, ConvertRecurringJobPayload } from "../types/convertRecurringJob";

export const recurringFrequencies = ["Weekly", "Monthly", "Quarterly"];

const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export const firstRecurringDate = (startDate: string, frequency: string): string | undefined => {
  if (!validDate(startDate) || !recurringFrequencies.includes(frequency)) return;
  const date = new Date(`${startDate}T00:00:00Z`);
  if (frequency === "Weekly") date.setUTCDate(date.getUTCDate() + 7);
  else {
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + (frequency === "Monthly" ? 1 : 3));
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, lastDay));
  }
  return date.toISOString().slice(0, 10);
};

export const validateRecurringJob = (form: ConvertRecurringJobForm, now = new Date()): { field: string; message: string } | undefined => {
  if (!recurringFrequencies.includes(form.frequency)) return { field: "recurring-frequency", message: "Select a recurrence frequency." };
  if (!validDate(form.startDate) || form.startDate < calendarDay(now)) return { field: "recurring-start-date", message: "Select a start date that is today or later." };
  const minimumEnd = firstRecurringDate(form.startDate, form.frequency)!;
  if (!validDate(form.endDate) || form.endDate < minimumEnd) return { field: "recurring-end-date", message: `Select an end date on or after ${minimumEnd} to allow at least one recurring occurrence.` };
  const seen = new Set<string>();
  for (const [index, day] of form.reminderDates.entries()) {
    if (!validDate(day) || day < form.startDate || day > form.endDate) return { field: `recurring-reminder-${index}`, message: "Select a reminder date within the start and end dates, or remove the reminder." };
    if (seen.has(day)) return { field: `recurring-reminder-${index}`, message: "Each reminder date must be different." };
    seen.add(day);
  }
};

export const buildRecurringJobPayload = (form: ConvertRecurringJobForm): ConvertRecurringJobPayload => ({
  frequency: form.frequency as ConvertRecurringJobPayload["frequency"],
  startDate: form.startDate,
  endDate: form.endDate,
  reminderDates: form.reminderDates.map((day) => ({ day })),
});
