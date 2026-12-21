import { addBusinessDays, isBusinessDay, nextBusinessDay } from "src/index";

const date = (value: string) => new Date(`${value}T00:00:00Z`);

describe("business days", () => {
  it("uses Friday by default and ignores non-public observances", () => {
    expect(isBusinessDay(date("2025-12-25"))).toBe(true); // Christmas
    expect(isBusinessDay(date("2025-12-26"))).toBe(false); // Friday
    expect(isBusinessDay(date("2025-12-27"))).toBe(true);
    expect(nextBusinessDay(date("2025-12-25"))).toEqual(date("2025-12-27"));
  });

  it("skips public holidays in both Jalali and Hijri calendars", () => {
    for (const day of [21, 22, 23, 24]) {
      expect(isBusinessDay(date(`2026-03-${day}`))).toBe(false); // Nowruz
    }
    expect(isBusinessDay(date("2026-05-26"))).toBe(false); // Eid al-Adha (tabular Hijri)
    expect(nextBusinessDay(date("2026-05-25"))).toEqual(date("2026-05-27"));
    expect(nextBusinessDay(date("2026-03-20"))).toEqual(date("2026-03-25"));
  });

  it("supports custom weekends, including no weekend", () => {
    expect(nextBusinessDay(date("2025-12-25"), { weekendDays: [5, 6] })).toEqual(
      date("2025-12-28"),
    );
    expect(isBusinessDay(date("2025-12-26"), { weekendDays: [] })).toBe(true);
  });

  it("gives explicit working and closure overrides priority", () => {
    const options = {
      dateOverrides: { "2026-03-20": true, "2026-03-21": true, "2026-03-25": false },
    };
    expect(isBusinessDay(date("2026-03-20"), options)).toBe(true); // Friday and public holiday
    expect(isBusinessDay(date("2026-03-21"), options)).toBe(true); // Nowruz
    expect(nextBusinessDay(date("2026-03-21"), options)).toEqual(date("2026-03-26"));
  });

  it("excludes the start, handles negative and zero offsets, and crosses years", () => {
    expect(addBusinessDays(date("2026-12-31"), 2)).toEqual(date("2027-01-03"));
    expect(addBusinessDays(date("2027-01-03"), -2)).toEqual(date("2026-12-31"));
    expect(addBusinessDays(date("2027-01-01"), 0)).toEqual(date("2027-01-01"));
    expect(addBusinessDays(date("2026-03-25"), -1)).toEqual(date("2026-03-18"));
  });

  it("uses UTC civil dates and does not mutate the input", () => {
    const input = new Date("2025-12-25T23:59:59Z");
    expect(nextBusinessDay(input)).toEqual(date("2025-12-27"));
    expect(input.toISOString()).toBe("2025-12-25T23:59:59.000Z");
    expect(addBusinessDays(input, 0)).toEqual(date("2025-12-25"));
  });

  it("rejects invalid dates, offsets, weekend configurations and overrides", () => {
    expect(() => isBusinessDay(new Date(NaN))).toThrow(RangeError);
    expect(() => addBusinessDays(date("2026-01-01"), 1.5)).toThrow(RangeError);
    expect(() => addBusinessDays(date("2026-01-01"), Infinity)).toThrow(RangeError);
    expect(() => nextBusinessDay(date("2026-01-01"), { weekendDays: [7] })).toThrow(RangeError);
    expect(() =>
      nextBusinessDay(date("2026-01-01"), { weekendDays: [0, 1, 2, 3, 4, 5, 6] }),
    ).toThrow(RangeError);
    expect(() =>
      isBusinessDay(date("2026-01-01"), { dateOverrides: { "2026-02-30": true } }),
    ).toThrow(RangeError);
    expect(() => nextBusinessDay(date("9999-12-31"))).toThrow(RangeError);
  });
});
