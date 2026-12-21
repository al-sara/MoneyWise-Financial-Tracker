# MoneyWise
Save more, stress less

## What is MoneyWise?

MoneyWise is a savings goal planner that keeps all of your financial goals in one place, allowing you to achieve them. You add each goal with a target amount, and a deadline then record contributions as you make them. For every goal, MoneyWise calculates the monthly contribution you need to reach your target by the deadline, and a dashboard shows your progress at a glance.

MoneyWise is for Canadian adults who are juggling more than one savings goal, such as a trip, a laptop, or an emergency fund. Whether you are a student with a part-time job or an established professional, tracking several goals with spreadsheets and mental math is time-consuming and unreliable. MoneyWise makes it clear which goals are on track and which are falling behind, so you can decide where your next dollar should go.

## User Interview

I interviewed a fellow student who is graduating within the next two years. They work a part-time job consistently and are saving toward several goals at once, including a big vacation after graduation and tuition for the remainder of university. Saving is non-negotiable for them, but their current process is messy, unreliable, time-consuming, and frustrating. They track contributions in Excel and perform calculations on pen and paper. Because everything is scattered, they believe they have not been maximizing their savings.

After this interview, I changed some of my app's features. First, I added a visual dashboard showing progress toward each goal, so users can understand where they stand at a glance and saving becomes a source of peace of mind rather than frustration. Second, I designed MoneyWise to track multiple savings goals at once instead of a single goal, since my interviewee, like many users, is working toward several objectives simultaneously. 

## User Stories

### Story 1: Add and complete a savings goal

#### Statement
> As a student, I want to add a goal with a target amount and a deadline and remove it once I have achieved it, so that I can plan for my tuition deadlines and keep my list focused on what is left to save for.

#### Success Criteria
* Given I have no goals, when I add "Fall Tuition" with target $3000 and deadline 2027-09-01, then my goal list contains exactly one goal, "Fall Tuition", with $0 saved.
* Given a goal "Fall Tuition" exists, when I add "Spring Tuition" with target $4000 and deadline 2028-01-01, then my list contains both goals.
* Given a goal "Fall Tuition" with target $3000 and $3000 saved, when I mark it completed, then it is removed from my goal list and my other goals are unchanged.

#### Error Criteria
* Given a goal "Grad Trip" exists, when I add another goal named "Grad Trip", then the operation reports an error outcome and the list is unchanged.
* Given any list, when I add a goal with a target of $0 or less, then the operation reports an error outcome and the list is unchanged.
* Given any list, when I add a goal with an empty name, then the operation reports an error outcome and the list is unchanged.
* Given a goal "Fall Tuition" with target $3000 and $2000 saved, when I mark it completed, then the operation reports an error outcome and the list is unchanged.
* Given no goal named "Vacation", when I mark "Vacation" completed, then the operation reports an error outcome and the list is unchanged.

### Story 2: Record a contribution

#### Statement
> As a parent, I want to record each amount I set aside toward a goal, so that I always know how much I have saved for my children's future.

#### Success Criteria
* Given a goal "Kids' Education Fund" with $500 saved, when I record a $200 contribution, then its saved amount is $700.
* Given a goal with $0 saved, when I record two contributions of $50 and $75, then its saved amount is $125.
* Given a goal with target $1000 and $900 saved, when I record a $200 contribution, then its saved amount is $1100 and the goal counts as fully funded.

#### Error Criteria
* Given any goal, when I record a contribution of $0 or less, then the operation reports an error outcome and the saved amount is unchanged.

### Story 3: View progress on all my goals

#### Statement
> As a saver with several goals, I want to see every goal with how much I have saved and what percentage of the target that is, so that I can tell where I stand at a glance.

#### Success Criteria
* Given a goal with target $2000 and $500 saved, when I view my goals, then it shows $500 saved of $2000 and 25% progress.
* Given a goal with saved amount equal to or above its target, when I view my goals, then it shows 100% progress.
* Given I have no goals, when I view my goals, then I get an empty list.

#### Error Criteria
* Given no goal named "House", when I ask for the progress of "House", then the operation reports an error outcome.

### Story 4: Decide where my next dollar should go

#### Statement
> As a young adult saving for a house and a wedding, I want to see the monthly contribution each goal needs and have my goals ranked by that amount, so that I know which goal to prioritize.

#### Success Criteria
* Given a goal with target $3000, $600 saved, and deadline 2027-09-01, when I ask for its required monthly contribution as of 2027-01-01, then the result is $300 (remaining $2400 over 8 months).
* Given a goal that is already fully funded, when I ask for its required monthly contribution, then the result is $0.
* Given a "House" goal needing $500/month and a "Wedding" goal needing $200/month, when I rank my goals as of the same date, then "House" comes first.
* Given two goals needing the same monthly amount, when I rank my goals, then the one with the earlier deadline comes first.
* Given I have no goals, when I rank them, then I get an empty list.

#### Error Criteria
* Given a goal with deadline 2027-09-01 that is not fully funded, when I ask for its required monthly contribution as of 2027-10-01, then the operation reports an error outcome, because the deadline has passed.

### Story 5: Save state

#### Statement
> As a student with a part-time job, I want my goals and contributions to be saved automatically as I make changes, so that I never lose my progress if MoneyWise closes unexpectedly.

#### Success Criteria
* Given I have a goal "Fall Tuition" with $500 saved, when I record a $200 contribution, then within a few seconds the saved "Fall Tuition" shows $700 saved, along with its target and deadline.
* Given I have no goals, when my data is saved, then the version contains an empty list of goals.

#### Error Criteria
* Given the save version cannot be written, when MoneyWise tries to save, then the operation reports an error outcome and the goals in my list are unchanged.

### Story 6: Load and Restore state

#### Statement
> As a saver with several goals, I want my goals to be restored exactly as I left them when I reopen MoneyWise, so that I can pick up where I stopped instead of re-entering everything.

#### Success Criteria
* Given a saved version with a goal "Investment" with 20% of my target achieved, and deadline 2027-09-01, when I open MoneyWise, then my goal list contains that goal with the same target, deadline, and saved amount, and it shows 20% progress.
* Given no saved version exists, when I open MoneyWise for the first time, then I start with an empty goal list.

#### Error Criteria
* Given a saved version that is unreadable or contains invalid goals (i.e. duplicate names or a non-positive target), when I open MoneyWise, then the operation reports an error outcome and no goals are loaded.

### Story 7: User-friendly dashboard interface

#### Statement
> As a non-mathematic student juggling many goals, I want each goal shown as a progress bar on the dashboard page so that I can see where I stand without doing any calculations.

#### Success Criteria
* Given a goal with target $1000 and $250 saved, when I view the dashboard, there is a progress bar 25% filled in.
* Given a goal I have achieved or passed, when I open the dashboard, the progress bar is full and has a "Goal Achieved!" label.

#### Error Criteria
* Given a goal with a $1000 target, and $1200 saved, then the progress bar is filled to 100% and does not flood past the bar's limit.

### Story 8: Have a form to update a goal and a form to add a goal

#### Statement
> As a parent with many goals and different target allocations, I want to add goals and record contributions through forms that update the dashboard.

#### Success Criteria
* Given I am on the dashboard, when I submit the "Add Goal" form with "Laptop", target $1500 and deadline 2027-09-27, then a "Laptop" goal appears with $0 saved.
* Given a "Laptop" goal with $0 saved, when I submit the "Contribute" form, contributing $300, the progress bar fills up 20%.

#### Error Criteria
* Given I am on the "Add Goal" form, when I submit it with an empty/duplicate name or a non-positive target, then an error message appears next to the invalid field, and no goal is added.
* Given I am on the "Contribute" form, when I submit it with an empty name or a non-positive contribution, then an error message appears next to the invalid field, and no goal is changed.

### Final Design
#### Overview
MoneyWise is a financial tracking application that allows users to create savings goals, record contributions, track progress, claculate monthly savings requirements, and rank goals based on their monthly savings needs

#### Main Classes and Methods
The **Goal Class** represents an individual financial goal. It stores the name, target, savings, and deadline privately. 
* constructor( ) - creates a goal and validates input.
* contribute( ) - validates contribution and updates cumulative amount saved.
* monthlyNeed( ) - calculates the amount that must be saved monthly in order to achieve the goal by its deadline.
* getters - since attributes are private, getters allow other functions and classes to retrieve information.

The **GoalList Class** manages the collection of financial goals and ensures that there are no duplicates.
* addGoal( ) - creates and adds a valid and unique goal.
* complete( ) - removes a goal from the list once its savings target is achieved.
* getGoals( ) - returns a copy of the current list of goals.
* rankGoals( ) - ranks goals according to their monthly savings requirements.

The **Progress Class** represents the savings progress of an individual goal. It stores the goal's name, saved amount, target, and percentage of completion.
* constructor( ) - retrieves the goal from a GoalList and calculates its percentage of completion, without allowing the percentage to exceed 100%.

#### Strengths 
* Error-handling and invariant preservations: The app has clear errors for handling errors and all error criteria through the user stories are handled. The Goal contructor prevents invalid goals from being created and the contribute() method rejects invalid contributions, leaving existing goals and lists unchanged. GoalList prevents duplicate goals from being added and incomplete goals from being removed through the complete() method. This is significant to the functionality aspect of MoneyWise.
* Financial Calculation Logic: Financial calculations (i.e. monthly savings required) are implemented within the Goal class through the monthlyNeed() method. The GoalList class reuses this method when ranking goals, rather than duplicating the calculation. This makes the logic easier to maintain, as any formula changes are only implemented in one place. Future functionalities such as projections can reuse the existing method without having to reimplement the calculation. 

#### Weaknesses: 
* Dashboard Class: The dashboard class currently handles too much. It manages the goal cards, the forms (add and contribute), monthly savings calculations, rankings, and error messages. This makes it difficult to maintain, and adding additional functionalities as the app grows will become increasingly difficult. This can be improved by separating the Dashboard into smaller classes (a class for 1-2 of the functionalities listed above). Each class would manage its own elements and interactions, making it easier to add and modify features without affecting other parts.
* Modifying Contributions: The current design of the Goal class only tracks the cumulative amount contributed towards a goal. It does not maintain a history of individual contributions. This makes it difficult to implement functionalities such as undoing a contribution, correcting an incorrect contribution, or viewing past contributions. This can be improved by creating a separate Contribution class and keeping a log of historical contributions by amount and date. As a result, individual contributions can be modified or removed while recalculating the total savings. 

### Demo Video
https://youtu.be/79W5MSghx_8?si=K5Fg02lzzGaTKMY6