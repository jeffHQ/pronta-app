# PRONTA · Autorrelleno de formatos

Aplicación web (estática, desplegada en GitHub Pages) para que el administrador elija un cliente registrado en Supabase
y descargue al instante los formatos de SUCAMEC ya rellenados, conservando intacto el diseño del Excel original
(celdas combinadas, estilos, logos, casillas y configuración de impresión).

## Qué hace

- **Ingreso con Google**, solo para los correos de la tabla `administradores`.
- **Clientes**: buscar, crear, editar y eliminar.
- **Importar Excel**: sube un Excel de clientes; las columnas se reconocen por su encabezado, se revisa una vista previa
  y se insertan o actualizan (clave: N° de documento).
- **Rellenar formato**: eliges formato y cliente, se precargan sus datos, completas lo propio del trámite
  (N° de operación, modalidad, casillas…) y descargas el `.xlsx`.

## Puesta en marcha

### 1. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En *SQL Editor*, ejecuta [`supabase/schema.sql`](supabase/schema.sql). Ya trae como administradores a
   `pronta.peru@gmail.com` y `jeffry.hilario@utec.edu.pe` (para cambiarlos, edita la tabla `administradores`).
3. Copia la *Project URL* y la clave *anon / publishable* (Project Settings → API) en el archivo `.env`.

### 2. Ingreso con Google

1. En [Google Cloud Console](https://console.cloud.google.com/) crea (o elige) un proyecto y configura la
   *Pantalla de consentimiento de OAuth* (tipo Externo, nombre «PRONTA»).
2. *APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth*, tipo **Aplicación web**:
   - *Orígenes de JavaScript autorizados*: `https://jeffhq.github.io` y `http://localhost:5173`
   - *URI de redireccionamiento autorizados*: `https://<tu-proyecto>.supabase.co/auth/v1/callback`
     (Supabase la muestra en Authentication → Sign In / Providers → Google).
3. En Supabase, *Authentication → Sign In / Providers → Google*: actívalo y pega el *Client ID* y el *Client Secret*.
4. En Supabase, *Authentication → URL Configuration*:
   - *Site URL*: `https://jeffhq.github.io/pronta-app/`
   - *Redirect URLs*: `https://jeffhq.github.io/pronta-app/` y `http://localhost:5173/pronta-app/`

Cualquier cuenta de Google puede pasar por la pantalla de Google, pero solo los correos de la tabla `administradores`
ven datos: la app cierra la sesión del resto y las políticas RLS de la base de datos les niegan todo.

### 3. Local

```bash
npm install
npm run dev      # abre http://localhost:5173/pronta-app/
```

### 4. GitHub Pages

1. En el repositorio: *Settings → Secrets and variables → Actions*, crea los secretos
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (los mismos valores del `.env`).
2. *Settings → Pages → Source*: **GitHub Actions**.
3. Cada push a `main` despliega en `https://jeffhq.github.io/pronta-app/`.

La anon key es pública por diseño. Nunca uses la clave `service_role` en la app ni la subas al repositorio.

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
