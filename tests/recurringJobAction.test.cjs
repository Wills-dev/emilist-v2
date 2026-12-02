/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./helpers/loadSource.cjs");
const statusHelpers = load("src/features/jobs/helpers/manageJobs.ts", { "./jobList": { formatDuration() {} } });
const { recurringJobAction } = load("src/features/jobs/helpers/recurringJobAction.ts", { "./manageJobs": statusHelpers });
const recurring = { jobUrgency: "regularly", endDate: "2027-12-31T00:00:00.000Z" };

test("ongoing recurring jobs never show conversion or renewal", () => {
  assert.equal(recurringJobAction(recurring, new Date("2026-11-27T06:00:00Z")), null);
  assert.equal(recurringJobAction(recurring, new Date("2027-12-31T22:59:59Z")), null);
});

test("recurring jobs show renewal after the end date in Lagos time", () => {
  assert.equal(recurringJobAction(recurring, new Date("2027-12-31T23:00:00Z")), "renew");
  assert.equal(recurringJobAction(recurring, new Date("2028-01-02T06:00:00Z")), "renew");
});

test("unknown end dates cannot imply expiry, and eligible nonrecurring jobs retain conversion", () => {
  for (const endDate of [undefined, "", "invalid"]) assert.equal(recurringJobAction({ jobUrgency: "regularly", endDate }), null);
  assert.equal(recurringJobAction({ jobUrgency: "right_now", status: "active", acceptedApplicationId: "accepted" }), "convert");
  assert.equal(recurringJobAction({ jobUrgency: "in_future", status: "completed", acceptedApplicationId: "accepted" }), "convert");
});

test("conversion is hidden for jobs without an accepted artisan, excluded statuses, and converted sources", () => {
  const job = { jobUrgency: "right_now", status: "active", acceptedApplicationId: "accepted" };
  assert.equal(recurringJobAction({ ...job, acceptedApplicationId: undefined }), null);
  for (const status of ["draft", "in_review", "in review", "cancelled", "canceled"]) assert.equal(recurringJobAction({ ...job, status }), null);
  assert.equal(recurringJobAction({ ...job, isRecurring: true }), null);
  assert.equal(recurringJobAction({ ...job, recurringJobId: "recurring-id" }), null);
  assert.equal(recurringJobAction({ ...job, acceptedApplicationId: undefined, applications: [{ _id: "accepted", status: "accepted" }] }), "convert");
});
