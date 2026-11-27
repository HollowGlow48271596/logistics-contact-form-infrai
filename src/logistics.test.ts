import assert from "node:assert/strict";
import { shouldEscalate } from "./logistics.ts";

assert.equal(shouldEscalate([
  { occurredAt: "2026-10-24", status: "in_transit", location: "Ningbo" }
]), false);
assert.equal(shouldEscalate([
  { occurredAt: "2026-10-24", status: "exception", location: "Shenzhen" }
]), true);
console.log("shipment exception routing decision: ok");
