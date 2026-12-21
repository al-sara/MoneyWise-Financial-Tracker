# MoneyWise API
 
MoneyWise tracks savings goals. A goal has a name, a target amount, a deadline, and an amount saved so far. This document describes what a client sends to the service and what it gets back. It does not describe how the service is built.
 
## Conventions
 
* Every failure response has the body `{ error: string }`. The message in `error` is meant for a person to read.
* Status codes: `2xx` is success, `4xx` means the request was refused and the client can change it and try again, `5xx` means the server failed.
* Money amounts are plain numbers in dollars.
* The service saves every change to disk before it responds, and reloads everything when it starts. Users don't need save or load anything itself.

### The goal object
 
Most responses contain goals in this shape:
 
```
{ name: string, target: number, saved: number, deadline: string, percent: number }
```
 
* `name`: the goal's name, with surrounding spaces removed.
* `target`: the amount to save, greater than 0.
* `saved`: the total contributed so far, 0 or more. It can be more than `target`.
* `deadline`: the date to reach the target by, as an ISO 8601 UTC timestamp.
* `percent`: `saved` as a percentage of `target`, never more than `100`.
### Errors that any endpoint can return
 
* `404` `{ error: "no route matches <path>" }` when the method and path match none of the endpoints
* `400` `{ error: <message> }` when a request body is not valid JSON.
* `500` `{ error: "could not write <file>: <reason>" }` when the service changed a goal but could not save it to disk. This only applies to the 
* `409` `{ error: "goal name already exists" }` when a goal already has that name.
endpoints that change goals: `POST /goals`, `DELETE /goals/:name` and `POST /goals/:name/contributions`.