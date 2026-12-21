import type { Result } from "../result";
//very closely follows the shape of lab 5's client/api.ts
    //also noted external sources for help throughout the file, including claude.ai

/** The shape of `fetch`: the browser's own function has this type. */
    //from lab 5 client/api.md
export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

/** goal as the service sends it. */
export type Goal = {
	name: string;
	target: number;
	saved: number;
	deadline: string;
	percent: number;
};

/** The body of GET /goals/:name/monthly-need. */
export type MonthlyNeed = {
	name: string;
	monthlyNeed: number;
};

/** One entry of GET /ranking: a goal and the amount it needs each month. */
export type RankedGoal = {
	name: string;
	target: number;
	saved: number;
	deadline: string;
	percent: number;
	monthlyNeed: number;
};

// --- shape checking ----------------------------------------------------------
// A JSON body is `unknown` until it is checked. These helpers check it.

/**
 * The fields of a JSON object.
 *
 * @param {unknown} value a parsed JSON value
 * @returns {Record<string, unknown> | undefined} a shallow copy of its fields, or undefined if value
 *   is null, an array, or not an object
 */
function fieldsOf(value: unknown): Record<string, unknown> | undefined {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		return undefined;
	}
	return Object.fromEntries(Object.entries(value));
}

/**
 * One field that must be a string.
 *
 * @param {Record<string, unknown>} fields an object's fields
 * @param {string} name the field to read
 * @returns {Result<string, string>} the string, or "expected a string for <name>"
 */
function stringField(fields: Record<string, unknown>, name: string): Result<string, string> {
	const value = fields[name];
	if (typeof value !== "string") {
		return { ok: false, error: "expected a string for " + name };
	}
	return { ok: true, value: value };
}

/**
 * One field that must be a finite number.
 *
 * @param {Record<string, unknown>} fields an object's fields
 * @param {string} name the field to read
 * @returns {Result<number, string>} the number, or "expected a number for <name>"
 */
function numberField(fields: Record<string, unknown>, name: string): Result<number, string> {
	const value = fields[name];
	if (typeof value !== "number" || Number.isFinite(value) === false) {
		return { ok: false, error: "expected a number for " + name };
	}
	return { ok: true, value: value };
}

/**
 * Checks that a value is a Goal.
 *
 * @param {unknown} value a goal from a response body
 * @returns {Result<Goal, string>} the goal, or "expected a goal object" or the first bad field's error
 */
function toGoal(value: unknown): Result<Goal, string> {
	const fields = fieldsOf(value);
	if (fields === undefined) {
		return { ok: false, error: "expected a goal object" };
	}
	const name = stringField(fields, "name");
	const target = numberField(fields, "target");
	const saved = numberField(fields, "saved");
	const deadline = stringField(fields, "deadline");
	const percent = numberField(fields, "percent");
	if (name.ok === false) {
		return name;
	}
	if (target.ok === false) {
		return target;
	}
	if (saved.ok === false) {
		return saved;
	}
	if (deadline.ok === false) {
		return deadline;
	}
	if (percent.ok === false) {
		return percent;
	}
	return {
		ok: true,
		value: {
			name: name.value,
			target: target.value,
			saved: saved.value,
			deadline: deadline.value,
			percent: percent.value,
		},
	};
}

/**
 * Checks that a value is a MonthlyNeed.
 * 
 * @param {unknown} value the GET /goals/:name/monthly-need body
 * @returns {Result<MonthlyNeed, string>} the monthly need, or "expected a monthly need object" or the
 *   first bad field's error
 */
function toMonthlyNeed(value: unknown): Result<MonthlyNeed, string> {
	const fields = fieldsOf(value);
	if (fields === undefined) {
		return { ok: false, error: "expected a monthly need object" };
	}
	const name = stringField(fields, "name");
	const monthlyNeed = numberField(fields, "monthlyNeed");
	if (name.ok === false) {
		return name;
	}
	if (monthlyNeed.ok === false) {
		return monthlyNeed;
	}
	return { ok: true, value: { name: name.value, monthlyNeed: monthlyNeed.value } };
}

/**
 * Checks that a value is a RankedGoal.
 *
 * @param {unknown} value one entry of the GET /ranking body
 * @returns {Result<RankedGoal, string>} the ranked goal, or the error of toGoal or toMonthlyNeed
 */
function toRankedGoal(value: unknown): Result<RankedGoal, string> {
	const goal = toGoal(value);
	if (goal.ok === false) {
		return goal;
	}
	const need = toMonthlyNeed(value);
	if (need.ok === false) {
		return need;
	}
    return {
		ok: true,
		value: {
			name: goal.value.name,
			target: goal.value.target,
			saved: goal.value.saved,
			deadline: goal.value.deadline,
			percent: goal.value.percent,
			monthlyNeed: need.value.monthlyNeed,
		},
	};
}

/**
 * Checks that a value is a list of goals.
 *
 * @param {unknown} value the GET /goals body
 * @returns {Result<Goal[], string>} the goals, in order, or "expected a list" or the first
 *   bad goal's error
 */
function toGoalList(value: unknown): Result<Goal[], string> {
	if (!Array.isArray(value)) {
		return { ok: false, error: "expected a list" };
	}
	const goals: Goal[] = [];
	for (const element of value) {
		const goal = toGoal(element);
		if (goal.ok === false) {
			return goal;
		}
		goals.push(goal.value);
	}
	return { ok: true, value: goals };
}

/**
 * Checks that a value is a list of ranked goals.
 *
 * @param {unknown} value the GET /ranking body
 * @returns {Result<RankedGoal[], string>} the ranked goals, in order, or "expected a list" or
 *   the first bad entry's error
 */
function toRankingList(value: unknown): Result<RankedGoal[], string> {
	if (!Array.isArray(value)) {
		return { ok: false, error: "expected a list" };
	}
	const ranking: RankedGoal[] = [];
	for (const element of value) {
		const ranked = toRankedGoal(element);
		if (ranked.ok === false) {
			return ranked;
		}
		ranking.push(ranked.value);
	}
	return { ok: true, value: ranking };
}

// --- talking to the service --------------------------------------------------

/**
 * A response's body, parsed as JSON.
 *
 * @param {Response} response the response
 * @returns {Promise<unknown>} the parsed body, or undefined if it is not JSON; never rejects
 */
async function bodyOf(response: Response): Promise<unknown> {
	try {
		return await response.json();
	} catch {
		return undefined;
	}
}

/**
 * The error message a failure response carries.
 *
 * @param {number} status the response's status code
 * @param {unknown} body the parsed body
 * @returns {string} the body's `error` string, or "the MoneyWise service answered with status <status>"
 */
function failureMessage(status: number, body: unknown): string {
	const fields = fieldsOf(body);
	if (fields !== undefined && typeof fields.error === "string") {
		return fields.error;
	}
	return "the MoneyWise service answered with status " + status;
}

/**
 * Sends a request to a relative URL. A network failure, such as the service not running,
 * is an error, not an exception.
 * 
 * SENDS instead of GETS because changes data, not only gets
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @param {string} url a relative URL, such as "goals"
 * @param {RequestInit} [init] the method, headers and body; a GET when undefined
 * @returns {Promise<Result<unknown, string>>} the parsed body; or the server's error message for a
 *   failure status, or "could not reach the MoneyWise service: <reason>"; never rejects
 */
async function requestJson(fetchLike: FetchLike, url: string, init?: RequestInit): Promise<Result<unknown, string>> {
	try {
		const response = await fetchLike(url, init);
		const body = await bodyOf(response);
		if (response.ok === false) {
			return { ok: false, error: failureMessage(response.status, body) };
		}
		return { ok: true, value: body };
	} catch (error) {
		return { ok: false, error: "could not reach the MoneyWise service: " + String(error) };
	}
}


//used guidance from claude.ai with the following 2 functions

/**
 * The settings of a POST request with a JSON body.
 *
 * @param {unknown} body the value to send
 * @returns {RequestInit} the method, headers and body
 */
function postOf(body: unknown): RequestInit {
	return { 
        method: "POST", //send new data
        headers: { "Content-Type": "application/json" }, //tell server the body is JSON
        body: JSON.stringify(body) //stringify json body
    };
}

/**
 * The URL of one goal. The name is encoded so that spaces and symbols are safe.
 *
 * @param {string} name the goal's name
 * @returns {string} a relative URL, such as "goals/Fall%20Tuition"
 */
function goalUrl(name: string): string {
    //encodeURIComponent replaces characters a url can't safely hold:
	//a space becomes %20, and "/" becomes %2F so it isn't read as a new part of the path
	return "goals/" + encodeURIComponent(name);
}

// --- the endpoints -------------------------------------------------------------

/**
 * GET /goals: every goal, in the order added.
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @returns {Promise<Result<Goal[], string>>} the goals; otherwise requestJson's error, or a shape
 *   error if the body is malformed
 */
export async function getGoals(fetchLike: FetchLike): Promise<Result<Goal[], string>> {
	const body = await requestJson(fetchLike, "goals");
	if (body.ok === false) {
		return body;
	}
	return toGoalList(body.value);
}

/**
 * POST /goals: adds a goal with $0 saved.
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @param {string} name the goal's name
 * @param {number} target the amount to save, in dollars
 * @param {string} deadline the deadline, written as YYYY-MM-DD
 * @returns {Promise<Result<Goal, string>>} the new goal; otherwise requestJson's error, such as the
 *   409's message for a duplicate name, or a shape error
 */
export async function addGoal(
	fetchLike: FetchLike,
	name: string,
	target: number,
	deadline: string,
): Promise<Result<Goal, string>> {
    //send new goal to POST /goals
	const body = await requestJson(fetchLike, "goals", postOf({ name, target, deadline }));
	if (body.ok === false) {
		return body;
	}
	return toGoal(body.value);
}

/**
 * DELETE /goals/:name: completes a fully funded goal, which removes it.
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @param {string} name the goal's name
 * @returns {Promise<Result<Goal, string>>} the removed goal; otherwise requestJson's error, such as
 *   the 404 or 409 message, or a shape error
 */
export async function completeGoal(fetchLike: FetchLike, name: string): Promise<Result<Goal, string>> {
	const body = await requestJson(fetchLike, goalUrl(name), { method: "DELETE" });
	if (body.ok === false) {
		return body;
	}
	return toGoal(body.value);
}

/**
 * POST /goals/:name/contributions: adds an amount to a goal's saved total.
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @param {string} name the goal's name
 * @param {number} amount the amount to contribute, in dollars
 * @returns {Promise<Result<Goal, string>>} the updated goal; otherwise requestJson's error, such as
 *   the 404 or 409 message, or a shape error
 */
export async function addContribution(
	fetchLike: FetchLike,
	name: string,
	amount: number,
): Promise<Result<Goal, string>> {
	const body = await requestJson(fetchLike, goalUrl(name) + "/contributions", postOf({ amount }));
	if (body.ok === false) {
		return body;
	}
	return toGoal(body.value);
}

/**
 * GET /goals/:name/progress: one goal's progress.
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @param {string} name the goal's name
 * @returns {Promise<Result<Goal, string>>} the goal; otherwise requestJson's error, such as the 404's
 *   message for an unknown name, or a shape error
 */
export async function getProgress(fetchLike: FetchLike, name: string): Promise<Result<Goal, string>> {
	const body = await requestJson(fetchLike, goalUrl(name) + "/progress");
	if (body.ok === false) {
		return body;
	}
	return toGoal(body.value);
}

/**
 * GET /goals/:name/monthly-need: the amount a goal needs each month.
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @param {string} name the goal's name
 * @param {string} asOf the date to count from, written as YYYY-MM-DD
 * @returns {Promise<Result<MonthlyNeed, string>>} the monthly need; otherwise requestJson's error,
 *   such as the 409's message for a passed deadline, or a shape error
 */
export async function getMonthlyNeed(
	fetchLike: FetchLike,
	name: string,
	asOf: string,
): Promise<Result<MonthlyNeed, string>> {
	const query = "?asOf=" + encodeURIComponent(asOf);
    //builds url based on monthly need as of date
	const body = await requestJson(fetchLike, goalUrl(name) + "/monthly-need" + query);
	if (body.ok === false) {
		return body;
	}
	return toMonthlyNeed(body.value);
}

/**
 * GET /ranking: goals from the largest monthly need to the smallest.
 *
 * @param {FetchLike} fetchLike the function to send the request with
 * @param {string} asOf the date to count from, written as YYYY-MM-DD
 * @returns {Promise<Result<RankedGoal[], string>>} the ranked goals; otherwise requestJson's error,
 *   such as the 400's message for a bad date, or a shape error
 */
export async function getRanking(fetchLike: FetchLike, asOf: string): Promise<Result<RankedGoal[], string>> {
	const body = await requestJson(fetchLike, "ranking?asOf=" + encodeURIComponent(asOf));
	if (body.ok === false) {
		return body;
	}
	return toRankingList(body.value);
}

/* GENAI DISCLOSURE: this file contains code generated by Claude.ai on 2026-11-29 */
