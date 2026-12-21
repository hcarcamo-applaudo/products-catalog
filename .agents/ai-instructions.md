# Project Standards
- Document all user prompts in /ai/prompts/ in md files
- Document the defined plans in /ai/prompts in md files
- Keep Backend development at /backend
- Keep Frontend development at /frontend
- Keep ADRs at /ADRs for frontend and backend


# Guidelines
- Use vertical development instead of horizontal development. It means to develop features instead of layers. Example: develop products CRUD instead of all repository layer, develop get all categories feature instead of all end-points layer, etc.
- Create a commit using conventional-commit skill for each meaningfull change change. Examples: create database connection, validate incoming data for create product, resolve not retriving data bug and add validation to environment variables with zod.