import { beforeEach, describe, expect, test } from "vitest";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { Progress } from "../src/goal";
import { saveService, startService } from "../src/server/service";
//used cluade.ai to help me with the temporary directory since I was not previously familiar

//each test gets its own temporary folder, so tests never share a file
let path: string;

beforeEach(async () => {
    //mkdtemp creates a unique temporary directory (man7.org)
	const dir = await mkdtemp(tmpdir() + "/moneywise-");
	path = dir + "/goals.json";
});

describe("Story 5: Save state", () => {
	test("a conribution is saved with the goal's target and deadline", async () => {
        //start service
		const service = await startService(path);
        //add goals
		service.goals.addGoal("Fall Tuition", 3000, new Date("2027-09-01"));
		service.goals.getGoals()[0].contribute(500);
        //contribute to goals
		service.goals.getGoals()[0].contribute(200);
        //save service
		await saveService(service);
        //access saved service and ensure the saved state is correct
		const saved = JSON.parse(await readFile(path, "utf8"));
		expect(saved.goals.length).toBe(1);
		expect(saved.goals[0].name).toBe("Fall Tuition");
		expect(saved.goals[0].saved).toBe(700);
		expect(saved.goals[0].target).toBe(3000);
		expect(saved.goals[0].deadline).toBe(new Date("2027-09-01").toISOString());
	});

	test("with no goals, the saved file has an epty list of goals", async () => {
		//start service
        const service = await startService(path);
        //save no goals
		await saveService(service);
        //the saved file has no goals saved
		const saved = JSON.parse(await readFile(path, "utf8"));
		expect(saved).toEqual({ goals: [] });
	});

    test("error: a file that cannot be written reports an error and the goals are unchanged", async () => {
        //start service
        const service = await startService(path);
        //add goal
        service.goals.addGoal("Fall Tuition", 3000, new Date("2027-09-01"));
        //a null character isn't allowed in a file name, so the save file cannot be created
        service.path = "goals\0.json";
        //try saving the service
        const result = await saveService(service);
        //save failed, but the origincal goal is unchanged
        expect(result.ok).toBe(false);
        expect(service.goals.getGoals().length).toBe(1);
        expect(service.goals.getGoals()[0].getName).toBe("Fall Tuition");
    });
});

describe("Story 6: Load and Restore state", () => {
	test("a saved goal is restored with the same target, deadline, saved amount and progress", async () => {
		//start service
        const first = await startService(path);
        //add goals
		first.goals.addGoal("Investment", 5000, new Date("2027-09-01"));
		first.goals.getGoals()[0].contribute(1000);
        //save service
		await saveService(first);
        //start a new service 
		const second = await startService(path);
        //ensure service is correct
		const goal = second.goals.getGoals()[0];
		expect(second.goals.getGoals().length).toBe(1);
		expect(goal.getName).toBe("Investment");
		expect(goal.getTarget).toBe(5000);
		expect(goal.getSaved).toBe(1000);
		expect(goal.getDeadline).toEqual(new Date("2027-09-01"));
		expect(new Progress(second.goals, "Investment").getPercent).toBe(20);
	});

	test("with no saved file, I start with an empty goal list", async () => {
		const service = await startService(path);

		expect(service.goals.getGoals()).toEqual([]);
	});

	test("error: an unreadable file is refused and no goals are loaded", async () => {
		await writeFile(path, "{ this is not json", "utf8");

		await expect(startService(path)).rejects.toThrow();
	});

	test("error: duplicate goal names are refused and no goals are loaded", async () => {
		const goal = { name: "Investment", target: 5000, saved: 0, deadline: "2027-09-01T00:00:00.000Z" };
		await writeFile(path, JSON.stringify({ goals: [goal, goal] }), "utf8");

		await expect(startService(path)).rejects.toThrow("goal name already exists");
	});

	test("error: a non-positive target is refused and no goals are loaded", async () => {
		const goal = { name: "Investment", target: 0, saved: 0, deadline: "2027-09-01T00:00:00.000Z" };
		await writeFile(path, JSON.stringify({ goals: [goal] }), "utf8");

		await expect(startService(path)).rejects.toThrow("target");
	});
});