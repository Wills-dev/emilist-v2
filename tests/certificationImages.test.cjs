/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test runner. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./helpers/loadSource.cjs");
const { appendCertificationFields } = load("src/features/settings/helpers/appendCertificationFields.ts");

test("certificate replacement files match the index of their certification IDs, including after reordering", async () => {
  const first = { id: "first", certificate: "https://example.com/old.png", issuingOrganisation: "Institute One", issuingDate: "2024-01-01", expiringDate: "2028-01-01", verificationNumber: "CERT1", isCertificateExpire: false };
  const second = { ...first, id: "second", imageFile: new File(["new image"], "replacement.png", { type: "image/png" }) };
  for (const certs of [[first, second], [second, first]]) {
    const body = new FormData();
    appendCertificationFields(body, certs);
    const rows = JSON.parse(body.get("certification"));
    const index = certs.findIndex((item) => item.id === "second");
    assert.equal(rows[index].id, "second");
    assert.equal(await body.get(`certificate_${index}`).text(), "new image");
    assert.equal(body.get(`certificate_${1 - index}`), null);
    assert.equal(rows[index].certificate, undefined);
    assert.equal(rows[index].imageFile, undefined);
  }
});

test("image-only deletion and full certification deletion use distinct documented operations", async () => {
  const calls = [];
  const { deleteBusinessItem } = load("src/features/businesses/api/deleteBusinessItem.ts", { "@/lib/axiosInstance": { axiosInstance: { delete: async (path) => { calls.push(path); return { data: { message: "success" } }; } } } });
  await deleteBusinessItem({ businessId: "business/id", itemId: "cert/id", itemType: "certificateImage" });
  await deleteBusinessItem({ businessId: "business/id", itemId: "cert/id", itemType: "certification" });
  assert.deepEqual(calls, ["/business/delete-business-item/business%2Fid/cert%2Fid/certificateImage", "/business/delete-business-item/business%2Fid/cert%2Fid/certificate"]);
});

test("confirmed image deletion keeps the certification record and clears a staged replacement", async () => {
  const slots = [];
  let cursor = 0;
  let mutation;
  let request;
  let draft = { certifications: [{ id: "cert-id", issuingOrganisation: "Institute", certificate: "old.png", imageFile: new File(["new"], "new.png") }] };
  const { useCertificationDeletion } = load("src/features/settings/hooks/useCertificationDeletion.ts", {
    react: {
      useState: (initial) => { const index = cursor++; if (!(index in slots)) slots[index] = initial; return [slots[index], (next) => { slots[index] = next; }]; },
      useRef: (initial) => { const index = cursor++; if (!(index in slots)) slots[index] = { current: initial }; return slots[index]; },
    },
    "@tanstack/react-query": { useQueryClient: () => ({ invalidateQueries: async () => {} }), useMutation: (config) => { mutation = config; return { isPending: false, mutate: (payload) => { request = payload; } }; } },
    sonner: { toast: { success() {} } },
    "@/features/businesses/api/deleteBusinessItem": { deleteBusinessItem() {} },
    "@/lib/helpers/promiseError": { promiseErrorFunction() {} },
  });
  const render = () => { cursor = 0; return useCertificationDeletion("business-id", (update) => { draft = update(draft); }); };
  render().request(draft.certifications[0], true);
  assert.equal(request, undefined);
  render().confirm();
  render().confirm();
  assert.deepEqual(request, { businessId: "business-id", itemId: "cert-id", itemType: "certificateImage" });
  await mutation.onSuccess({}, request);
  mutation.onSettled();
  assert.equal(draft.certifications.length, 1);
  assert.equal(draft.certifications[0].id, "cert-id");
  assert.equal(draft.certifications[0].certificate, undefined);
  assert.equal(draft.certifications[0].imageFile, undefined);
  assert.equal(render().target, null);
});
