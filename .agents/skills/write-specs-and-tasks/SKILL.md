---
name: write-specs-and-tasks
description: Write or update cross-technology user-story specs, break them into backend or frontend tasks, and keep the delivery plan in sync with dependencies and statuses.
---

# Write Specs and Tasks

Use this skill when creating or revising a user story, breaking a story into implementation tasks, or changing the status or dependencies of a spec or task. Update the [delivery plan](../../../ai/plans/plan.md) in the same change.

## Write the spec

1. Read the plan and related specs first. Reuse an existing spec if it already covers the same user outcome.
2. Write exactly one user story per spec in `ai/specs/SPEC-NNN.md`, using the next unused ID. Keep IDs stable when titles change.
3. Use this structure:
   - **Title:** `SPEC-NNN: <user outcome>`
   - **User story:** As a `<role>`, I want `<capability>` so that `<benefit>`.
   - **Acceptance criteria:** Number observable, testable outcomes (`AC-1`, `AC-2`, and so on). Include relevant error or edge cases.
   - **Tasks:** Link to one or more task files. Together, the tasks must cover every acceptance criterion.
4. Describe what the user needs, not which framework, endpoint, component, or database will deliver it. A spec may need both areas or only one; do not create tasks for areas that have no work. Clarify missing requirements instead of inventing them.

## Write the tasks

1. Create each task in `ai/tasks/TASK-NNN.md`, using the next unused task ID. Each task belongs to exactly one spec and one area: `Backend` or `Frontend`. If work crosses both areas, split it into separate tasks.
2. Use this structure:
   - **Title:** `TASK-NNN: <deliverable>`
   - **Spec:** Link to the owning spec and list the acceptance criteria this task supports.
   - **Area:** `Backend` or `Frontend`.
   - **Scope:** Describe what to implement in this area, including relevant contracts or handoffs.
   - **Verification:** Describe what to check and the expected result.
3. Record prerequisites in the plan. For example, if frontend integration cannot start until a backend contract is available, put the backend task ID in the frontend task's **Depends on** column. Do not add a dependency just because tasks share a spec.

## Keep the plan current

- Add a linked row for every new spec and task in the same change as the corresponding files. Update the rows and links whenever the scope, dependencies, or status change. Use the plan as the only source of truth for dependencies and statuses.
- In **Depends on**, link to prerequisite IDs, not downstream work. Spec rows list prerequisite specs; task rows list prerequisite tasks, including tasks from other specs if needed. Use `None` when there is no prerequisite. The **Spec** column identifies ownership, not a dependency.
- Start new work as `Not started` unless its actual status is known. Mark work `In progress` when it starts, `Blocked` when it cannot proceed (record why), and `Done` only after verification. A spec is `Done` only when all its tasks are `Done` and its acceptance criteria are verified. If a spec has started and some work can still proceed, keep it `In progress` even if one of its tasks is blocked.
- Before finishing, check that every spec has at least one task, each task is linked from its owning spec and the plan, every prerequisite exists, and no dependency chain loops back to itself.