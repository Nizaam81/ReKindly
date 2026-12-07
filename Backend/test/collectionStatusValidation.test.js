import assert from "node:assert/strict";
import { test } from "node:test";
import { validateCollectionUpdate } from "../validations/apiValidators.js";

test("declining a collection request requires a bounded non-empty reason", () => {
  assert.deepEqual(
    validateCollectionUpdate({
      status: "declined",
      statusNote: "We cannot accept this donation right now.",
    }),
    [],
  );
  assert.ok(
    validateCollectionUpdate({ status: "declined", statusNote: "  " }).length > 0,
  );
  assert.ok(
    validateCollectionUpdate({
      status: "declined",
      statusNote: "x".repeat(1001),
    }).length > 0,
  );
});
