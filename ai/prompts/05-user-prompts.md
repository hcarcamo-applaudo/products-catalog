# Registro de prompts del usuario

Se conservan el idioma y la redacción originales. Las rutas de archivos del repositorio se enlazan de forma relativa.

## Preparación

1. «list my skills»
2. [Solicitud de una skill para escribir specs, tareas y el plan](01-create-specs-and-task-skill.md).

## Refinamiento

1. «Develop the following prompt:» — [project-refinement.md](02-project-refinement.md), con el enunciado `PruebaTecnica_Productos_UPC.pdf` como adjunto externo.
2. «Detengamos el refinamiento»
3. «Considerando la solucion propuesta siguiente:» — [proposed-solution-and-refinement.md](03-proposed-solution-and-refinement.md) — «continuemos con el refinamiento.»
4. «Una sesión activa por usuario: iniciar otra revoca la anterior»
5. «commit changes using conventional commits»

## Desarrollo

1. [04-develop-spec-01.md](04-develop-spec-01.md)
2. «use exact package versions»
3. «Use .env and .env.example instead of pasting the credentials»
4. «merge a develop»
5. «Continue spec 02»
6. «Generate migrations with pnpm migration:gen to leave automatic generation to Typeorm»

## Verificación y refactor de Next.js

1. «Verify that the developed code complains with NextJS Skill» — [instrucciones del proyecto](../../.agents/ai-instructions.md).
2. «Apply these refactors and update the /ai/readme.md with user promps» — [registro de uso de IA](../README.md).
3. «add localhost to allowed origins»
4. «continua con la siguiente task» — [TASK-008](../tasks/TASK-008.md).
5. «continua con la task-009» — [TASK-009](../tasks/TASK-009.md).

## Refactor del backend

> refactors a backend:
> - en cada modulo crea las subcarpetas dtos, entities, repositories, services, controllers, providers, constants, guards. Solo si el modulo cuenta con alguo de estos.

> Backend:
> - Add NotFoundExceptionFilter for EntityNotFoundError from typeORM
> - Add Swagger documentation for all end-points
> - Move type Role to constants directory
> - Split dto classes in single files. Keep it inside the same file when they are included in another class an they are not exported.
> - Add Error messages to each end-point.
> - move catalog-csv.ts and import-cli to an utils directory inside catalog.

> More Backend refacts:
> - Use class-transformer to exclude not defined properties in clases  with @Exclude decorator. And @Expose in each property to map to incoming data.

Para las propiedades no declaradas, el usuario eligió «strip»: descartarlas y validar solo las propiedades expuestas.

> Create two modules from catalog:
> - products: hanldes requests for products
> - categories: handles requests for categories and subcategories

## Documentación de entrega

1. «actualiza el README.md» — [registro de uso de IA](../README.md).
