import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { GoalList } from "../src/goal";
import { dispatch } from "../src/server/framework/router";
import { routes } from "../src/server/routes";
import { startService } from "../src/server/service";
import type { AppService } from "../src/server/service";
 
//each test gets its own temporary folder and its own service, so tests never share a file
let dir: string;
let path: string;
let service: AppService;
 
//before each test, reset directory to be temporary folder and service
beforeEach(async () => {
	dir = await mkdtemp(tmpdir() + "/moneywise-");
	path = dir + "/goals.json";
	service = { name: "test", path: path, goals: new GoalList() };
});
 
//after each test, delete the temporary folder so nothing is left behind
afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});
 
describe("Story 1: add and complete a goal", () => {
	test("POST /goals adds a goal with $0 saved", async () => {
		//send a new goal to the api
			//dispatch: sends the request to the correct handler and runs it
		const response = await dispatch(routes, service, "POST", "/goals", {
			name: "Fall Tuition",
			target: 3000,
			deadline: "2027-09-01",
		});
 
		//goal is created and initialized
		expect(response.status).to.equal(201);
		expect(response.body).to.deep.equal({
			name: "Fall Tuition",
			target: 3000,
			saved: 0,
			deadline: "2027-09-01T00:00:00.000Z",
			percent: 0,
		});
	});
 
	test("error: POST /goals with a name that already exists is a 409", async () => {
		//the goal "Grad Trip" is already in the list
		service.goals.addGoal("Grad Trip", 2000, new Date("2027-05-01"));
 
		//try to add a second goal with the same name
		const response = await dispatch(routes, service, "POST", "/goals", {
			name: "Grad Trip",
			target: 500,
			deadline: "2027-06-01",
		});
 
		//refused and the list is unchanged
		expect(response.status).to.equal(409);
		expect(response.body).to.have.property("error").that.is.a("string");
		expect(service.goals.getGoals()).to.have.length(1);
	});
});
 
describe("Story 2: record a contribution", () => {
	test("POST /goals/:name/contributions adds the amount to saved", async () => {
		//start with $500 already saved toward the goal
		service.goals.addGoal("Kids' Education Fund", 5000, new Date("2030-01-01"));
		service.goals.getGoals()[0].contribute(500);
 
		//%20 is a space "education fund" which is decoded before reaching handler
		const response = await dispatch(routes, service, "POST", "/goals/Kids'%20Education%20Fund/contributions", {
			amount: 200,
		});
 
		//$700 saved
		expect(response.status).to.equal(200);
		expect(response.body).to.have.property("saved", 700);
	});
 
	test("error: a contribution of $0 is a 409 and saved is unchanged", async () => {
		service.goals.addGoal("laptop", 1000, new Date("2027-06-01"));
 
		//a contribution has to be more than $0, so the model refuses it
		const response = await dispatch(routes, service, "POST", "/goals/laptop/contributions", { amount: 0 });
 
		//refused and nothing was added to the goal
		expect(response.status).to.equal(409);
		expect(service.goals.getGoals()[0].getSaved).to.equal(0);
	});
});
 
describe("Story 3: view progress on all my goals", () => {
	test("GET /goals lists every goal with its percent of progress", async () => {
		//$500 saved out of $2000 is 25%
		service.goals.addGoal("laptop", 2000, new Date("2027-06-01"));
		service.goals.getGoals()[0].contribute(500);
 
		//a GET has no body, so the last argument is undefined
		const response = await dispatch(routes, service, "GET", "/goals", undefined);
 
		//the body is a list with every goal and its progress
		expect(response.status).to.equal(200);
		expect(response.body).to.deep.equal([
			{
				name: "laptop",
				target: 2000,
				saved: 500,
				deadline: "2027-06-01T00:00:00.000Z",
				percent: 25,
			},
		]);
	});
 
	test("error: GET /goals/:name/progress for an unknown goal is a 404", async () => {
		//there are no goals at all, so "House" can't be found
		const response = await dispatch(routes, service, "GET", "/goals/House/progress", undefined);
 
		//not found (404)
		expect(response.status).to.equal(404);
	});
});
 
describe("Story 4: decide where my next dollar should go", () => {
	test("GET /goals/:name/monthly-need gives the amount needed each month", async () => {
		//$3000 target with $600 saved leaves $2400 to go
		service.goals.addGoal("laptop", 3000, new Date("2027-09-01"));
		service.goals.getGoals()[0].contribute(600);
 
		//asOf is sent in the url so the answer doesn't depend on today's date
		const response = await dispatch(routes, service, "GET", "/goals/laptop/monthly-need?asOf=2027-01-01", undefined);
 
		//$2400 over the 8 months from january to september is $300 a month
		expect(response.status).to.equal(200);
		expect(response.body).to.deep.equal({ name: "laptop", monthlyNeed: 300 });
	});
 
	test("GET /ranking lists the goal needing the most each month first", async () => {
		//both are due in 2 months, so Wedding needs $200 a month and House needs $500 a month
		service.goals.addGoal("Wedding", 400, new Date("2027-03-01"));
		service.goals.addGoal("House", 1000, new Date("2027-03-01"));
 
		const response = await dispatch(routes, service, "GET", "/ranking?asOf=2027-01-01", undefined);
 
		//House needs more each month, so it comes first even though it was added second
		expect(response.status).to.equal(200);
		const names = (response.body as { name: string }[]).map((goal) => goal.name);
		expect(names).to.deep.equal(["House", "Wedding"]);
	});
 
	test("error: monthly need after the deadline has passed is a 409", async () => {
		//the deadline is in january and nothing has been saved
		service.goals.addGoal("laptop", 1000, new Date("2027-01-01"));
 
		//asking as of june, which is after the deadline
		const response = await dispatch(routes, service, "GET", "/goals/laptop/monthly-need?asOf=2027-06-01", undefined);
 
		//refused (409) because an unfunded goal can't be saved for after its deadline
		expect(response.status).to.equal(409);
	});
});
 
describe("Story 5: save state", () => {
	test("a change made through the API is on disk and survives a restart", async () => {
		//add a goal and a contribution
		await dispatch(routes, service, "POST", "/goals", {
			name: "Fall Tuition",
			target: 3000,
			deadline: "2027-09-01",
		});

		//send+run the request
		await dispatch(routes, service, "POST", "/goals/Fall%20Tuition/contributions", { amount: 700 });
 
		//read the file directly, then build a brand new service from the same file
		const saved = JSON.parse(await readFile(path, "utf8"));
		const restarted = await startService(path);
 
		//the file has the saved amount, and the restarted service has the same goal
		expect(saved.goals[0].saved).to.equal(700);
		expect(restarted.goals.getGoals()[0].getName).to.equal("Fall Tuition");
		expect(restarted.goals.getGoals()[0].getSaved).to.equal(700);
	});
 
	test("error: a save that fails is a 500 with an error body", async () => {
		//a null character is never allowed in a file name, so the save file cannot be created
		service.path = "\0";
 
		//the goal is valid, so the model accepts it, but the save afterwards fails
		const response = await dispatch(routes, service, "POST", "/goals", {
			name: "Fall Tuition",
			target: 3000,
			deadline: "2027-09-01",
		});
 
		//a failed save is the server's problem (500), not the client's (4xx)
		expect(response.status).to.equal(500);
		expect(response.body).to.have.property("error").that.is.a("string");
	});
});
 
describe("Story 6: load and restore state", () => {
	test("a restarted service shows the goals as they were left", async () => {
		//make a goal with $1000 saved, which is 20% of the $5000 target
		await dispatch(routes, service, "POST", "/goals", {
			name: "Investment",
			target: 5000,
			deadline: "2027-09-01",
		});
		await dispatch(routes, service, "POST", "/goals/Investment/contributions", { amount: 1000 });
 
		//"restart" by building a new service from the same file, then ask for the goals
		const restarted = await startService(path);
		const response = await dispatch(routes, restarted, "GET", "/goals", undefined);
 
		//everything comes back exactly as it was left, including the 20% progress
		expect(response.status).to.equal(200);
		expect(response.body).to.deep.equal([
			{
				name: "Investment",
				target: 5000,
				saved: 1000,
				deadline: "2027-09-01T00:00:00.000Z",
				percent: 20,
			},
		]);
	});
 
	test("error: a save file with invalid goals is refused and nothing is loaded", async () => {
		//the same goal twice breaks the no-duplicate-names rule
		const goal = { name: "Investment", target: 5000, saved: 0, deadline: "2027-09-01T00:00:00.000Z" };
		await writeFile(path, JSON.stringify({ goals: [goal, goal] }), "utf8");
 
		//the server refuses to start with this file, so startService fails
		await expect(startService(path)).rejects.toThrow();
	});
});

describe("Story 7: user-friendly dashboard interface", () => {
	test("GET /goals gives 25% for $250 saved of $1000", async () => {
		//create goals
		service.goals.addGoal("laptop", 1000, new Date("2027-06-01"));
		service.goals.getGoals()[0].contribute(250);

		const response = await dispatch(routes, service, "GET", "/goals", undefined);

		//the dashboard fills the progress bar using percent
		expect(response.status).to.equal(200);
		const goals = response.body as { percent: number }[];
		//goal is 25% satisfied
		expect(goals[0].percent).to.equal(25);
	});

	test("GET /goals gives 100% for an achieved goal", async () => {
		//exactly the target has been saved
		service.goals.addGoal("laptop", 1000, new Date("2027-06-01"));
		service.goals.getGoals()[0].contribute(1000);

		const response = await dispatch(routes, service, "GET", "/goals", undefined);

		//saved has reached target, so the dashboard can show "Goal Achieved!"
		expect(response.status).to.equal(200);
		const goals = response.body as { saved: number; target: number; percent: number }[];
		expect(goals[0].saved).to.equal(1000);
		expect(goals[0].target).to.equal(1000);
		//fully satisfied
		expect(goals[0].percent).to.equal(100);
	});

	test("error: GET /goals never gives more than 100% for $1200 saved of $1000", async () => {
		service.goals.addGoal("laptop", 1000, new Date("2027-06-01"));
		service.goals.getGoals()[0].contribute(1200);

		const response = await dispatch(routes, service, "GET", "/goals", undefined);

		//saved keeps the real amount, but percent stops at 100
		expect(response.status).to.equal(200);
		const goals = response.body as { saved: number; percent: number }[];
		expect(goals[0].saved).to.equal(1200);
		//more than target saved, but only 100% displayed
		expect(goals[0].percent).to.equal(100);
	});
});

describe("Story 8: forms to add a goal and record a contribution", () => {
	test("Add Goal: POST /goals makes Laptop appear with $0 saved", async () => {
		//create a file response
		const response = await dispatch(routes, service, "POST", "/goals", {
			name: "Laptop",
			target: 1500,
			deadline: "2027-09-27",
		});

		//passed
		expect(response.status).to.equal(201);
		//form saved
		expect(response.body).to.have.property("saved", 0);
		//1 goal which was the one added
		expect(service.goals.getGoals()).to.have.length(1);
		expect(service.goals.getGoals()[0].getName).to.equal("Laptop");
	});

	test("Contribute: $300 toward a $1500 goal gives 20%", async () => {
		service.goals.addGoal("Laptop", 1500, new Date("2027-09-27"));

		//contribute
		const response = await dispatch(routes, service, "POST", "/goals/Laptop/contributions", { amount: 300 });

		//updated information
		expect(response.status).to.equal(200);
		expect(response.body).to.have.property("saved", 300);
		expect(response.body).to.have.property("percent", 20);
	});

	test("error: Add Goal with an empty or duplicate name, or a non-positive target, adds no goal", async () => {
		service.goals.addGoal("Laptop", 1500, new Date("2027-09-27"));
		const deadline = "2027-09-27";

		const empty = await dispatch(routes, service, "POST", "/goals", { name: "", target: 500, deadline });
		const duplicate = await dispatch(routes, service, "POST", "/goals", { name: "Laptop", target: 500, deadline });
		const zero = await dispatch(routes, service, "POST", "/goals", { name: "Phone", target: 0, deadline });

		//each message tells the form which field is invalid
		expect(empty.status).to.equal(409);
		expect(empty.body).to.deep.equal({ error: "name is invalid" });
		expect(duplicate.status).to.equal(409);
		expect(duplicate.body).to.deep.equal({ error: "goal name already exists" });
		expect(zero.status).to.equal(409);
		expect(zero.body).to.deep.equal({ error: "target is invalid" });
		expect(service.goals.getGoals()).to.have.length(1);
	});

	test("error: Contribute with an empty name or a non-positive amount changes no goal", async () => {
		service.goals.addGoal("Laptop", 1500, new Date("2027-09-27"));

		//%20 is a space, which is empty once trimmed
		const empty = await dispatch(routes, service, "POST", "/goals/%20/contributions", { amount: 300 });
		const zero = await dispatch(routes, service, "POST", "/goals/Laptop/contributions", { amount: 0 });

		expect(empty.status).to.equal(404);
		expect(empty.body).to.have.property("error").that.is.a("string");
		expect(zero.status).to.equal(409);
		expect(zero.body).to.deep.equal({ error: "invalid contribution" });
		expect(service.goals.getGoals()[0].getSaved).to.equal(0);
	});
});