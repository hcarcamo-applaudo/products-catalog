# Project Standards
- Document all user prompts in /ai/prompts/ in md files
- Document plans in `/ai/plans`. Keep the [delivery plan](../ai/plans/plan.md) up to date using the [write-specs-and-tasks skill](skills/write-specs-and-tasks/SKILL.md).
- Keep Backend development at /backend
- Keep Frontend development at /frontend
- Keep ADRs at /ADRs for frontend and backend


# Guidelines
- Use vertical development instead of horizontal development. It means to develop features instead of layers. Example: develop products CRUD instead of all repository layer, develop get all categories feature instead of all end-points layer, etc.
- Create a commit using conventional-commit skill for each meaningfull change change. Examples: create database connection, validate incoming data for create product, resolve not retriving data bug and add validation to environment variables with zod.
- Describe the project scope, general functionality and guideline to run both projects at /README.md

# Process 
- Analize the users requeriment/task/spec 
- Ask to the user for any clarification you need
- Delegate a subagent to implement a specific change. Work each spec in a different branch folling feat/spec-XXX
- After implementation, verify that the implementation completes the acceptance criteria for the task
- After each task, run test coverage.
- Then update the task/spec state in the spec and plan. 


# Backend standars
1. Min coverage 90%
2. Keep layer architecture and its responsabilities:
    a.  Controller layer handles request/and responses only, no business logic. 
    b. Service layer handles business logic and it must contain code from repository layer.
    c. repository layer handles all database configuration and comunication. 
3.  The database queries the selects the used data only.
4. All incoming data (end-poins data, headers, env-variables) must be validated with class-validator. 

# Frontend standars
1. Min coverage 90%
2. Use css modules
3. Keep a component per file.
4. Use Client side rendering to deliver content
5. 

