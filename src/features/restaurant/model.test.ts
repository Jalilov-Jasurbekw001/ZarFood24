import { test } from "node:test";
import assert from "node:assert/strict";
import { applyOrderAction, demoOrders, subtotal, total } from "./model";
test("only valid times accept a new order", () => {
  const o = demoOrders()[0];
  assert.equal(applyOrderAction(o, { type: "accept", minutes: 0 }), o);
  assert.equal(applyOrderAction(o, { type: "accept", minutes: 181 }), o);
  assert.equal(
    applyOrderAction(o, { type: "accept", minutes: 20 }).status,
    "preparing",
  );
});
test("all items must be prepared before dispatch", () => {
  let o = applyOrderAction(demoOrders()[0], { type: "accept", minutes: 15 });
  assert.equal(applyOrderAction(o, { type: "ready" }), o);
  assert.equal(applyOrderAction(o, { type: "dispatch" }), o);
  for (const i of o.items)
    o = applyOrderAction(o, { type: "toggle_item", id: i.id });
  o = applyOrderAction(o, { type: "ready" });
  assert.equal(o.status, "ready");
  assert.equal(applyOrderAction(o, { type: "dispatch" }).status, "dispatched");
});
test("completion requires both independent confirmations in either order", () => {
  const base = demoOrders().find((o) => o.status === "dispatched")!;
  const r = applyOrderAction(base, { type: "confirm_restaurant" });
  assert.equal(r.status, "awaiting_customer");
  assert.equal(applyOrderAction(r, { type: "confirm_restaurant" }), r);
  assert.equal(
    applyOrderAction(r, { type: "confirm_customer" }).status,
    "completed",
  );
  const c = applyOrderAction(base, { type: "confirm_customer" });
  assert.equal(c.status, "dispatched");
  assert.equal(
    applyOrderAction(c, { type: "confirm_restaurant" }).status,
    "completed",
  );
});
test("reject requires a reason and cannot reject active orders", () => {
  const o = demoOrders()[0];
  assert.equal(applyOrderAction(o, { type: "reject", reason: " " }), o);
  assert.equal(
    applyOrderAction(o, { type: "reject", reason: "Band" }).status,
    "rejected",
  );
  const active = applyOrderAction(o, { type: "accept", minutes: 20 });
  assert.equal(
    applyOrderAction(active, { type: "reject", reason: "Band" }),
    active,
  );
});
test("fixed delivery fee separate from subtotal", () => {
  const o = demoOrders()[0];
  assert.equal(subtotal(o), 130000);
  assert.equal(total(o), 148000);
});
