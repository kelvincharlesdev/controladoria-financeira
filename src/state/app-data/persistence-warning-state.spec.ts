import { describe, expect, it } from "vitest";

import { persistenceWarningTransition } from "./persistence-warning-state";

describe("persistenceWarningTransition", () => {
  it("shows the warning on the first failure", () => {
    expect(persistenceWarningTransition(false, false)).toEqual({ warned: true, show: true });
  });

  it("does not repeat the warning while the failure continues", () => {
    expect(persistenceWarningTransition(false, true)).toEqual({ warned: true, show: false });
  });

  it("resets the warned flag after a successful write", () => {
    expect(persistenceWarningTransition(true, true)).toEqual({ warned: false, show: false });
  });

  it("allows the warning to recur after a success", () => {
    expect(persistenceWarningTransition(true, false)).toEqual({ warned: false, show: false });
  });
});
