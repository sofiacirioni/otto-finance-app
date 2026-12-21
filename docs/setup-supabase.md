# Setup de Supabase

Pasos manuales en el dashboard de Supabase para dejar el proyecto funcionando. El porqué del login con contraseña y códigos por mail está en [ADR 0007](decisiones/0007-auth-contrasena-y-codigos.md) (antes, [ADR 0001](decisiones/0001-auth-supabase-codigo-por-mail.md)).

## 1. Proyecto

- **New project** → name `otto`, region **South America (São Paulo)**.
- Database password: generarla y guardarla en un gestor de contraseñas (no en el repo).
- **Data access**: activar las tres opciones (Data API, grant automático a tablas nuevas, RLS automático en tablas nuevas). Igual, cada migración declara RLS y políticas explícitamente.
- **GitHub integration**: por ahora no. Se evalúa cuando existan migraciones y CI que las pruebe.

## 2. Variables de entorno

En **Project Settings → API Keys** copiar la Project URL y la **publishable key** (nunca la secret/service_role).

```bash
cp .env.example .env.local   # .env.local está en .gitignore
```

## 3. SMTP propio (requerido para editar plantillas)

El mail integrado de Supabase sirve solo para probar: tiene un **límite bajo de envíos por hora** (pocos mails por hora para todo el proyecto) y no deja editar las plantillas. Cada registro, reenvío y recuperación manda un mail, así que el límite se alcanza enseguida. **Antes de tener usuarios reales hay que configurar un SMTP propio con dominio verificado** y revisar el límite en **Authentication → Rate Limits**.

Para desarrollo usamos Resend:

1. Crear cuenta en resend.com y una API key con _Sending access_ (secreta: no va al repo).
2. **Authentication → Emails → SMTP Settings** → _Enable custom SMTP_:

   | Campo        | Valor                   |
   | ------------ | ----------------------- |
   | Sender email | `onboarding@resend.dev` |
   | Sender name  | `Otto`                  |
   | Host         | `smtp.resend.com`       |
   | Port         | `465`                   |
   | Username     | `resend`                |
   | Password     | API key de Resend       |

> Sin dominio verificado, Resend solo envía al mail de la cuenta de Resend. Alcanza para desarrollo; antes de que otros usen la app hay que verificar un dominio y cambiar el remitente.

## 4. Plantillas de mail con código

La app nunca usa links: las plantillas muestran el código (`{{ .Token }}`). En **Authentication → Emails → Templates**:

**Confirm signup**

```html
<h2>Confirmá tu cuenta de Otto</h2>
<p>Ingresá este código en la app: <strong>{{ .Token }}</strong></p>
<p>Vence en 1 hora. Si no creaste una cuenta, ignorá este mail.</p>
```

**Reset password**

```html
<h2>Restablecé tu contraseña de Otto</h2>
<p>Ingresá este código en la app: <strong>{{ .Token }}</strong></p>
<p>Vence en 1 hora. Si no lo pediste, ignorá este mail: tu contraseña no cambia.</p>
```

## 5. Provider Email

**Authentication → Sign In / Providers → Email**:

- Habilitado.
- _Confirm email_: **activado** (la cuenta se confirma con el código antes de entrar).
- _Email OTP Length_ = 6 (la app valida códigos de 6 dígitos).
- _Minimum password length_ = 8 (igual que la validación de la app).

## Verificación

`npx expo start` y probar los tres flujos:

1. **Registro**: Crear cuenta → llega el código → Confirmar → entra al home. "Reenviar código" manda otro.
2. **Login**: Cerrar sesión → mail y contraseña → entra. Cerrar y reabrir la app mantiene la sesión.
3. **Recuperar**: ¿Olvidaste tu contraseña? → mail → Enviar código → llega el código → al escribir los 6 dígitos pasa sola a Nueva contraseña → Guardar → entra al home, y la contraseña nueva sirve para el login.
4. **Reenviar código**: en la pantalla del código, el link se habilita a los 30 segundos. Si Supabase responde con un error de límite al reenviar, revisar en **Authentication → Rate Limits** que el intervalo mínimo entre mails por usuario no sea mayor a 30 segundos.

## Base de datos: desarrollo local y migraciones

El esquema vive en `supabase/migrations/` (ver [ADR 0002](decisiones/0002-esquema-base-doble-partida.md)). La Supabase CLI está en las devDependencies y usa Docker.

```bash
npm run db:start   # levanta Supabase local (la primera vez descarga imágenes)
npm run db:reset   # recrea la base local aplicando todas las migraciones
npm run db:test    # tests pgTAP de supabase/tests/database
npm run db:types   # regenera src/lib/database.types.ts (commitearlo)
```

Nueva migración: `npx supabase migration new <nombre>` → escribir el SQL → `db:reset` → `db:test` → `db:types`. El CI corre los tests de base y falla si los tipos no están regenerados.

### Aplicar al proyecto remoto

Una sola vez, vincular el repo al proyecto (pide la database password del paso 1):

```bash
npx supabase login
npx supabase link --project-ref <project-ref>   # el subdominio de EXPO_PUBLIC_SUPABASE_URL
```

Después de mergear una migración a `main` (la CLI apunta a la base local por defecto; `--remote` usa el proyecto vinculado):

```bash
npx supabase db push --remote --dry-run   # muestra qué migraciones va a aplicar
npx supabase db push --remote
```
