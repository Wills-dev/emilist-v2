/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./helpers/loadSource.cjs");
const levels = load("src/features/experts/constants/businessLevels.ts");
const validation = load("src/features/experts/helpers/validateBusinessProfile.ts", {
  "../constants/businessLevels": levels,
  "@/lib/helpers/formValidation": { reportFormError: () => false, hasRichText: (value) => Boolean(value.trim()) },
});
const company = { businessName: "Business", yearFounded: "2020", numberOfEmployee: "2", businessCountry: "Nigeria", businessState: "Lagos", businessAddress: "Address", services: ["Plumber"], coverageArea: ["Lagos"], currency: "NGN", startingPrice: "5000", rateUnit: "Day", noticePeriod: "1", businessDescription: "About us" };

test("business level is mandatory and accepts only the four documented values", () => {
  for (const value of [undefined, "", "five", "1", "ONE", null]) {
    assert.equal(levels.isBusinessLevel(value), false);
    assert.equal(validation.getBusinessProfileError({ ...company, level: value }, [{}]).field, "level");
  }
  for (const level of ["one", "two", "three", "four"]) {
    assert.equal(validation.getBusinessProfileError({ ...company, level }, [{}]), undefined);
  }
  assert.deepEqual(levels.businessLevelOptions, [{ label: "Level 1", value: "one" }, { label: "Level 2", value: "two" }, { label: "Level 3", value: "three" }, { label: "Level 4", value: "four" }]);
});

test("business level is included in the multipart business JSON", () => {
  const { buildExpertFormData } = load("src/features/experts/helpers/buildExpertFormData.ts");
  const form = buildExpertFormData({ profile: {}, business: { ...company, level: "three" }, businessImages: [] });
  assert.equal(JSON.parse(form.get("business")).level, "three");
});

test("new and reset business drafts require an explicit level selection", () => {
  const { createBusinessSlice } = load("src/store/expert/business.slice.ts");
  let state;
  state = createBusinessSlice((update) => { state = { ...state, ...(typeof update === "function" ? update(state) : update) }; });
  assert.equal(state.business.level, "");
  state.updateBusiness("level", "two");
  assert.equal(state.business.level, "two");
  state.resetBusiness();
  assert.equal(state.business.level, "");
});
