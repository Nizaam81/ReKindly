import assert from "node:assert/strict";
import { test } from "node:test";
import { validateBeneficiaryDocument } from "../middleware/beneficiaryDocumentUpload.js";

const runValidation = (middleware, request) =>
  new Promise((resolve) => {
    middleware(request, {}, (error) => resolve(error));
  });

test("partner onboarding requires a registration document", async () => {
  const error = await runValidation(validateBeneficiaryDocument(true), {});
  assert.equal(error.statusCode, 400);
});

test("partner documents must match their declared supported file type", async () => {
  const error = await runValidation(validateBeneficiaryDocument(true), {
    file: {
      mimetype: "application/pdf",
      buffer: Buffer.from("not a PDF"),
    },
  });
  assert.equal(error.statusCode, 400);
});

test("partner documents accept a valid PDF signature", async () => {
  const error = await runValidation(validateBeneficiaryDocument(true), {
    file: {
      mimetype: "application/pdf",
      buffer: Buffer.from("%PDF-1.7\n"),
    },
  });
  assert.equal(error, undefined);
});
