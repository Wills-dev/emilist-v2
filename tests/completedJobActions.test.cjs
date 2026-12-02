/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const jsx = require("react/jsx-runtime");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./helpers/loadSource.cjs");
const status = load("src/features/jobs/helpers/manageJobs.ts", { "./jobList": { formatDuration() {} } });
const recurring = load("src/features/jobs/helpers/recurringJobAction.ts", { "./manageJobs": status });
const { completedJobActions } = load("src/features/jobs/helpers/completedJobActions.ts", { "./manageJobs": status, "./recurringJobAction": recurring });
const job = { _id: "job-id", status: "completed", userId: { _id: "owner" }, jobUrgency: "right_now", acceptedApplicationId: "accepted", applications: [{ _id: "accepted", status: "completed", user: "artisan" }] };

test("completed actions offer reviews only to the assigned artisan and recurring actions only to the owner", () => {
  assert.deepEqual(completedJobActions(job, "artisan"), ["review"]);
  assert.deepEqual(completedJobActions(job, "owner"), ["convert"]);
  assert.deepEqual(completedJobActions(job, "unrelated"), []);
  assert.deepEqual(completedJobActions(job), []);
  assert.deepEqual(completedJobActions({ ...job, hasReviewedJobOwner: true }, "artisan"), []);
  assert.deepEqual(completedJobActions({ ...job, status: "active" }, "artisan"), []);
  assert.deepEqual(completedJobActions({ ...job, isRecurring: true, recurringJobId: "recurring-id" }, "owner"), []);
  assert.deepEqual(completedJobActions({ ...job, jobUrgency: "regularly", endDate: "2099-12-31" }, "owner"), []);
  assert.deepEqual(completedJobActions({ ...job, jobUrgency: "regularly", endDate: "2020-12-31" }, "owner"), ["renew"]);
  assert.deepEqual(completedJobActions({ ...job, acceptedApplicationId: undefined, applications: undefined }, "owner"), ["convert"]);
});

test("completed jobs have no listing, delisting or deletion actions", () => {
  const listing = load("src/features/jobs/helpers/jobListingActions.ts");
  for (const isListed of [true, false]) assert.deepEqual(listing.jobListingActions({ id: "job-id", title: "Job", ownerId: "owner", status: "completed", isListed }, "owner"), []);
  assert.equal(status.mapCompletedJobRow(job).job, job);
  assert.equal(status.mapCompletedJobRow(job).listing.status, "completed");
});

test("completed menu opens the selected modal without fetching job details for every row", () => {
  const selections = [];
  const menus = [];
  const Menu = load("src/features/jobs/components/ManageJobsPanel/CompletedJobActions.tsx", {
    react: { useState: () => [null, (value) => selections.push(value)] }, "react/jsx-runtime": jsx,
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: { _id: "artisan" } }) },
    "@/lib/helpers/routes": load("src/lib/helpers/routes.ts"),
    "../../helpers/completedJobActions": { completedJobActions },
    "../../helpers/jobManagement": { jobActionLabels: { convert: "Convert to recurring job", renew: "Renew recurring job" } },
    "../JobActionsMenu/JobActionsMenu": { default: (props) => { menus.push(props); return null; } },
    "./CompletedJobActionModal": { default: () => { throw new Error("Job details must not load before selecting an action."); } },
  }).default;
  renderToStaticMarkup(React.createElement(Menu, { row: { job, id: "job-id", jobTitle: "Completed job" } }));
  assert.equal(menus[0].listingJob, undefined);
  assert.equal(menus[0].actions[0].label, "Leave a Review");
  menus[0].actions[0].onSelect();
  assert.deepEqual(selections, ["review"]);
});

test("completed modal checks fresh assignment and reuses the existing review, conversion and renewal forms", () => {
  let viewer = "artisan";
  let query;
  const details = { ...job, id: "job-id", ownerId: "owner", hasReviewedJobOwner: false };
  const review = () => null, convert = () => null;
  const options = [];
  const Page = load("src/features/jobs/components/ManageJobsPanel/CompletedJobActionModal.tsx", {
    "react/jsx-runtime": jsx,
    "@/components/atoms/Button/Button": { default: () => null },
    "@/components/atoms/ModalWrapper/ModalWrapper": { default: () => null },
    "@/store/authStore": { useStore: (selector) => selector({ currentUser: { _id: viewer } }) },
    "../../hooks/useGetJobById": { useGetJobById: (id, config) => { options.push([id, config]); return query; } },
    "../../helpers/jobOwnerReviewAction": load("src/features/jobs/helpers/jobOwnerReviewAction.ts"),
    "../../helpers/manageJobs": status, "../../helpers/recurringJobAction": recurring,
    "../ReviewJobOwnerModal/ReviewJobOwnerModal": { default: review },
    "../ConvertRecurringJobModal/ConvertRecurringJobModal": { default: convert },
  }).default;
  query = { data: details, isFetchedAfterMount: true, isFetching: false };
  assert.equal(Page({ jobId: "job-id", action: "review", onClose() {} }).type, review);
  assert.deepEqual(options[0], ["job-id", { refreshOnMount: true }]);
  viewer = "unrelated";
  assert.notEqual(Page({ jobId: "job-id", action: "review", onClose() {} }).type, review);
  viewer = "owner";
  const converted = Page({ jobId: "job-id", action: "convert", onClose() {} });
  assert.equal(converted.type, convert);
  assert.equal(converted.props.mode, "convert");
  query.data = { ...details, jobUrgency: "regularly", endDate: "2020-12-31" };
  const renewed = Page({ jobId: "job-id", action: "renew", onClose() {} });
  assert.equal(renewed.type, convert);
  assert.equal(renewed.props.mode, "renew");
  query.isFetching = true;
  assert.notEqual(Page({ jobId: "job-id", action: "renew", onClose() {} }).type, convert);
});
