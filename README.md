# PRONTA · Autorrelleno de formatos

Aplicación web (estática, desplegada en GitHub Pages) para que el administrador elija un cliente registrado en Supabase
y descargue al instante los formatos de SUCAMEC ya rellenados, conservando intacto el diseño del Excel original
(celdas combinadas, estilos, logos, casillas y configuración de impresión).

## Qué hace

- **Login** del administrador con Supabase Auth.
- **Clientes**: buscar, crear, editar y eliminar.
- **Importar Excel**: sube un Excel de clientes; las columnas se reconocen por su encabezado, se revisa una vista previa
  y se insertan o actualizan (clave: N° de documento).
- **Rellenar formato**: eliges formato y cliente, se precargan sus datos, completas lo propio del trámite
  (N° de operación, modalidad, casillas…) y descargas el `.xlsx`.

## Puesta en marcha

1. **Supabase**
   1. Crea un proyecto en [supabase.com](https://supabase.com).
   2. En *SQL Editor*, ejecuta [`supabase/schema.sql`](supabase/schema.sql).
   3. En *Authentication → Sign In / Providers*, desactiva **Allow new users to sign up**.
   4. En *Authentication → Users*, crea tu usuario administrador (correo y contraseña).
   5. Vuelve al *SQL Editor* y hazlo administrador:
      ```sql
      insert into public.administradores (user_id)
        select id from auth.users where email = 'tu-correo@ejemplo.com';
      ```
2. **Local**
   ```bash
   cp .env.example .env.local   # completa URL y anon key (Project Settings → API)
   npm install
   npm run dev
   ```
3. **GitHub Pages**
   1. En el repositorio: *Settings → Secrets and variables → Actions*, crea los secretos
      `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
   2. *Settings → Pages → Source*: **GitHub Actions**.
   3. Cada push a `main` despliega en `https://<usuario>.github.io/pronta-app/`.

La anon key es pública por diseño; la seguridad la dan las políticas RLS: solo los usuarios de la tabla
`administradores` pueden leer o modificar clientes.

## Agregar un formato nuevo

1. Copia el Excel original a `public/plantillas/` (p. ej. `formato-05.xlsx`).
2. Crea `src/plantillas/formato-05.ts` siguiendo el ejemplo de [`formato-03.ts`](src/plantillas/formato-03.ts):
   cada campo indica su etiqueta, la celda donde se escribe (`"J9"` o `"Hoja1!T3"`) y, si aplica, de qué dato del
   cliente se precarga (`desde: (c) => c.nombres`). En celdas combinadas se usa la celda superior izquierda.
3. Regístralo en [`src/plantillas/index.ts`](src/plantillas/index.ts).
4. Prueba con `npm run test:plantillas`: genera un Excel de ejemplo por formato en `salida-pruebas/`.

Tipos de campo: `texto`, `fecha` (una celda `DD/MM/AAAA` o día/mes/año por separado), `marca` (casilla con "X") y
`opcion` (una "X" en la celda de la opción elegida).

## Cómo se rellena el Excel

[`src/lib/rellenar-xlsx.ts`](src/lib/rellenar-xlsx.ts) abre el `.xlsx` como zip y modifica solo las celdas indicadas en
el XML de cada hoja. No se reconstruye el libro, por eso no se pierde ningún formato.
