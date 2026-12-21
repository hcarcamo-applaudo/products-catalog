# Uso de IA

Se usó GitHub Copilot en VS Code para contrastar la prueba técnica con el repositorio y el CSV, separar las historias y preparar su refinamiento. El [prompt utilizado](prompts/project-refinement.md) y el [plan de entrega](plans/plan.md) registran el proceso y las decisiones pendientes.

- Se mantuvieron el stack obligatorio, las cuatro historias requeridas y los tres extras como opcionales.
- Se detectó que publicar todas las filas del CSV tal como vienen no permite cumplir a la vez la unicidad del UPC y las demás reglas del catálogo. El usuario eligió «Publicar los productos válidos y reportar las filas pendientes». Se refinó HU-01 y se verificaron los conteos esperados sobre el archivo, sin ejecutar una importación a PostgreSQL.
- Se propusieron cambios al contrato del PDF para evitar exponer credenciales, aceptar secretos del cliente o usar GET para eliminar. Estas propuestas aún no son decisiones aprobadas y el refinamiento no ha generado código de aplicación.