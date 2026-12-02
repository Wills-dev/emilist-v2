/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./helpers/loadSource.cjs");
const statusHelpers = load("src/features/jobs/helpers/manageJobs.ts", { "./jobList": { formatDuration() {} } });
const recurrence = load("src/features/jobs/helpers/recurringJobAction.ts", { "./manageJobs": statusHelpers });
const helpers = load("src/features/jobs/helpers/convertRecurringJob.ts", { "./recurringJobAction": recurrence });
const now = new Date("2026-11-30T23:30:00Z"); // December 1 in Lagos.
const valid = { frequency: "Monthly", startDate: "2026-12-01", endDate: "2027-12-01", reminderDates: ["2026-12-25"] };

test("recurrence validates dates, frequency, optional reminders and the first invalid field", () => {
  assert.equal(helpers.validateRecurringJob(valid, now), undefined);
  assert.equal(helpers.validateRecurringJob({ ...valid, reminderDates: [] }, now), undefined);
  for (const [changes, field] of [
    [{ frequency: "Daily", startDate: "" }, "recurring-frequency"],
    [{ startDate: "2026-11-30" }, "recurring-start-date"],
    [{ startDate: "2026-02-30" }, "recurring-start-date"],
    [{ endDate: "2026-12-15" }, "recurring-end-date"],
    [{ reminderDates: [""] }, "recurring-reminder-0"],
    [{ reminderDates: ["2026-11-30"] }, "recurring-reminder-0"],
    [{ reminderDates: ["2027-12-02"] }, "recurring-reminder-0"],
    [{ reminderDates: ["2026-12-25", "2026-12-25"] }, "recurring-reminder-1"],
  ]) assert.equal(helpers.validateRecurringJob({ ...valid, ...changes }, now)?.field, field);
  assert.equal(helpers.validateRecurringJob({ ...valid, reminderDates: [valid.startDate, valid.endDate] }, now), undefined);
});

test("first recurrence handles weekly, quarterly and month-end boundaries", () => {
  assert.equal(helpers.firstRecurringDate("2026-12-28", "Weekly"), "2027-01-04");
  assert.equal(helpers.firstRecurringDate("2027-01-31", "Monthly"), "2027-02-28");
  assert.equal(helpers.firstRecurringDate("2028-01-31", "Monthly"), "2028-02-29");
  assert.equal(helpers.firstRecurringDate("2026-11-30", "Quarterly"), "2027-02-28");
  assert.equal(helpers.firstRecurringDate("bad", "Weekly"), undefined);
});

test("conversion sends the documented PATCH URL and JSON payload", async () => {
  const calls = [];
  const api = load("src/features/jobs/api/convertJobToRecurring.ts", { "@/lib/axiosInstance": { axiosInstance: { patch: async (...args) => { calls.push(args); return { data: { message: "success" } }; } } } });
  const payload = helpers.buildRecurringJobPayload(valid);
  await api.convertJobToRecurring({ jobId: "job/id", payload });
  assert.deepEqual(calls, [["/jobs/job%2Fid/convert-to-recurring", { frequency: "Monthly", startDate: "2026-12-01", endDate: "2027-12-01", reminderDates: [{ day: "2026-12-25" }] }]]);
});

const harness = (userId = "owner", overrides = {}, mode = "convert") => {
  const states = [], refs = [], configs = [], sent = [], errors = [], updates = [], invalidations = [];
  let stateIndex = 0, refIndex = 0, closed = 0;
  const job = { id: "job-id", ownerId: "owner", jobUrgency: "right_now", status: "active", acceptedApplicationId: "accepted", ...overrides };
  const hookModule = load("src/features/jobs/hooks/useConvertRecurringJob.ts", {
    react: {
      useState: (initial) => { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], (next) => { states[index] = typeof next === "function" ? next(states[index]) : next; }]; },
      useRef: (initial) => { const index = refIndex++; return refs[index] ??= { current: initial }; },
    },
    "@tanstack/react-query": {
      useQueryClient: () => ({ cancelQueries: async () => {}, setQueriesData: (filter, update) => { updates.push(update({ _id: "job-id", title: "Existing job" })); }, invalidateQueries: async (filter) => invalidations.push(filter.queryKey) }),
      useMutation: (config) => { configs.push(config); return { isPending: false, mutate: (args) => sent.push(args) }; },
    },
    axios: { isAxiosError: () => false }, sonner: { toast: { success() {}, error: (message) => errors.push(message) } },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: userId ? { _id: userId } : null }) },
    "@/lib/helpers/formValidation": { reportFormError: (field, message) => errors.push({ field, message }) },
    "@/lib/helpers/promiseError": { promiseErrorFunction() {} },
    "../api/convertJobToRecurring": { convertJobToRecurring() {} },
    "../helpers/convertRecurringJob": helpers, "../helpers/recurringJobAction": recurrence,
    "../queries/jobKeys": load("src/features/jobs/queries/jobKeys.ts"),
  });
  const render = () => { stateIndex = 0; refIndex = 0; return hookModule.useConvertRecurringJob(job, () => closed++, mode); };
  return { render, sent, configs, errors, updates, invalidations, get closed() { return closed; } };
};
const event = { preventDefault() {} };
const future = { frequency: "Weekly", startDate: "2099-01-01", endDate: "2099-02-01", reminderDates: [] };
const fill = (form) => { for (const [key, value] of Object.entries(future)) form.change(key, value); };

test("conversion validates before submitting, prevents double clicks, and updates source flags", async () => {
  const h = harness();
  let form = h.render();
  form.submit(event);
  assert.equal(h.sent.length, 0);
  assert.equal(h.errors[0].field, "recurring-frequency");
  fill(form);
  form = h.render();
  form.submit(event); form.submit(event); form.cancel();
  assert.equal(h.sent.length, 1);
  assert.equal(h.closed, 0);
  assert.equal(h.sent[0].jobId, "job-id");
  await h.configs.at(-1).onSuccess({ data: { isRecurring: true, recurringJobId: "recurring-id" } });
  assert.equal(h.closed, 1);
  assert.deepEqual(h.updates[0], { _id: "job-id", title: "Existing job", isRecurring: true, recurringJobId: "recurring-id" });
  assert.deepEqual(h.invalidations, [["jobs"], ["dashboard-overview"]]);
});

test("conversion does not submit for visitors, artisans or jobs already converted", () => {
  for (const [userId, job] of [[null, {}], ["artisan", {}], ["owner", { isRecurring: true }], ["owner", { status: "cancelled" }], ["owner", { acceptedApplicationId: undefined }]]) {
    const h = harness(userId, job);
    fill(h.render());
    h.render().submit(event);
    assert.equal(h.sent.length, 0);
  }
});

test("expired recurring jobs renew through the shared conversion mutation and update their period", async () => {
  const h = harness("owner", { isRecurring: true, jobUrgency: "regularly", endDate: "2020-12-31" }, "renew");
  fill(h.render());
  h.render().submit(event);
  assert.equal(h.sent.length, 1);
  assert.equal(h.sent[0].jobId, "job-id");
  assert.deepEqual(h.sent[0].payload, { ...future, reminderDates: [] });
  await h.configs.at(-1).onSuccess({ data: { isRecurring: true } });
  assert.equal(h.updates[0].endDate, future.endDate);
  assert.equal(h.closed, 1);
  const ongoing = harness("owner", { isRecurring: true, jobUrgency: "regularly", endDate: "2099-12-31" }, "renew");
  fill(ongoing.render());
  ongoing.render().submit(event);
  assert.equal(ongoing.sent.length, 0);
});
