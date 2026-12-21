import { readJsonFile, writeJsonFile } from "./persistence";
import { Result } from "../result";
import { GoalList, Goal } from "../goal";

//claude.ai provided some guidance with regards to the startService function
	//as I was not sure where to begin

/**
 * The state your handlers work on. Every handler receives this state.
 *
 * Currently, just a name. In Phase 2, you can make it contain any model
 * elements you need to share across your system.
 */
export type AppService = {
	name: string;
	path: string;
	goals: GoalList;
};

/**
 * Builds the service the server runs with. `start.ts` calls it
 * when the server is started. In Phase 2, load saved state from
 * disk here. Tests build their own AppService to control their state.
 *
 * @returns the service handlers will be given
 */
export async function startService(path: string): Promise<AppService> {
	const read = await readJsonFile(path);

	if (!read.ok) {
		throw new Error(read.error);
	}

	const goals: GoalList = new GoalList();

	// start with empty collection if file doesn't exist
	if (read.value === null || read.value === undefined) {
		return { name: "Collection", path: path, goals: goals };
	}

	// check file is correcly formed
		//treat the file's objects as potential goals (may be unknown)
	const arr = read.value as { goals?: unknown };
		// if values are not an array, it is malformed
	if (!Array.isArray(arr.goals)) {
		throw new Error("save file is malformed");
	}

	// another check for correctness - must be in the correct format and numbers must be valid 
	for (const item of arr.goals) {
		if (
			typeof item !== "object" ||
			item === null ||
			typeof item.name !== "string" ||
			typeof item.target !== "number" ||
			typeof item.saved !== "number" ||
			typeof item.deadline !== "string"
		) {
			throw new Error("save file is malformed");
		}

		if (!Number.isFinite(item.saved) || item.saved < 0) {
			throw new Error("saved amount is invalid");
		}

		if (!Number.isFinite(item.target) || item.target < 0) {
			throw new Error("target amount is invalid");
		}

		// addGoal checks the name, target, date and duplicate names
		goals.addGoal(item.name, item.target, new Date(item.deadline));
		
		// restore saved amount when appropriate (creating new goal sets it to 0)
		if (item.saved > 0) {
			goals.getGoals()[goals.getGoals().length - 1].contribute(item.saved);
		}
	}

	return { name: "Collection", path: path, goals: goals };
}

export function saveService(service: AppService): Promise<Result<void, string>> {
	// build plain object so file's format is consistent
		// otherwise it would have the wrong format when loading
	const saving = {
		goals: service.goals.getGoals().map((goal: Goal) => ({
			name: goal.getName,
			target: goal.getTarget,
			saved: goal.getSaved,
			deadline: goal.getDeadline,
		})),
	};
	return writeJsonFile(service.path, saving);
}