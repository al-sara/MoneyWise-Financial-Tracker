import { describe, expect, test } from "vitest";
import { Goal, GoalList, Progress } from "../src/goal";

//external source: vitest.dev
// toBe: primitives or objects/arrays when checking they are the exact same reference
// toEqual: objects/arrays, compared by contents

describe("makeGoal", () => {
	const date = new Date("2026-12-01");
 
	test("builds a goal with $0 saved", () => {
		const result = new Goal("laptop", 1000, date);
		expect(result.getName).toBe("laptop");
		expect(result.getSaved).toBe(0);
		expect(result.getTarget).toBe(1000);
		expect(result.getDeadline).toEqual(date);
	});
 
	test("trims the name", () => {
		const result = new Goal("  laptop  ", 1000, date);
		expect(result.getName).toBe("laptop");
	});
 
	test("accepts a small positive target", () => {
		expect(() => new Goal("Gum", 0.01, date)).not.toThrow();
	});
 
	test("accepts a deadline in the past", () => {
		expect(() => new Goal("Old", 100, new Date("2000-01-01"))).not.toThrow();
	});
 
	test("rejects an empty name", () => {
		expect(() => new Goal("", 1000, date)).toThrow("name is invalid");
	});
 
	test("rejects a whitespace-only name", () => {
		expect(() => new Goal("   ", 1000, date)).toThrow("name is invalid");
	});
 
	test("rejects a target that is not a finite number > 0", () => {
		for (const bad of [0, -5, NaN, Infinity, -Infinity]) {
			expect(() => new Goal("laptop", bad, date)).toThrow("target is invalid");
		}
	});
 
	test("rejects an invalid date", () => {
		expect(() => new Goal("laptop", 1000, new Date("not a date"))).toThrow("date is invalid");
	});
});


describe("makeGoalList", () => {
	test("creates an empty list", () => {
		const goals = new GoalList();
		expect(goals.getGoals().length).toBe(0);
	});
 
	test("allGoals on a new list is empty", () => {
		expect(new GoalList().getGoals()).toEqual([]);
	});
});


describe("add", () => {
	const date = new Date("2026-12-01");
 
	test("adds a goal with $0 saved to an empty list", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
 
		const all = goals.getGoals();
		expect(all.length).toBe(1);
		expect(all[0].getName).toBe("laptop");
		expect(all[0].getSaved).toBe(0);
		expect(all[0].getTarget).toBe(1000);
		expect(all[0].getDeadline).toEqual(date);
	});
 
	test("returns the same list it was given (mutated in place)", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
 
		expect(goals.getGoals().length).toBe(1);
		expect(goals.getGoals()[0].getName).toBe("laptop");
	});
 
	test("adds goals to the end, in order", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		goals.addGoal("Bike", 500, date);
		goals.addGoal("Trip", 2000, date);
 
		expect(goals.getGoals().map((g) => g.getName)).toEqual(["laptop", "Bike", "Trip"]);
	});
 
	test("trims the name before storing it", () => {
		const goals = new GoalList();
		goals.addGoal("  laptop  ", 1000, date);
 
		expect(goals.getGoals()[0].getName).toBe("laptop");
	});
 
	test("rejext a duplicate name", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
 
		expect(() => goals.addGoal("laptop", 500, date)).toThrow("goal name already exists");
	});
 
	test("reject a duplicate name that plus whitespace", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
 
		expect(() => goals.addGoal("  laptop  ", 500, date)).toThrow("goal name already exists");
	});
 
	test("allows names that differ in case", () => {
		const goals = new GoalList();
		goals.addGoal("Laptop", 1000, date);
 
		expect(() => goals.addGoal("laptop", 500, date)).not.toThrow();
		expect(goals.getGoals().length).toBe(2);
	});
 
	test("passes through makeGoal errors", () => {
		const goals = new GoalList();
 
		expect(() => goals.addGoal("   ", 1000, date)).toThrow("name is invalid");
		expect(() => goals.addGoal("laptop", 0, date)).toThrow("target is invalid");
		expect(() => goals.addGoal("laptop", 1000, new Date("not a date"))).toThrow("date is invalid");
	});
 
	test("a failed add leaves list unchanged", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
 
		expect(() => goals.addGoal("laptop", 500, date)).toThrow(); // duplicate
		expect(() => goals.addGoal("", 100, date)).toThrow(); // invalid name
 
		expect(goals.getGoals().length).toBe(1);
		expect(goals.getGoals()[0].getTarget).toBe(1000); // original not overwritten
	});
});

describe("contribute", () => {
	const date = new Date("2026-12-01");
 
	test("adds the amount to saved", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		const laptop = goals.getGoals()[0];
 
		expect(() => laptop.contribute(100)).not.toThrow();
		laptop.contribute(50);
 
		expect(goals.getGoals()[0].getSaved).toBe(150);
	});
 
	test("error: amount is 0 saved unchanged", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		const laptop = goals.getGoals()[0];
 
		expect(() => laptop.contribute(0)).toThrow("invalid contribution");
		expect(goals.getGoals()[0].getSaved).toBe(0);
	});
 
	test("error: negative saved unchanged", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		const laptop = goals.getGoals()[0];
 
		expect(() => laptop.contribute(-5)).toThrow("invalid contribution");
		expect(goals.getGoals()[0].getSaved).toBe(0);
	});
 
	test("error: amount not finite, saved unchanged", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		const laptop = goals.getGoals()[0];
 
		expect(() => laptop.contribute(NaN)).toThrow("invalid contribution");
		expect(() => laptop.contribute(Infinity)).toThrow("invalid contribution");
		expect(goals.getGoals()[0].getSaved).toBe(0);
	});
});

describe("complete", () => {
	const date = new Date("2026-12-01");
 
	test("removes a fully funded goal", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		goals.addGoal("Bike", 500, date);
		goals.getGoals()[0].contribute(1000);
 
		expect(() => goals.complete("laptop")).not.toThrow();
 
		expect(goals.getGoals().length).toBe(1);
		expect(goals.getGoals()[0].getName).toBe("Bike");
	});
 
	test("error: name not found", () => {
		const goals = new GoalList();
		expect(() => goals.complete("laptop")).toThrow("goal name not found");
	});
 
	test("error: not enough saved, list unchanged", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		goals.getGoals()[0].contribute(999);
 
		expect(() => goals.complete("laptop")).toThrow("haven't saved enough money");
		expect(goals.getGoals().length).toBe(1);
	});
});

describe("allGoals", () => {
	const date = new Date("2026-12-01");
 
	test("empty list gives an empty array", () => {
		expect(new GoalList().getGoals()).toEqual([]);
	});
 
	test("returns goals in the order added", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		goals.addGoal("Bike", 500, date);
 
		const all = goals.getGoals();
 
		expect(all.length).toBe(2);
		expect(all[0].getName).toBe("laptop");
		expect(all[1].getName).toBe("Bike");
	});
});

describe("progress", () => {
	const date = new Date("2026-12-01");
 
	test("gives saved, target, and percent", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		goals.getGoals()[0].contribute(250);
 
		const result = new Progress(goals, "laptop");
 
		expect(result.getName).toBe("laptop");
		expect(result.getSaved).toBe(250);
		expect(result.getTarget).toBe(1000);
		expect(result.getPercent).toBe(25);
	});
 
	test("percent is exactly 100 when saved is over the target", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		goals.getGoals()[0].contribute(1500);
 
		const result = new Progress(goals, "laptop");
		//even tho saved more than target, percentage only shows 100 max
		expect(result.getPercent).toBe(100);
		expect(result.getSaved).toBe(1500);
	});
 
	test("error: name not found", () => {
		const goals = new GoalList();
		expect(() => new Progress(goals, "laptop")).toThrow("goal name not found");
	});
});


describe("progressOfAll", () => {
	const date = new Date("2026-12-01");
 
	test("empty list gives an empty array", () => {
		expect(new GoalList().progressOfAll()).toEqual([]);
	});
 
	test("gives the progress of every goal in the order added", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, date);
		goals.addGoal("Bike", 500, date);
		goals.getGoals()[1].contribute(250);
 
		expect(
			goals.progressOfAll().map((p) => ({
				name: p.getName,
				saved: p.getSaved,
				target: p.getTarget,
				percent: p.getPercent,
			})),
		).toEqual([
			{ name: "laptop", saved: 0, target: 1000, percent: 0 },
			{ name: "Bike", saved: 250, target: 500, percent: 50 },
		]);
	});
});

describe("monthlyNeed", () => {
	const asOf = new Date("2026-10-15");
 
	test("divides what is left by the months remaining", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, new Date("2026-12-15")); // 2 months away
		goals.getGoals()[0].contribute(200);
 
		expect(goals.getGoals()[0].monthlyNeed(asOf)).toBe(400);
	});
 
	test("rounds up to the next cent", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 100, new Date("2027-01-15")); // 3 months away
 
		expect(goals.getGoals()[0].monthlyNeed(asOf)).toBe(33.34);
	});
 
	test("deadline in the same month counts as 1 month", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 300, new Date("2026-10-20"));
 
		expect(goals.getGoals()[0].monthlyNeed(asOf)).toBe(300);
	});
 
	test("fully funded goal needs 0, even if the deadline has passed", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, new Date("2026-01-01"));
		goals.getGoals()[0].contribute(1000);
 
		expect(goals.getGoals()[0].monthlyNeed(asOf)).toBe(0);
	});
 
	test("error: not fully funded and deadline has passed", () => {
		const goals = new GoalList();
		goals.addGoal("laptop", 1000, new Date("2026-01-01"));
 
		expect(() => goals.getGoals()[0].monthlyNeed(asOf)).toThrow("deadline has passed");
	});
});

describe("rankGoals", () => {
	const asOf = new Date("2026-10-15");
 
	test("empty list gives an empty array", () => {
		expect(new GoalList().rankGoals(asOf)).toEqual([]);
	});
 
	test("largest monthly need comes first", () => {
		const goals = new GoalList();
		goals.addGoal("small", 100, new Date("2026-12-15")); // 50 per month
		goals.addGoal("big", 1000, new Date("2026-12-15")); // 500 per month
 
		const ranked = goals.rankGoals(asOf);
 
		expect(ranked.length).toBe(2);
		expect(ranked[0].getName).toBe("big");
		expect(ranked[0].monthlyNeed(asOf)).toBe(500);
		expect(ranked[1].getName).toBe("small");
	});
 
	test("a tie is broken by the earlier deadline", () => {
		const goals = new GoalList();
		goals.addGoal("later", 300, new Date("2027-01-15")); // 100 per month
		goals.addGoal("sooner", 200, new Date("2026-12-15")); // 100 per month
 
		const ranked = goals.rankGoals(asOf);
 
		expect(ranked[0].getName).toBe("sooner");
		expect(ranked[1].getName).toBe("later");
	});
 
	test("fully funded goals come last", () => {
		const goals = new GoalList();
		goals.addGoal("done", 100, new Date("2026-12-15"));
		goals.getGoals()[0].contribute(100);
		goals.addGoal("open", 100, new Date("2026-12-15"));
 
		const ranked = goals.rankGoals(asOf);
 
		expect(ranked[0].getName).toBe("open");
		expect(ranked[1].getName).toBe("done");
		expect(ranked[1].monthlyNeed(asOf)).toBe(0);
	});
 
	test("overdue goals are left out", () => {
		const goals = new GoalList();
		goals.addGoal("overdue", 100, new Date("2026-01-01"));
		goals.addGoal("fine", 100, new Date("2026-12-15"));
 
		const ranked = goals.rankGoals(asOf);
 
		expect(ranked.length).toBe(1);
		expect(ranked[0].getName).toBe("fine");
	});
});