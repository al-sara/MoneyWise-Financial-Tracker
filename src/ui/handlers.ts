import {
	getGoals,
	addGoal,
	addContribution,
	completeGoal,
	getMonthlyNeed,
	getRanking,
} from "../client/api";
import type { FetchLike, Goal } from "../client/api";
import {
	goalCard,
	goalOptions,
	monthlyNeedLabel,
	rankingLabel,
	errorField,
	errorText,
	toDateText,
} from "../view/goals";

/** Finds a required HTML element or throws an error if it is missing. */
function requireElement<T extends HTMLElement>(document: Document, selector: string): T {
	const element = document.querySelector<T>(selector);
	if (element === null) {
		throw new Error("the page has no element matching " + selector);
	}
	return element;
}

/** Creates an HTML element containing text. */
function textElement(document: Document, tag: string, text: string): HTMLElement {
	const element = document.createElement(tag);
	element.textContent = text;
	return element;
}

/**
 * Owns the dashboard's elements and connects them to the API and view functions.
 * Invariant: all required page elements exist.
 */
export class Dashboard {
	private readonly document: Document;
	private readonly fetchLike: FetchLike;

	// Add Goal form
	private readonly addForm: HTMLFormElement;
	private readonly name: HTMLInputElement;
	private readonly target: HTMLInputElement;
	private readonly deadline: HTMLInputElement;

	// Contribution form
	private readonly contributionForm: HTMLFormElement;
	private readonly goalPicker: HTMLSelectElement;
	private readonly amount: HTMLInputElement;

	// Dashboard and planning
	private readonly goalList: HTMLElement;
	private readonly message: HTMLElement;
	private readonly monthlyPicker: HTMLSelectElement;
	private readonly asOf: HTMLInputElement;
	private readonly monthlyButton: HTMLButtonElement;
	private readonly monthlyResult: HTMLElement;
	private readonly rankingButton: HTMLButtonElement;
	private readonly rankingList: HTMLElement;

	// Form errors
	private readonly nameError: HTMLElement;
	private readonly targetError: HTMLElement;
	private readonly deadlineError: HTMLElement;
	private readonly pickerError: HTMLElement;
	private readonly amountError: HTMLElement;

	/** Finds and stores the page's elements without making requests. */
		//initializes dashboard by connecting it to the existing HTML elements
	public constructor(document: Document, fetchLike: FetchLike) {
		this.document = document; //the webpage
		this.fetchLike = fetchLike;

		this.addForm = requireElement<HTMLFormElement>(document, "#add-form");
		this.name = requireElement<HTMLInputElement>(document, "#goal-name");
		this.target = requireElement<HTMLInputElement>(document, "#goal-target");
		this.deadline = requireElement<HTMLInputElement>(document, "#goal-deadline");

		this.contributionForm = requireElement<HTMLFormElement>(document, "#contribution-form");
		this.goalPicker = requireElement<HTMLSelectElement>(document, "#goal-picker");
		this.amount = requireElement<HTMLInputElement>(document, "#amount");

		this.goalList = requireElement(document, "#goal-list");
		this.message = requireElement(document, "#message");
		this.monthlyPicker = requireElement<HTMLSelectElement>(document, "#monthly-picker");
		this.asOf = requireElement<HTMLInputElement>(document, "#as-of");
		this.monthlyButton = requireElement<HTMLButtonElement>(document, "#monthly-button");
		this.monthlyResult = requireElement(document, "#monthly-result");
		this.rankingButton = requireElement<HTMLButtonElement>(document, "#ranking-button");
		this.rankingList = requireElement(document, "#ranking-list");

		this.nameError = requireElement(document, "#name-error");
		this.targetError = requireElement(document, "#target-error");
		this.deadlineError = requireElement(document, "#deadline-error");
		this.pickerError = requireElement(document, "#picker-error");
		this.amountError = requireElement(document, "#amount-error");
	}

	/** Connects the controls, sets today's date and loads the goals. */
	public async start(): Promise<void> {
		this.asOf.value = toDateText(new Date());

		//when you click / submit, the event occurs
		
		this.addForm.addEventListener("submit", async (event) => {
			event.preventDefault(); //prevents browser from performing default action for event
			await this.handleAddGoal();
		});

		this.contributionForm.addEventListener("submit", async (event) => {
			event.preventDefault();
			await this.handleContribution();
		});

		this.monthlyButton.addEventListener("click", async () => {
			await this.showMonthlyNeed();
		});

		this.rankingButton.addEventListener("click", async () => {
			await this.showRanking();
		});

		this.asOf.addEventListener("change", () => this.clearCalculations());
		this.monthlyPicker.addEventListener("change", () => {
			this.monthlyResult.textContent = "";
		});

		await this.showGoals();
	}

	/** Loads goals, redraws the dashboard and updates the pickers. */
	public async showGoals(): Promise<void> {
		const result = await getGoals(this.fetchLike);

		if (!result.ok) {
			this.message.textContent = errorText(result.error);
			return;
		}

		this.goalList.replaceChildren(); //replaces existing goals with updated ones

		for (const goal of result.value) {
			this.showGoalCard(goal);
		}

		if (result.value.length === 0) {
			this.goalList.textContent = "You have no savings goals yet. Add a goal to get started!";
		}

		//create a dropdown menu with the required information
		fillPicker(this.goalPicker, result.value);
		fillPicker(this.monthlyPicker, result.value);
		this.clearCalculations();
	}

	/** Displays one goal with its progress bar and completion button. */
	private showGoalCard(goal: Goal): void {
		//convert goal's data into values for dashboard
		const card = goalCard(goal);
		//container to hold all elements of a goal
		const container = this.document.createElement("article");
		//css class that styles the goal card
		container.classList.add("goal-card");
		container.classList.toggle("achieved", card.achieved);

		//text elements that display the goal's information
		const name = textElement(this.document, "h3", card.name);
		const amounts = textElement(this.document, "p", card.amounts);
		const deadline = textElement(this.document, "p", card.deadline);
		const label = textElement(this.document, "p", card.label);
		label.classList.add("progress-label");

		//progress element with the fill percentage
		const progress = this.document.createElement("progress");
		progress.max = 100;
		progress.value = card.fillPercent;

		const completeButton = this.document.createElement("button");
		completeButton.type = "button";
		completeButton.textContent = "Complete Goal";
		completeButton.addEventListener("click", async () => {
			await this.handleCompleteGoal(goal.name);
		});

		//add all elements to the goal card
		container.append(name, amounts, progress, label, deadline, completeButton);
		//add full goal to the dashboard
		this.goalList.appendChild(container);
	}

	/** Validates and submits a new goal, then refreshes the dashboard. */
	private async handleAddGoal(): Promise<void> {
		//clear previous errors
		this.clearErrors();

		//retrieve input from form
		const name = this.name.value.trim();
		const target = Number(this.target.value);
		const deadline = this.deadline.value;

		//error validation
		if (name === "") {
			return this.showError("name is invalid", "add");
		}
		if (!Number.isFinite(target) || target <= 0) {
			return this.showError("target is invalid", "add");
		}
		if (deadline === "") {
			return this.showError("date is invalid", "add");
		}

		//add goal or show error
		const result = await addGoal(this.fetchLike, name, target, deadline);

		if (!result.ok) {
			return this.showError(result.error, "add");
		}

		//reset form and confirm addition of goal
		this.addForm.reset();
		this.message.textContent = result.value.name + " was added successfully.";
		await this.showGoals();
	}

	/** Validates and records a contribution, then refreshes the dashboard. */
	private async handleContribution(): Promise<void> {
		this.clearErrors();

		const name = this.goalPicker.value;
		const amount = Number(this.amount.value);

		if (name === "") {
			this.pickerError.textContent = "Choose a goal.";
			return;
		}
		if (!Number.isFinite(amount) || amount <= 0) {
			return this.showError("invalid contribution", "contribution");
		}

		const result = await addContribution(this.fetchLike, name, amount);

		if (!result.ok) {
			return this.showError(result.error, "contribution");
		}

		this.contributionForm.reset();
		this.message.textContent = "Contribution added to " + result.value.name + ".";
		await this.showGoals();
	}

	/** Completes a fully funded goal or displays an error. */
	private async handleCompleteGoal(name: string): Promise<void> {
		this.clearErrors();
		const result = await completeGoal(this.fetchLike, name);

		if (!result.ok) {
			this.message.textContent = errorText(result.error);
			return;
		}

		this.message.textContent = result.value.name + " has been completed!";
		await this.showGoals();
	}

	/** Displays the monthly savings required for the selected goal and date. */
	private async showMonthlyNeed(): Promise<void> {
		this.monthlyResult.textContent = "";

		const name = this.monthlyPicker.value;
		const asOf = this.asOf.value;

		if (name === "" || asOf === "") {
			this.monthlyResult.textContent =
				name === "" ? "Choose a goal." : "Choose a starting date.";
			return;
		}

		const result = await getMonthlyNeed(this.fetchLike, name, asOf);

		if (result.ok) {
			this.monthlyResult.textContent =
				result.value.name + ": " + monthlyNeedLabel(result.value.monthlyNeed);
		} else {
			this.monthlyResult.textContent = errorText(result.error);
		}	
	}

	/** Displays the goals in the ranking order returned by the service. */
		//"li": list item
	private async showRanking(): Promise<void> {
		this.rankingList.replaceChildren();
		const asOf = this.asOf.value;

		if (asOf === "") {
			this.rankingList.append(textElement(this.document, "li", "Choose a starting date."));
			return;
		}

		const result = await getRanking(this.fetchLike, asOf);

		if (!result.ok) {
			this.rankingList.append(textElement(this.document, "li", errorText(result.error)));
			return;
		}

		if (result.value.length === 0) {
			this.rankingList.append(textElement(this.document, "li", "There are no eligible goals to rank."));
			return;
		}

		for (const goal of result.value) {
			this.rankingList.append(textElement(this.document, "li", rankingLabel(goal)));
		}
	}

	/** Displays an error beside its associated field or in the general message. */
	private showError(error: string, form: "add" | "contribution"): void {
		const field = errorField(error);
		let element = this.message;

		if (form === "add") {
			if (field === "name") {
				element = this.nameError;
			} else if (field === "target") {
				element = this.targetError;
			} else if (field === "deadline") {
				element = this.deadlineError;
			}
		} else {
			if (field === "name") {
				element = this.pickerError;
			} else if (field === "amount") {
				element = this.amountError;
			}
		}

		element.textContent = errorText(error);
	}

	/** Clears all previous form errors and messages. */
	private clearErrors(): void {
		const elements = [
			this.nameError, this.targetError, this.deadlineError,
			this.pickerError, this.amountError, this.message,
		];

		for (const element of elements) {
			element.textContent = "";
		}
	}

	/** Removes outdated monthly savings and ranking results. */
	private clearCalculations(): void {
		this.monthlyResult.textContent = "";
		this.rankingList.replaceChildren();
	}
}

/** Updates a goal picker while preserving its previous selection if possible. */
export function fillPicker(picker: HTMLSelectElement, goals: Goal[]): void {
	const previous = picker.value;
	picker.replaceChildren();

	for (const option of goalOptions(goals)) {
		const element = picker.ownerDocument.createElement("option");
		element.value = option.value;
		element.textContent = option.label;
		picker.appendChild(element);
	}

	if (goals.some((goal) => goal.name === previous)) {
		picker.value = previous;
	}
}

/* GENAI DISCLOSURE: this file contains code generated by ChatGPT on 2026-11-29. */