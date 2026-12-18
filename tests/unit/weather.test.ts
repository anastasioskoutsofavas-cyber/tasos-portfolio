import { describe, expect, it } from "vitest";
import { degrees, reading, skyIcon, weatherAnswer, weatherLine } from "@/lib/weather";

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

  // From the question log: "will it rain tomorrow". It knows the sky now, never later, and says so first.
  it("says it sees only the sky now when asked about later, and answers the rest with the sky alone", () => {
    const w = { t: 8, code: 61, day: true };
    for (const q of ["will it rain tomorrow", "what's the forecast?", "will it be sunny later", "is it going to rain this weekend?"])
      expect(weatherAnswer(w, q), q).toBe(`I can only see London’s sky as it is now. ${weatherLine(w)}`);
    for (const q of ["what's the weather like?", "is it raining", "weather"]) expect(weatherAnswer(w, q), q).toBe(weatherLine(w));
  });

  // The window's title shows the weather after London's time: an icon for the sky and the temperature.
  it("draws each sky as one of the title's icons: sun or moon, part cloud, cloud, fog, rain, snow and storm", () => {
    const at = (code: number, day = true) => skyIcon({ t: 8, code, day });
    expect([at(0), at(0, false)]).toEqual(["sun", "moon"]);
    // A clear or partly cloudy night is clear, as the terminal says ("clear in London tonight").
    expect([at(1), at(2), at(1, false), at(2, false)]).toEqual(["part-cloud", "part-cloud", "moon", "moon"]);
    expect([at(3), at(3, false)]).toEqual(["cloud", "cloud"]);
    for (const code of [45, 48]) expect(at(code), String(code)).toBe("fog");
    for (const code of [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]) expect(at(code), String(code)).toBe("rain");
    for (const code of [71, 73, 75, 77, 85, 86]) expect(at(code), String(code)).toBe("snow");
    for (const code of [95, 96, 99]) expect(at(code), String(code)).toBe("storm");
    // A code Open-Meteo doesn't report gets no icon, rather than a wrong one.
    expect(at(4)).toBeNull();
  });

  it("writes the temperature in whole degrees C, below zero with a true minus sign", () => {
    expect([degrees(8), degrees(0), degrees(-3), degrees(21)]).toEqual(["8°C", "0°C", "−3°C", "21°C"]);
  });

  it("has words for every sky Open-Meteo reports", () => {
    for (const code of [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99])
      expect(weatherLine({ t: 8, code, day: true }), String(code)).not.toBe("It’s 8°C in London.");
  });
});
