import { describe, expect, it } from "vitest";
import { reading, weatherLine } from "@/lib/weather";

describe("London's weather in the terminal", () => {
  it("takes only a reading from the site's own handler: off the live site the address answers with something else", () => {
    expect(reading({ t: 8, code: 61, day: true })).toEqual({ t: 8, code: 61, day: true });
    for (const other of [null, "", "<?php", [], { t: "8", code: 61, day: true }, { t: 8, code: 61 }, { t: 99, code: 61, day: true }, { t: 8, code: 3.5, day: true }, { t: 8, code: 61, day: 1 }])
      expect(reading(other), JSON.stringify(other)).toBeNull();
  });

  it("says what it's like there in a sentence, in the site's voice", () => {
    expect(weatherLine({ t: 8, code: 61, day: true })).toBe("It’s 8°C and raining in London: good weather for staying in and building things.");
    expect(weatherLine({ t: 9, code: 3, day: true })).toBe("It’s 9°C and grey in London, as usual.");
    expect(weatherLine({ t: 14, code: 0, day: true })).toBe("It’s 14°C and sunny in London, rare enough to mention.");
    expect(weatherLine({ t: 5, code: 0, day: false })).toBe("It’s 5°C and clear in London tonight.");
    expect(weatherLine({ t: -2, code: 71, day: false })).toBe("It’s −2°C and snowing in London, which stops the whole city.");
    expect(weatherLine({ t: 8, code: 42, day: true })).toBe("It’s 8°C in London.");
  });

  it("has words for every sky Open-Meteo reports", () => {
    for (const code of [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99])
      expect(weatherLine({ t: 8, code, day: true }), String(code)).not.toBe("It’s 8°C in London.");
  });
});
