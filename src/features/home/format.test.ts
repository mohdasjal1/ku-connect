import { describe, expect, test } from "vitest";
import { ago, batchmatesSentence, countdownSentence, daysUntil, greeting, postMeta, requestsLine } from "./format";

// Karachi is UTC+5 all year (no DST).
const at = (karachi: string) => new Date(`${karachi}+05:00`);

describe("greeting (Karachi time)", () => {
  test("morning before noon, afternoon before 5 PM, evening after", () => {
    expect(greeting(at("2026-12-19T06:00:00"))).toBe("Good morning");
    expect(greeting(at("2026-12-19T11:59:00"))).toBe("Good morning");
    expect(greeting(at("2026-12-19T12:00:00"))).toBe("Good afternoon");
    expect(greeting(at("2026-12-19T17:00:00"))).toBe("Good evening");
    expect(greeting(at("2026-12-19T02:00:00"))).toBe("Good evening");
  });
});

describe("countdown (Q-05)", () => {
  test("days between Karachi today and the start date", () => {
    expect(daysUntil("2027-01-09", at("2026-12-19T23:30:00"))).toBe(21);
    expect(daysUntil("2026-12-20", at("2026-12-19T00:10:00"))).toBe(1);
  });
  test("unset or malformed date gives null", () => {
    expect(daysUntil(undefined, at("2026-12-19T10:00:00"))).toBeNull();
    expect(daysUntil("", at("2026-12-19T10:00:00"))).toBeNull();
    expect(daysUntil("next month", at("2026-12-19T10:00:00"))).toBeNull();
  });
  test("sentence: hidden when unset or past", () => {
    expect(countdownSentence(21)).toBe("Classes start in 21 days.");
    expect(countdownSentence(1)).toBe("Classes start tomorrow.");
    expect(countdownSentence(0)).toBe("Classes start today.");
    expect(countdownSentence(-3)).toBeNull();
    expect(countdownSentence(null)).toBeNull();
  });
});

describe("batchmates sentence", () => {
  test("counts everyone but the viewer", () => {
    expect(batchmatesSentence(43)).toBe("42 batchmates are already here.");
    expect(batchmatesSentence(2)).toBe("1 batchmate is already here.");
    expect(batchmatesSentence(1)).toBeNull();
    expect(batchmatesSentence(undefined)).toBeNull();
  });
});

describe("requests line", () => {
  const sana = { name: "Sana Qureshi", department: "Mass Comm" };
  const usman = { name: "Usman Raza", department: "BBA" };
  const ali = { name: "Ali Shah", department: null };
  test("one, two, and more people", () => {
    expect(requestsLine({ count: 1, people: [sana] })).toBe("Sana Qureshi (Mass Comm) wants to chat.");
    expect(requestsLine({ count: 2, people: [sana, usman] })).toBe("Sana Qureshi (Mass Comm) and Usman Raza (BBA) want to chat.");
    expect(requestsLine({ count: 3, people: [sana, usman] })).toBe("Sana Qureshi (Mass Comm), Usman Raza (BBA) and 1 other want to chat.");
    expect(requestsLine({ count: 5, people: [sana, ali] })).toBe("Sana Qureshi (Mass Comm), Ali Shah and 3 others want to chat.");
  });
  test("count without names still reads", () => {
    expect(requestsLine({ count: 2, people: [] })).toBe("2 people want to chat.");
  });
});

describe("ago and post meta", () => {
  const now = at("2026-12-19T20:00:00");
  test("minutes, hours, yesterday, days", () => {
    expect(ago(at("2026-12-19T19:59:40").toISOString(), now)).toBe("just now");
    expect(ago(at("2026-12-19T19:35:00").toISOString(), now)).toBe("25m");
    expect(ago(at("2026-12-19T18:00:00").toISOString(), now)).toBe("2h");
    expect(ago(at("2026-12-18T15:00:00").toISOString(), now)).toBe("yesterday");
    expect(ago(at("2026-12-15T15:00:00").toISOString(), now)).toBe("4 days");
  });
  test("author · Answered · replies · time", () => {
    const base = { id: "p", title: "t", authorName: "Ayesha Siddiqui", createdAt: at("2026-12-19T18:00:00").toISOString() };
    expect(postMeta({ ...base, replyCount: 14, answered: false }, now)).toBe("Ayesha Siddiqui · 14 replies · 2h");
    expect(postMeta({ ...base, replyCount: 1, answered: true }, now)).toBe("Ayesha Siddiqui · Answered · 1 reply · 2h");
    expect(postMeta({ ...base, replyCount: 0, answered: false }, now)).toBe("Ayesha Siddiqui · No replies yet · 2h");
  });
});

describe("date line and mates line", () => {
  test("Karachi weekday, day, month", async () => {
    const { dateLine } = await import("./format");
    expect(dateLine(new Date("2026-12-19T20:00:00+05:00"))).toBe("Saturday, 19 December");
    expect(dateLine(new Date("2026-12-19T20:00:00Z"))).toBe("Sunday, 20 December");
  });
  test("first names and the rest", async () => {
    const { matesLine } = await import("./format");
    expect(matesLine(["Ayesha Siddiqui", "Usman Raza", "Ali"], 42)).toBe("Ayesha, Usman and 40 others");
    expect(matesLine(["Ayesha Siddiqui", "Usman Raza"], 3)).toBe("Ayesha, Usman and 1 other");
    expect(matesLine(["Ayesha Siddiqui"], 1)).toBe("Ayesha");
    expect(matesLine([], 5)).toBe("5 batchmates");
  });
});
