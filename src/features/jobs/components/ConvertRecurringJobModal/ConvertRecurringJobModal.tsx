"use client";

import { Plus, Trash2 } from "lucide-react";
import Button from "@/components/atoms/Button/Button";
import Input from "@/components/atoms/Input/Input";
import Label from "@/components/atoms/Label/Label";
import Select from "@/components/atoms/Select/Select";
import ModalWrapper from "@/components/atoms/ModalWrapper/ModalWrapper";
import { recurringFrequencies } from "../../helpers/convertRecurringJob";
import { useConvertRecurringJob } from "../../hooks/useConvertRecurringJob";
import type { JobDetailsViewModel } from "../../types/jobDetails";

export default function ConvertRecurringJobModal({ job, onClose, mode = "convert" }: { job: JobDetailsViewModel; onClose: () => void; mode?: "convert" | "renew" }) {
  const form = useConvertRecurringJob(job, onClose, mode);
  return (
    <ModalWrapper open title={mode === "renew" ? "Renew Recurring Job" : "Convert to Recurring Job"} description="Choose how often this job repeats and when the schedule starts and ends." onClose={form.changeOpen} showCloseButton={!form.busy} className="max-w-xl!" headerClassName="border-b border-[#ECECEC] pb-5">
      <form noValidate onSubmit={form.submit} className="space-y-6 pt-5">
        <fieldset disabled={form.busy} className="min-w-0 space-y-5">
          <div className="space-y-2" data-validation-field="recurring-frequency">
            <Label htmlFor="recurring-frequency" title="Frequency" />
            <Select id="recurring-frequency" name="recurring-frequency" required options={recurringFrequencies} placeholder="Select frequency" value={form.form.frequency} onChange={(event) => form.change("frequency", event.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2" data-validation-field="recurring-start-date">
              <Label htmlFor="recurring-start-date" title="Start date" />
              <Input type="date" id="recurring-start-date" name="recurring-start-date" required disabled={form.busy} min={form.today} value={form.form.startDate} onChange={(event) => form.change("startDate", event.target.value)} />
            </div>
            <div className="space-y-2" data-validation-field="recurring-end-date">
              <Label htmlFor="recurring-end-date" title="End date" />
              <Input type="date" id="recurring-end-date" name="recurring-end-date" required disabled={form.busy} min={form.minimumEnd ?? (form.form.startDate || form.today)} value={form.form.endDate} onChange={(event) => form.change("endDate", event.target.value)} />
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="font-exo font-medium text-[#474C48]">Reminder dates <span className="text-xs font-normal text-[#737774]">(Optional)</span></p>
              <button type="button" onClick={form.addReminder} className="inline-flex items-center gap-1 text-sm text-[#18A154] disabled:opacity-50"><Plus className="size-4" />Add reminder</button>
            </div>
            {form.form.reminderDates.map((day, index) => (
              <div key={index} className="space-y-2" data-validation-field={`recurring-reminder-${index}`}>
                <Label htmlFor={`recurring-reminder-${index}`} title={`Reminder ${index + 1}`} />
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1"><Input type="date" id={`recurring-reminder-${index}`} name={`recurring-reminder-${index}`} disabled={form.busy} min={form.form.startDate || form.today} max={form.form.endDate || undefined} value={day} onChange={(event) => form.changeReminder(index, event.target.value)} /></div>
                  <button type="button" aria-label={`Remove reminder ${index + 1}`} onClick={() => form.removeReminder(index)} className="rounded-lg bg-[#F9F9F9] p-3 text-[#FF547D]"><Trash2 className="size-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-4 border-t border-[#ECECEC] pt-5">
          <Button type="button" variant="default" className="h-11 w-full" disabled={form.busy} onClick={form.cancel}>Cancel</Button>
          <Button type="submit" variant="primary" className="h-11 w-full" loading={form.busy} disabled={form.busy}>{mode === "renew" ? "Renew job" : "Convert job"}</Button>
        </div>
      </form>
    </ModalWrapper>
  );
}
