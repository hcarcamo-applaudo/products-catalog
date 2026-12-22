 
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

# Tech Stack 
- Backend: class-validator y class-transformer
- TypeORM como ORM para PostgreSQL (queries, use of migrations and seeders)
- vitest para unit testing
- pnpm con manejo local node js version
- TypeScript
- REST API
- Swagger Para documentacion de end-points

# Carga de CSV
- La version que debe almacenarse es la version del CSV, los productos existentes deben ser eliminados. 


# Observaciones sobre End-points esperados
- Las request GET no crifran la informacion, la recomendacion es utilizar POST /auth/login con los valores en el body.
- Es posible dise;ar un end-point en GET para eliminar registros, pero el estandar de HTTP Verbs describen el uso adecuado de cada uno de ellos. En este escenario, el adecuado a utilizar es DELETE.
- Para la carga inicial, no es recomendable dejar libre acceso a la modificacion de datos en la base de datos ya que cualquier persona podria realizar cambios. Se recomienda proteger ese end-point con authentication/authorization similar al CRUD de productos.


# ADRs
1. Almacenamiento de upc_code: Es posible almacenar el valor como entero, pero en este caso el valor no es operable y si en algun momento se utilizan ceros al inicio se perderian del codigo. Por tanto, se almancenan como texto. 
2. Es necesario expirar el token: Dado que a nivel funcional se espera que el token no expire para evitar volver a iniciar sesion pero esto es una vulnerabilidad de seguridad ya que si ese token es interceptado o se comparte, puede ser utilizado por alguien mas. En este escenario hay dos soluciones propuestas: (1) Utilizar unicamente el access_token con un ttl de 1 dia asi el usuario solo tendria que iniciar sesion una vez al dia y solo puede haber un access token activo por usuario (tabla de withelist). En cada peticion se validaria que el token no este expirado y que este activo en la tabla de whitelist. Cuando el usuario hace logout o inicia desde otra dispositivo, el token antiguo se elimina y se almacena solo el nuevo token. Con esta opcion, aun tenemos ttls un poco largos pero se controlan con una unica sesion y un solo access token cumpliendo el requerimiento funcional. (2) Si bien el token se expira en la opcion uno, el ttl del token es demasiado largo y si es interceptado, tiene una larga duracion para alguna vulnerabilidad. Por tanto, la opcion recomendada es utilizar access_token con ttl de 15 min y refresh_token con ttl largo (de 5d por ejemplo). El token que viaja en cada request es el access_token y refresh tiene un menor uso unicamente cuando el cliente solicita un nuevo access_token. 
3. Enviado de JWT en header en lugar de body: Si bien se puede enviar el JWT en el body,lo recomendable es seguir el estandar web para la autenticacion con Bearer token en el header soportado por diferentes navegadores y librerias de authenticacion. Si se establece una comunicacion HTTPS, todos los headers de autorizacion viajan cifrados. 
4. Consultar contrasenas de usuarios: Las passwords son datos sensibles que no deben ser conocidos mas que por su usuarios. Si soporte necesita recuperar o apoyar con una password a un usuario deberia realizarse por un flujo de recuperacion de password al correo, generacion de password temporal y solicitar al usuario que la cambie en el primer inicio de sesion.
5. uso de la tabla permiso: Agregar una tabla para 4 permisos por ahora es un overhead y authorizacion por roles es suficiente. Se agrega la tabla de permisos por si en el futuro se desean agregar permisos especificos por CRUD. En ese escenario, podrian haber muchos permisos, por tanto se agrega el permission_id.
6. Sobreescritura de productos: Segun el requerimiento, el csv es la fuente de verdad de productos, por lo tanto, cuando se haga una carga se ha decido reemplazar los datos en la base de datos, si hay registros que no se encuentran en el CSV, estos deben ser eliminados. Esto es viable debido que a que los productos no tienen relaciones con otras tablas o procesos. A futuro, es necesario validar si se desea que se almacenen los cambios realizados en el catalogo completo (como modificaciones o eliminaciones) para tener un historico de cambios y control de actividades sobre los productos. En ese caso podria darse prioridad a los cambios realizados por los usuarios a traves de la API y manejar softdelete. 