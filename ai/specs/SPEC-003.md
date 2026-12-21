# SPEC-003: Acceder al catálogo con una sesión autenticada

Referencia: HU-03 (obligatoria).

## Historia de usuario

Como responsable del catálogo, quiero que solo las personas autenticadas accedan a los productos y a sus clasificaciones, para proteger la información del negocio.

## Escenarios y criterios de aceptación

1. **AC-1.** Dadas credenciales válidas, puedo iniciar sesión, acceder al catálogo y recibir los permisos correspondientes a mi cuenta.
2. **AC-2.** Si el usuario no existe o la contraseña es incorrecta, se rechaza el acceso. Se propone mostrar el mismo mensaje en ambos casos; la desviación del PDF queda pendiente de aprobación.
3. **AC-3.** Si intento leer o modificar datos protegidos sin una sesión válida, se rechaza la solicitud. Si la sesión es válida pero el rol no autoriza una escritura, se rechaza por falta de permisos.
4. **AC-4.** Al recargar la página con una sesión vigente, sigo en el catálogo sin volver a ingresar mis credenciales.
5. **AC-5.** Al cerrar sesión, pierdo el acceso desde esa sesión del navegador y regreso a la pantalla de ingreso. Al vencer la sesión, el catálogo solicita autenticación de nuevo.

## Requisitos no funcionales

- Las contraseñas no deben ser recuperables desde la base ni viajar en URLs. Los secretos de firma no se exponen ni se aceptan del cliente.
- La sesión debe tener vigencia limitada y protegerse del acceso mediante scripts de la página. El mecanismo de transporte y el alcance efectivo del cierre de sesión quedan pendientes de refinamiento.
- Las credenciales, secretos y tokens no deben aparecer en registros de aplicación ni en archivos versionados.

## Tareas

Pendientes del refinamiento de HU-03.
