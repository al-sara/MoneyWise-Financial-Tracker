import type { Goal, RankedGoal } from "../client/api";
//similar to lab 5 src/view/tides.ts

/** everything the dashboard shows for one goal */
export type GoalCard = {
	/** the goal's name */
	name: string;
	/** how much of the progress bar is filled, from 0 to 100 */
	fillPercent: number;
	/** true once the target is reached or passed */
	achieved: boolean;
	/** the text under the bar, such as "25%" or "Goal Achieved!" */
	label: string;
	/** such as "$250.00 saved of $1,000.00" */
	amounts: string;
	/** such as "Deadline: September 1, 2027" */
	deadline: string;
};

/** one entry for the goal picker of the "Contribute" form */
export type GoalOption = {
	/** the goal's name, the value the page sends back to the service */
	value: string;
	/** what the user reads */
	label: string;
};

/** a form field that can be invalid */
export type Field = "name" | "target" | "deadline" | "amount";

/**
 *
 * @param {number} amount an amount in dollars
 * @returns {string} the amount written as money, such as "$1,000.00"
 */
export function formatMoney(amount: number): string {
    //NumberFormat: built in function that formats numbers
        //stackoverflow.com
	return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(amount);
}

/**
 *
 * @param {string} isoDate a date as the service sends it
 * @returns {string} the date written out, such as "September 1, 2027"
 */
export function formatDate(isoDate: string): string {
	//deadlines are stored in UTC, so showing them in UTC keeps the same day
	return new Date(isoDate).toLocaleDateString("en-CA", {
		timeZone: "UTC",
		year: "numeric",
		month: "long",
		day: "numeric",
	});
}

/**
 *
 * @param {Date} date 
 * @returns {string} the local date written as YYYY-MM-DD, the format of a date field
 */
export function toDateText(date: Date): string {
    //+1 because jan is 0
    //padStart adds a 0 ahead of single digits
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return date.getFullYear() + "-" + month + "-" + day;
}

/**
 * a goal's card: its progress bar is full and labelled "Goal Achieved!" once the
 * target is reached, otherwise the label is the percentage, rounded down so that
 * an unfinished goal never reads 100%
 *
 * @param {Goal} goal a goal from the service
 * @returns {GoalCard} what the dashboard shows for the goal
 */
export function goalCard(goal: Goal): GoalCard {
	const achieved = goal.saved >= goal.target;

	let fillPercent: number;
	let label: string;
	if (achieved) {
		fillPercent = 100;
		label = "Goal Achieved!";
	} else {
		fillPercent = goal.percent;
		//round down so an unfinished goal doesn't read 100%
		label = Math.floor(goal.percent) + "%";
	}

	return {
		name: goal.name,
		fillPercent: fillPercent,
		achieved: achieved,
		label: label,
		amounts: formatMoney(goal.saved) + " saved of " + formatMoney(goal.target),
		deadline: "Deadline: " + formatDate(goal.deadline),
	};
}

/**
 *
 * @param {Goal[]} goals the goals from the service
 * @returns {GoalOption[]} a "Choose a goal" entry with an empty value, then one entry
 *   per goal in the same order
 */
export function goalOptions(goals: Goal[]): GoalOption[] {
	const options: GoalOption[] = [{ value: "", label: "Choose a goal" }];
	for (const goal of goals) {
		options.push({ value: goal.name, label: goal.name });
	}
	return options;
}

/**
 *
 * @param {number} monthlyNeed the amount needed each month, in dollars
 * @returns {string} such as "Save $300.00 per month"
 */
export function monthlyNeedLabel(monthlyNeed: number): string {
	if (monthlyNeed === 0) {
		return "Fully funded, nothing more to save";
	}
	return "Save " + formatMoney(monthlyNeed) + " per month";
}

/**
 *
 * @param {RankedGoal} goal one entry of the ranking
 * @returns {string} such as "House: Save $300.00 per month (deadline September 1, 2027)"
 */
export function rankingLabel(goal: RankedGoal): string {
	return goal.name + ": " + monthlyNeedLabel(goal.monthlyNeed) + " (deadline " + formatDate(goal.deadline) + ")";
}

/**
 *
 * @param {string} error an error message from the api client
 * @returns {Field | undefined} the form field the error belongs next to, or undefined if
 *   it is not about a field
 */
export function errorField(error: string): Field | undefined {
	if (error === "name is invalid" || error === "goal name already exists" || error.startsWith("no goal named")) {
		return "name";
	}
	if (error === "target is invalid") {
		return "target";
	}
	if (error === "date is invalid") {
		return "deadline";
	}
	if (error === "invalid contribution") {
		return "amount";
	}
	return undefined;
}

/**
 *
 * @param {string} error an error message from the api client
 * @returns {string} a sentence telling the user what went wrong
 */
export function errorText(error: string): string {
	if (error === "name is invalid") {
		return "enter a goal name.";
	}
	if (error === "goal name already exists") {
		return "you already have a goal with that name.";
	}
	if (error.startsWith("no goal named")) {
		return "you have no goal with that name.";
	}
	if (error === "target is invalid") {
		return "enter a target greater than $0.";
	}
	if (error === "date is invalid") {
		return "choose a deadline.";
	}
	if (error === "invalid contribution") {
		return "enter an amount greater than $0.";
	}
	if (error === "haven't saved enough money") {
		return "you haven't saved enough to complete this goal yet.";
	}
	if (error === "deadline has passed") {
		return "the deadline has passed by this date, so there is no monthly amount.";
	}
	if (error.startsWith("could not write")) {
		return "your change could not be saved to disk (" + error + ").";
	}
	return "something went wrong: " + error + ".";
}
