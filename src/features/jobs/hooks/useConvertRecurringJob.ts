"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useStore } from "@/store/authStore";
import { reportFormError } from "@/lib/helpers/formValidation";
import { promiseErrorFunction } from "@/lib/helpers/promiseError";
import { convertJobToRecurring } from "../api/convertJobToRecurring";
import { buildRecurringJobPayload, firstRecurringDate, validateRecurringJob } from "../helpers/convertRecurringJob";
import { calendarDay, recurringJobAction } from "../helpers/recurringJobAction";
import { jobKeys } from "../queries/jobKeys";
import type { JobDetailsDto, JobDetailsViewModel } from "../types/jobDetails";
import type { ConvertRecurringJobForm } from "../types/convertRecurringJob";

export const useConvertRecurringJob = (job: JobDetailsViewModel, onClose: () => void, mode: "convert" | "renew" = "convert") => {
  const client = useQueryClient();
  const userId = useStore((state) => state.currentUser?._id);
  const pending = useRef(false);
  const [form, setForm] = useState<ConvertRecurringJobForm>({ frequency: "", startDate: "", endDate: "", reminderDates: [] });
  const eligible = Boolean(userId && userId === job.ownerId && recurringJobAction(job) === mode);
  const mutation = useMutation({
    mutationFn: convertJobToRecurring,
    onSuccess: async (response) => {
      await client.cancelQueries({ queryKey: jobKeys.detail(job.id) });
      const recurringId = response?.data?.recurringJobId ?? response?.data?.job?.recurringJobId;
      client.setQueriesData<JobDetailsDto>({ queryKey: jobKeys.detail(job.id) }, (current) => current?._id === job.id ? {
        ...current, isRecurring: true,
        ...(mode === "renew" ? { endDate: form.endDate } : {}),
        ...(typeof recurringId === "string" ? { recurringJobId: recurringId } : {}),
      } : current);
      toast.success(mode === "renew" ? "Recurring job renewed." : "Job converted to a recurring job.");
      onClose();
      await Promise.all([
        client.invalidateQueries({ queryKey: jobKeys.all }),
        client.invalidateQueries({ queryKey: ["dashboard-overview"] }),
      ]);
    },
    onError: (error) => {
      if (isAxiosError(error)) promiseErrorFunction(error);
      else toast.error(error instanceof Error ? error.message : "Unable to convert this job.");
    },
    onSettled: () => { pending.current = false; },
    retry: false,
  });
  const change = <K extends keyof ConvertRecurringJobForm>(field: K, value: ConvertRecurringJobForm[K]) => setForm((current) => ({ ...current, [field]: value }));
  const addReminder = () => setForm((current) => ({ ...current, reminderDates: [...current.reminderDates, ""] }));
  const removeReminder = (index: number) => setForm((current) => ({ ...current, reminderDates: current.reminderDates.filter((_, position) => position !== index) }));
  const changeReminder = (index: number, day: string) => setForm((current) => ({ ...current, reminderDates: current.reminderDates.map((value, position) => position === index ? day : value) }));
  const cancel = () => { if (!pending.current) onClose(); };
  const changeOpen = (open: boolean) => { if (!open) cancel(); };
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current || mutation.isPending) return;
    if (!eligible) { toast.error(`This job is no longer eligible for ${mode === "renew" ? "renewal" : "conversion"}. Refresh the job details.`); return; }
    const error = validateRecurringJob(form);
    if (error) { reportFormError(error.field, error.message); return; }
    pending.current = true;
    mutation.mutate({ jobId: job.id, payload: buildRecurringJobPayload(form) });
  };
  return {
    form, change, addReminder, removeReminder, changeReminder,
    cancel, changeOpen, submit, eligible, busy: mutation.isPending,
    today: calendarDay(new Date()), minimumEnd: firstRecurringDate(form.startDate, form.frequency),
  };
};
