import { Result } from "./result";

/**
 * calendar months from asOf to deadline: only the year and month count, days are ignored
 * - uses UTC so the local time zone cannot
 * - 0 if same month, negative if the deadline is earlier
 *
 * @param asOf the starting date
 * @param deadline the ending date
 * @returns the number of months between asOf and deadline
 */
//this function was written with the help of outside sources including claude.ai and stackoverflow
function monthsUntil(asOf: Date, deadline: Date): number {
	return (
		//difference in years converted to months + difference in month index
		(deadline.getUTCFullYear() - asOf.getUTCFullYear()) * 12 + (deadline.getUTCMonth() - asOf.getUTCMonth())
	);
}

/**
 * a savings goal
 *
 * invariants:
 *  - name is non-empty after trimming
 *  - target is a finite number > 0
 *  - saved is a finite number >= 0
 *  - deadline is a valid date (does not have to be future)
 */
export class Goal {
	private name: string;
	private saved: number;
	private target: number;
	private deadline: Date;
/**
 * builds a new goal with $0 saved
 *
 * error: name is empty / pure whitespace
 *        target is not a finite number > 0
 *        date is not a valid date
 * @param name the goal's name
 * @param target the amount to save, in dollars
 * @param date the deadline to achieve target by
 * on success: constructs a new goal,
 * on failure: throws error message
 */
	public constructor(name: string, target: number, date: Date){
		if (!Number.isFinite(target) || target <= 0) {
			throw new Error("target is invalid");
		}

		//invariant: goal has to have a name - cannot just be whitespace
		if (name.trim() === "") {
			throw new Error("name is invalid");
		}

		if (Number.isNaN(date.getTime())) {
			throw new Error("date is invalid");
		}

		this.name = name.trim();
		this.target = target;
		this.saved = 0;
		this.deadline = date;
	}
	
	//getters for outside classes/functions to access members
	public get getName() {
		return this.name;
	}

	public get getTarget() {
		return this.target;
	}
	
	public get getSaved() {
		return this.saved;
	}

	public get getDeadline() {
		return this.deadline;
	}

	//STORY 2
	/**
	 * adds amount to the saved total of the goal with given name
	 *
	 * error: no goal has this name,
	 *        amount is not a finite number > 0
	 *
	 * preserves Goal invariant: only a valid amount is ever added, so
	 *                           saved stays a finite number >= 0
	 *
	 * @param amount the amount to contribute, in dollars
	 * updates chosen goal within GoalList
	 * on failure: error message, goals unchanged
	 */
	public contribute(amount: number){
		if (!Number.isFinite(amount) || amount <= 0) {
			throw new Error("invalid contribution");
		}

		this.saved = Math.round((this.saved + amount) * 100) / 100;;
	}

	//STORY 4:
	/**
	 * how much must be saved each month from asOf until the deadline to reach the target:
	 * (target - saved) / months remaining, rounded up to the next cent
	 * - months remaining is the calendar-month difference (days are ignored),
	 *   but at least 1 while the deadline has not passed, so a deadline later
	 *   this month does not divide by 0
	 * - a fully funded goal needs 0, even if its deadline has passed
	 * error: no goal has this name
	 *        goal is not fully funded and its deadline is before asOf
	 *
	 * @param asOf the starting date
	 * the amount of monthly contributions in dollars required to achieve the goal by the deadline
	 * on failure: an error message
	 */
	public monthlyNeed(asOf: Date){
		//a fully funded goal needs nothing more, even if its deadline has passed
		if (this.saved >= this.target) {
			return 0;
		}
	
		//an unfunded goal whose deadline is before asOf is an error
		if (this.deadline.getTime() < asOf.getTime()) {
			throw new Error("deadline has passed");
		}
	
		//used external source (w3schools.com) for help with math methods in ts
		const months = Math.max(1, monthsUntil(asOf, this.deadline));
		return Math.ceil(((this.target - this.saved) / months) * 100) / 100;
	}

}

/**
* collection / list of saving goals
*
* invariants:
*  - every goal in the list satisfies the goal invariants
*  - no two goals share a name
*/
export class GoalList {
	private list: Goal[];

	/**
	 * creates an empty collection of goals
	 *
	 * satisfies Goal invariants: every goal is valid and no two goals share a name
	 *   (an empty list satisfies both)
	 *
	 * constructs an empty list of Goal objects
	 */
	public constructor(){
		this.list = []
	}

	public get getGoalList() {
		return this.list;
	}

	//STORY 1
	/**
	 * adds a new goal with $0 to the end of the GoalList
	 *
	 * error: the goal is invalid
	 *        goal with same name already exists
	 * @param name the goal's name
	 * @param target the amount to save, in dollars
	 * @param deadline the deadline to achieve target by
	 * on success: updates GoalList, with this one added,
	 * on failure: error message, GoalList unchanged
	 */

	public addGoal(name: string, target: number, deadline: Date){
		const made = new Goal(name, target, deadline);

		for (const n of this.list){
			if (n.getName === name.trim()){
				throw new Error("goal name already exists");
			}
		}

		this.list.push(made);
	}

	/**
	 * marks a goal completed by removing it from the list. other goals unchanged
	 *
	 * error: no goal has this name,
	 *        the goal is not fully achieved
	 *
	 * @param name the goal's name
	 * on success: the updated GoalList without the completed goal,
	 * on failure: error message, GoalList unchanged
	 */
	public complete(name: string){
		let found = false;
		let index = 0;
		for (const n of this.list) {
			if (n.getName === name.trim()) {
				found = true;
				break;
				}
			index = index + 1; //increment value to keep track of index
		}

		
		if (found === false) {
			throw new Error("goal name not found");
		}

		const goal = this.list[index];

		if (goal.getSaved < goal.getTarget) {
			throw new Error ("haven't saved enough money");
		}

		//at 'index' index, remove 1 goal, (the completed goal)
		this.list.splice(index, 1);
	}

	//STORY 3
	/**
	 * return all goals in the order added
	 *
	 * @returns array of all the goals in the order added
	 */
	public getGoals(){
		return Array.from(this.list);
	}

	/**
	 * ranks goals from the largest monthly need to the smallest, as of asOf
	 * - ties: broken by the earlier deadline
	 * - fully funded goals need 0, so they come last
	 * - overdue goals (not fully funded, deadline before asOf) are left out
	 *
	 * error: none. with no goals, returns an empty array
	 *
	 * the list is never changed (a new array is sorted)
	 *
	 * @param asOf the date to count from
	 * @returns each ranked goal with its monthly need, largest first
	 */
	public rankGoals(asOf: Date): Goal[] {
		return this.list
			.filter((g) => g.getSaved >= g.getTarget || g.getDeadline.getTime() >= asOf.getTime())
			.toSorted(
				(a, b) =>
					b.monthlyNeed(asOf) - a.monthlyNeed(asOf) ||
					a.getDeadline.getTime() - b.getDeadline.getTime(),
			);
	}

	
	/**
	 * progress of every goal in the order added
	 *
	 * @returns array of all goals' progress, if no goals, empty array
	 */
	public progressOfAll(): Progress[] {
		//initialize empty array to store all goal progresses
		const goalsAll: Progress[] = [];
		//iterate through the goals
		for (const g of this.list) {
			//check / return progress for each goal
			const prog = new Progress(this, g.getName);
			//if it's successful, add it to the array
			goalsAll.push(prog);
		}
		return goalsAll;
	}
};


/**
 * a goal's progress for display
 *
 * invariants: 'name', 'saved', 'target' are copies from the goal
 *             target is a finite number > 0
 *             saved is a finite number >= 0
 *             0 <= percent <= 100 (a goal above it's target shows 100 exactly)
 */
export class Progress {
	private name: string;
	private saved: number;
	private target: number;
	private percent: number;
	
	/**
	 * returns saved amount, target, and percentage of progress of the goal with given name
	 *
	 * error: no goal has this name
	 *
	 * @param goals list of goals to which the goal belongs to
	 * @param name the goal's name
	 * on success: constructs the progress of the goal
	 *on failure: error message, progress unchanged
	 */
	public constructor(goals: GoalList, name: string){
		let found = false;
		let index = 0;
		for (const n of goals.getGoalList){
			if (n.getName === name.trim()){
				found = true;
				break;
			}
			index = index + 1;
		}

		if (found === false){
			throw new Error("goal name not found");
		}

		const goal = goals.getGoalList[index];

		//percentage may not be over 100
		let percentage = (goal.getSaved / goal.getTarget) * 100;
		if (percentage >= 100) {
			percentage = 100;
		}

		this.name = name;
		this.saved = goal.getSaved;
		this.target = goal.getTarget;
		this.percent = percentage;
	}

	public get getName() { return this.name; }
	public get getSaved() { return this.saved; }
	public get getTarget() { return this.target; }
	public get getPercent() { return this.percent; }
};

export type ProgressBar = {
	name: string;
	fillPercent: number;
	achieved: boolean;
	label: string;
};

export function toProgressBar(p: Progress): ProgressBar {
	const achieved = p.getSaved >= p.getTarget;
	let fillPercent: number;
	if (achieved || p.getPercent > 100) {
		fillPercent = 100;
	} else if (p.getPercent < 0) {
		fillPercent = 0;
	} else {
		fillPercent = p.getPercent;
	}	//the tiny offset stops values such as 28.999999999999996 from showing as 28%
	const shown = Math.min(99, Math.floor(fillPercent + 1e-9));

	return { name: p.getName, fillPercent, achieved, label: achieved ? "Goal Achieved!" : `${shown}%` };
}

export type FieldErrors = {
	name?: string;
	target?: string;
	deadline?: string;
	amount?: string;
};

//Fields for the contribution form
export type Field = "name" | "target" | "deadline" | "amount";

/**
 * which form field an error message belongs next to
 *
 * @param error an error message returned by add or contribute
 * @returns the invalid field, or undefined if the message is not about a field
 */
export function errorField(error: string): Field | undefined {
	if (error === "name is invalid" || error === "goal name already exists" || error === "goal name not found") {
		return "name";
	}
	if (error === "target is invalid") {
		return "target";
	}
	if (error === "invalid date") {
		return "deadline";
	}
	if (error === "invalid contribution") {
		return "amount";
	}
	return undefined;
}