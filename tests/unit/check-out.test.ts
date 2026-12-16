import { describe, expect, it } from "vitest";
import { findLeaks } from "../../scripts/check-out-lib.mjs";

describe("findLeaks", () => {
  it("finds UK mobile numbers however they are written", () => {
    for (const n of ["+44 7700 900123", "+447700900123", "07700 900123", "07700900123", "+44 7700 900 123"]) {
      expect(findLeaks(`<p>${n}</p>`), n).toContain("phone number");
    }
  });

  it("finds tel: and mailto: links and email addresses", () => {
    expect(findLeaks('<a href="tel:123">')).toContain("tel: link");
    expect(findLeaks('<a href="mailto:a@b.co">')).toContain("mailto: link");
    expect(findLeaks("write to someone@example.com")).toContain("email address");
  });

  it("passes ordinary page content, CSS and long numbers in scripts", () => {
    expect(findLeaks('@media (min-width:768px){} <p>About 42,000 visitors a year.</p> {"id":17700900123456}')).toEqual([]);
  });
});
