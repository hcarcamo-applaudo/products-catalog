# Contexto
Una empresa necesita administrar su catálogo de productos identificados por código UPC. Hoy la
información vive en un archivo CSV. El objetivo es construir una aplicación full-stack que cargue ese
archivo a PostgreSQL, exponga una API para gestionar los productos y ofrezca un Front donde los
usuarios autenticados puedan consultarlos y administrarlos.

# Requerimientos
El PDF Adjunto contiene los requerimientos funcionales y no funcionales solicitados. Cabe destacar que las historias fueron escritar por un Rol no tecnico por tanto es necesario verificar a nivel tecnico siga con los estandares de la industria. 

# Proceso
1. Analiza el documento adjunto y la solucion propuesta.
2. Separa las historias de usuarios en specs y colca su estado en draft y si es requerida u opcional. 
3. Luego refinemos las historias de usuario una por una y actualicemos la historia de usuarios cuando ya este refinada. Cuando una historia de usuario se refina completamente, debemos separarla en tareas. La spec contiene los requerimientos funcionales y no funcionales, descripcion de escenarios y los criterios de aceptacion.
4. Se continua asi hasta completar todas las funcionalidades requeridas. Las opcionales quedan en draft hasta que el usuario decida refinarlas. 
5. Se actualiza el plan de specs. 
6. Primero se iniciara con el desarrollo de backend y posteriormente con front-end. 

# Solucion propuesta

## ERD
### Productos, categorias y subcategorias. 
1. Category
- Table name: categories
- Columnas: code (PK, VARCHAR(3), Required),  

2. SubCategory
- Table Name: sub_categories
- Columnas: code (PK, VARCHAR(7), Required), category_code (FK categories, Required)

3. Product
- Table Name: products
- Columnas: product_id (PK, bigint, Required), upc_code (UK, VARCHAR(12), sub_category_code (FK sub_cateories, Nullable)), created_date (UTC date, @CreatedDate, DateTime, Required = GETUTCDATE()), modified_date (UTC date, @UpdatedDate, DateTime, )
created_by (varchar(100), not_null), modified_by(varchar(1000), nullable)

4. Role
- Table Name: roles
- Columnas: role_id (PK, int), role_name (varchar(50), not null, created_date (UTC date, @CreatedDate, DateTime, Required = GETUTCDATE()),) crated_by. 

5. Roles y Permisos
- Table name: permissions_by_roles
- Columnas: role_id (PK, FK roles), permission_id (50)

6. Permissions
- Table Name: permissions
- Columnas: permission_id (PK, int), permission_code (nvarchar(50), requiered), description (varchar(200), nullable)

4. User
- Table Name: users
- Columnas: user_id (PK, int), username (varchar(100), not null), password (varchar(512), not null, Hashed), role_id (FK, required)

4. WhitelistToken
- Table Name: whitelist_tokens
- Columnas: whitelist_token_id (PK, bigint, required), token (varchar(512), not null), token_type (nvarchar(20), not null), created_date (UTC date, @CreatedDate, DateTime, Required = GETUTCDATE())


# ADRs
1. Almacenamiento de upc_code: Es posible almacenar el valor como entero, pero en este caso el valor no es operable y si en algun momento se utilizan ceros al inicio se perderian del codigo. Por tanto, se almancenan como texto. 
2. Es necesario expirar el token: Dado que a nivel funcional se espera que el token no expire para evitar volver a iniciar sesion pero esto es una vulnerabilidad de seguridad ya que si ese token es interceptado o se comparte, puede ser utilizado por alguien mas. En este escenario hay dos soluciones propuestas: (1) Utilizar unicamente el access_token con un ttl de 1 dia asi el usuario solo tendria que iniciar sesion una vez al dia y solo puede haber un access token activo por usuario (tabla de withelist). En cada peticion se validaria que el token no este expirado y que este activo en la tabla de whitelist. Cuando el usuario hace logout o inicia desde otra dispositivo, el token antiguo se elimina y se almacena solo el nuevo token. Con esta opcion, aun tenemos ttls un poco largos pero se controlan con una unica sesion y un solo access token cumpliendo el requerimiento funcional. (2) Si bien el token se expira en la opcion uno, el ttl del token es demasiado largo y si es interceptado, tiene una larga duracion para alguna vulnerabilidad. Por tanto, la opcion recomendada es utilizar access_token con ttl de 15 min y refresh_token con ttl largo (de 5d por ejemplo). El token que viaja en cada request es el access_token y refresh tiene un menor uso unicamente cuando el cliente solicita un nuevo access_token. 
3. Enviado de JWT en header en lugar de body: Si bien se puede enviar el JWT en el body,lo recomendable es seguir el estandar web para la autenticacion con Bearer token en el header soportado por diferentes navegadores y librerias de authenticacion. Si se establece una comunicacion HTTPS, todos los headers de autorizacion viajan cifrados. 
4. Consultar contrasenas de usuarios: Las passwords son datos sensibles que no deben ser conocidos mas que por su usuarios. Si soporte necesita recuperar o apoyar con una password a un usuario deberia realizarse por un flujo de recuperacion de password al correo, generacion de password temporal y solicitar al usuario que la cambie en el primer inicio de sesion.
5. uso de la tabla permiso: Agregar una tabla para 4 permisos por ahora es un overhead y authorizacion por roles es suficiente. Se agrega la tabla de permisos por si en el futuro se desean agregar permisos especificos por CRUD. En ese escenario, podrian haber muchos permisos, por tanto se agrega el permission_id.
