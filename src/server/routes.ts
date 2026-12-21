import { fail, HttpRequest, HttpResponse, respond } from "./framework/router";
import { AppService, saveService } from "./service";
import { Progress } from "../goal";
import { getHealth } from "../../project_s5i9d/src/server/routes";
import { Route } from "./framework/router";

// story 1 
//STORY 8 - front-end form when adding a new goal
export async function postGoal(request: HttpRequest, service: AppService): Promise<HttpResponse> {
    
    const body = request.body;
    //check that the shape is correct
    if (
        typeof body !== "object" ||
        body === null ||
        !("name" in body) ||
        typeof body.name !== "string" ||
        !("target" in body) ||
        typeof body.target !== "number" ||
        !("deadline" in body) ||
        typeof body.deadline !== "string"
    ) {
		return fail(400, "body must be { name: string, target: number, deadline: string }");
	}

    //try to add the goal
    try {
        service.goals.addGoal(body.name, body.target, new Date(body.deadline));
    } catch (error) {
        return fail(409, error instanceof Error ? error.message : "goal refused");
    }

    //save the service and ensure it follows through
    const saved = await saveService(service);
    if (!saved.ok) {
		return fail(500, saved.error);
	}

    //return/post the goal
    const goal = service.goals.getGoals()[service.goals.getGoals().length - 1];
	return respond(201, {
		name: goal.getName,
		target: goal.getTarget,
		saved: goal.getSaved,
		deadline: goal.getDeadline.toISOString(),
		percent: new Progress(service.goals, goal.getName).getPercent,
	});
}

export async function deleteGoal(request: HttpRequest, service: AppService): Promise<HttpResponse> {
    //find the goal
    const goal = service.goals.getGoals().find((g) => g.getName === request.params.name.trim());
   	if (goal === undefined) {
		return fail(404, "no goal named '" + request.params.name + "'");
	}

	const view = {
		name: goal.getName,
		target: goal.getTarget,
		saved: goal.getSaved,
		deadline: goal.getDeadline.toISOString(),
		percent: new Progress(service.goals, goal.getName).getPercent,
	}

	try {
		service.goals.complete(goal.getName);
	} catch (error) {
		return fail(409, error instanceof Error ? error.message : "goal refused");
	}

    //save the service and ensure it follows through
    const saved = await saveService(service);
    if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, view);
}

//STORY 8: used with the contribution form in front-end
export async function postContribution(request: HttpRequest, service: AppService): Promise<HttpResponse> {
    //find the goal
    const goal = service.goals.getGoals().find((g) => g.getName === request.params.name.trim());
	if (goal === undefined) {
		return fail(404, "no goal named '" + request.params.name + "'");
	}

	const body = request.body;
	if (typeof body !== "object" || body === null || !("amount" in body) || typeof body.amount !== "number") {
		return fail(400, "body must be { amount: number }");
	}

	try {
		goal.contribute(body.amount);
	} catch (error) {
		return fail(409, error instanceof Error ? error.message : "contribution refused");
	}

    const saved = await saveService(service);
    if (!saved.ok) {
		return fail(500, saved.error);
	}

	return respond(200, {
		name: goal.getName,
		target: goal.getTarget,
		saved: goal.getSaved,
		deadline: goal.getDeadline.toISOString(),
		percent: new Progress(service.goals, goal.getName).getPercent,
	});
}

// STORY 3: view progress on all my goals
	//STORY 7: used for the progress bar in frontend
 
export function getGoals(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(
		200,
		service.goals.getGoals().map((goal) => ({
			name: goal.getName,
			target: goal.getTarget,
			saved: goal.getSaved,
			deadline: goal.getDeadline.toISOString(),
			percent: new Progress(service.goals, goal.getName).getPercent,
		})),
	);
}
 
export function getProgress(request: HttpRequest, service: AppService): HttpResponse {
    //find the goal
    const goal = service.goals.getGoals().find((g) => g.getName === request.params.name.trim());
	if (goal === undefined) {
		return fail(404, "no goal named '" + request.params.name + "'");
	}
	return respond(200, {
		name: goal.getName,
		target: goal.getTarget,
		saved: goal.getSaved,
		deadline: goal.getDeadline.toISOString(),
		percent: new Progress(service.goals, goal.getName).getPercent,
	});
}
export function getMonthlyNeed(request: HttpRequest, service: AppService): HttpResponse {
    //find the goal
    const goal = service.goals.getGoals().find((g) => g.getName === request.params.name.trim());
	if (goal === undefined) {
		return fail(404, "no goal named '" + request.params.name + "'");
	}

	// asOf is today unless the request sends one
	let asOf = new Date();
	if (request.query.asOf !== undefined) {
		asOf = new Date(request.query.asOf);
		if (Number.isNaN(asOf.getTime())) {
			return fail(400, "asOf must be a date, got '" + request.query.asOf + "'");
		}
	}

	try {
		return respond(200, { name: goal.getName, monthlyNeed: goal.monthlyNeed(asOf) });
	} catch (error) {
		return fail(409, error instanceof Error ? error.message : "monthly need refused");
	}
}

export function getRanking(request: HttpRequest, service: AppService): HttpResponse {
	// asOf is today unless the request sends one
	let asOf = new Date();
	if (request.query.asOf !== undefined) {
		asOf = new Date(request.query.asOf);
		if (Number.isNaN(asOf.getTime())) {
			return fail(400, "asOf must be a date, got '" + request.query.asOf + "'");
		}
	}

	return respond(
		200,
		service.goals.rankGoals(asOf).map((g) => ({
			name: g.getName,
			target: g.getTarget,
			saved: g.getSaved,
			deadline: g.getDeadline.toISOString(),
			percent: new Progress(service.goals, g.getName).getPercent,
			monthlyNeed: g.monthlyNeed(asOf),
		})),
	);
}


export const routes: Route<AppService>[] = [
	{ method: "GET", pattern: "/health", handler: getHealth },
	{ method: "POST", pattern: "/goals", handler: postGoal },
	{ method: "GET", pattern: "/goals", handler: getGoals },
	{ method: "DELETE", pattern: "/goals/:name", handler: deleteGoal },
	{ method: "POST", pattern: "/goals/:name/contributions", handler: postContribution },
	{ method: "GET", pattern: "/goals/:name/progress", handler: getProgress },
	{ method: "GET", pattern: "/goals/:name/monthly-need", handler: getMonthlyNeed },
	{ method: "GET", pattern: "/ranking", handler: getRanking },
];