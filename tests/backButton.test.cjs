/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const jsx = require("react/jsx-runtime");
const load = require("./helpers/loadSource.cjs");

const setup = (props = {}) => {
  const events = [];
  const BackButton = load("src/components/atoms/BackButton/BackButton.tsx", {
    "react/jsx-runtime": jsx,
    "next/navigation": { useRouter: () => ({ back: () => events.push("back"), push: () => events.push("push"), replace: (href) => events.push(["replace", href]) }) },
  }).default;
  return { events, click: () => BackButton(props).props.onClick() };
};

test("Back uses browser history even when a profile fallback URL was supplied", () => {
  const previousWindow = global.window;
  global.window = { history: { length: 3 } };
  try {
    const button = setup({ href: "/dashboard/profiles/employer/owner-id", isDashboard: true });
    button.click();
    assert.deepEqual(button.events, ["back"]);
  } finally { global.window = previousWindow; }
});

test("a direct visit replaces with the fallback without adding a back-navigation loop", () => {
  const previousWindow = global.window;
  global.window = { history: { length: 1 } };
  try {
    for (const [props, expected] of [
      [{ href: "/dashboard/marketplace/jobs/job-id", isDashboard: true }, "/dashboard/marketplace/jobs/job-id"],
      [{ isDashboard: true }, "/dashboard/overview"],
      [{}, "/"],
    ]) {
      const button = setup(props);
      button.click();
      assert.deepEqual(button.events, [["replace", expected]]);
    }
  } finally { global.window = previousWindow; }
});

test("a filter or modal close callback keeps priority over navigation", () => {
  let closed = 0;
  const button = setup({ href: "/dashboard", onClose: () => closed++ });
  button.click();
  assert.equal(closed, 1);
  assert.deepEqual(button.events, []);
});
