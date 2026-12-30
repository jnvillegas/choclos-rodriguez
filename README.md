# Choclos Rodríguez

Aplicación web para registrar ingreso de materia prima, producción de rallado y ventas, con costos, ganancia, stock y KPIs por día, mes y temporada.

## Stack

- Next.js 16 (App Router, Server Actions) + TypeScript + Tailwind CSS
- Supabase (Auth con correo/contraseña, PostgreSQL con RLS)

## Puesta en marcha

1. Crear un proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor → New query**, pegar y ejecutar en orden los archivos de `supabase/migrations/`: primero `20261229000000_init.sql` y después `20261230000000_grants.sql` (cada uno debe terminar con *Success. No rows returned*). Si ya tenías la base creada y ves `permission denied for table ...`, ejecutá solo el de grants.
3. En **Project Settings → API Keys → Publishable and secret API keys**, copiar las claves, y copiar `.env.local.example` a `.env.local` completando:

   - `NEXT_PUBLIC_SUPABASE_URL`: Project URL (`https://xxxx.supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: publishable key (`sb_publishable_...`).
   - `SUPABASE_SERVICE_ROLE_KEY`: secret key (`sb_secret_...`, reemplaza al antiguo `service_role`; solo servidor, nunca exponerla).

4. Instalar dependencias y arrancar:

   ```bash
   npm install
   npm run dev
   ```

5. **Primer usuario**: en **Authentication → Users → Add user → Create new user**, cargar email y *User Password*, dejar marcado **Auto confirm user?** y hacer clic en *Create user*. Una vez dentro de la app, los otros dos usuarios se crean desde **Usuarios**.
6. En **Inicio → Configuración**: crear la temporada actual (ej. `26/27`) y cargar el **costo de empaque** del rallado (bandeja + bolsita, valor unificado por bandeja de 1 kg).

Para desplegar en Vercel, configurar las tres mismas variables de entorno en el proyecto.

## Cómo se usa

Orden de carga: **Ingreso → Producción → Venta**.

- **Ingreso**: lo que entra de la chacra (choclo en unidad/docena/centena, zapallo en kg) a precio de referencia del mercado. Registra el costo de la materia prima, aunque sea de bolsillo familiar.
- **Producción**: cuántos choclos enteros se usaron y cuántas bandejas de 1 kg de rallado salieron. Ahí se mide el rendimiento real de cada tanda y el costo de materia prima por bandeja.
- **Venta**: choclo entero, rallado o combo humitero de contenido variable. Se carga siempre el precio efectivamente cobrado (permite precio especial por cliente o volumen). En el combo se cargan los totales de componentes de todos los combos de esa venta.
- **Inicio**: KPIs de ventas, costos y ganancia para día, mes o temporada, más stock y costos de referencia.

## Reglas de negocio

- El **costo se descuenta al vender**, no al ingresar materia prima: así ventas y costos de un período corresponden a los mismos lotes.
- Costo de una venta = materia prima consumida (choclo, rallado, zapallo) + empaque del rallado + envío solo si efectivamente se pagó.
- La arpillera del choclo entero es reutilizable: no se imputa por venta.
- No se imputan gas, luz ni mano de obra por ahora.
- No hay merma relevante (producción familiar controlada).
- Las temporadas se definen por la disponibilidad real de choclo, no por fechas fijas; se crean y cierran desde Inicio → Configuración.
- Los tres usuarios tienen acceso completo, sin roles ni permisos.

## Comandos

```bash
npm run dev    # desarrollo
npm run build  # build de producción
npm run lint   # ESLint
```
