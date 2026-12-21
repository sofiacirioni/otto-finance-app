# 0007 — Auth con contraseña y códigos por mail

- Estado: aceptada
- Fecha: 2026-12-18
- Reemplaza en parte a [ADR 0001](0001-auth-supabase-codigo-por-mail.md): el login deja de ser solo con código.

## Contexto

El diseño de las pantallas de acceso (Figma, sección _Interface Designs_) tiene login con mail y contraseña, registro, verificación de la cuenta y recuperación de contraseña. El ADR 0001 había elegido entrar solo con un código por mail, sin contraseña.

Lo que el ADR 0001 descartó del magic link sigue valiendo: los links dependen del entorno (Expo Go, dev build, producción) y no vuelven a la app si el mail se abre en otro dispositivo.

## Decisión

Mail y contraseña para entrar, y **códigos de 6 dígitos por mail** (nunca links) para confirmar la cuenta y para recuperar la contraseña:

| Flujo     | Supabase Auth                                                                                                                                 |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Login     | `signInWithPassword`                                                                                                                          |
| Registro  | `signUp` → código → `verifyOtp({ type: 'email' })`. Reenviar: `resend({ type: 'signup' })`                                                    |
| Recuperar | `resetPasswordForEmail` → código → `verifyOtp({ type: 'recovery' })` → `updateUser({ password })`. Reenviar: otra vez `resetPasswordForEmail` |

- Contraseña: mínimo 8 caracteres, máximo 72 (el límite de bcrypt en Supabase). En el login solo se pide que no esté vacía, para no adelantar las reglas.
- Todo lo que el usuario escribe pasa por schemas de Zod (`features/auth/domain/credentials.ts`) antes de llegar a Supabase.
- Los errores de Supabase se clasifican en el dominio: error de un campo (se muestra en el `TextArea`), error del formulario, mail sin confirmar, sin conexión (`AuthRetryableFetchError`) o inesperado. Los dos últimos muestran un `StateView` con _Reintentar_.
- Login con un mail sin confirmar: se reenvía el código y se pasa a la pantalla de verificación.
- Registro con un mail que ya tiene cuenta: la app **no lo revela** y pasa a "Revisá tu mail" igual que con un mail nuevo. El motivo es evitar la enumeración de cuentas: si el registro respondiera "ya hay una cuenta", cualquiera podría averiguar qué mails usan Otto, y eso alcanza para armar phishing dirigido o ataques de contraseñas sobre cuentas que se sabe que existen. Con _Confirm email_ activado, Supabase responde igual (un usuario sin `identities` y ningún mail). Para no dejar trabada a quien ya tenía cuenta, la pantalla del código ofrece "¿Ya tenías cuenta? Iniciá sesión".
- El mail que se está registrando o recuperando, y para qué se pidió el código, pasan entre pantallas por un contexto en memoria, no por parámetros de la ruta (en web el mail quedaría en la URL).

### Pantallas

Un paso por pantalla, y la verificación del código es una sola para los dos flujos:

| Flujo     | Pantallas                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| Registro  | Crear cuenta → Verificar código → home                                                                                    |
| Recuperar | Restablecer (mail → _Enviar código_) → Verificar código → Nueva contraseña (contraseña y confirmación → _Guardar_) → home |

- **Verificar código** es la misma pantalla en los dos flujos; cambia el texto ("para confirmar tu cuenta" o "para restablecer tu contraseña") y, solo en el registro, el pie "¿Ya tenías cuenta? Iniciá sesión".
- Al completar los 6 dígitos verifica sola, sin tocar _Confirmar_. El botón queda para quien pega el código o prefiere confirmarlo.
- _Reenviar código_ espera **30 segundos** desde el último envío (y al entrar a la pantalla, porque el código se acaba de mandar). Evita reenvíos seguidos que gastan el límite de mails por hora y llegan desordenados. Si el intervalo mínimo entre mails de Supabase fuera mayor, el reenvío devolvería un error de límite que se muestra en el formulario.
- **Nueva contraseña** no pide el código: ya se verificó en el paso anterior.

### Recuperación y rutas protegidas

`verifyOtp({ type: 'recovery' })` inicia sesión en Verificar código, una pantalla antes de guardar la contraseña nueva. Con el guard `!!session` de `Stack.Protected`, la app saltaría al home sin pasar por Nueva contraseña. `SessionProvider` expone `isRecoveringPassword`:

- Pasa a `true` **antes** de verificar el código, para que la sesión nueva no cambie de pantalla; vuelve a `false` si el código está mal.
- Mientras vale `true`, las pantallas de acceso siguen visibles aunque haya sesión, y Nueva contraseña solo se puede abrir en ese estado.
- Al guardar la contraseña vuelve a `false` y el guard lleva al home. Si `updateUser` falla (por ejemplo, la misma contraseña de antes), la persona sigue en Nueva contraseña para reintentar.
- Si sale de Nueva contraseña sin guardar, la recuperación termina y la sesión del código sigue: la persona ya demostró que el mail es suyo, y puede volver a cambiar la contraseña desde el principio.

### Cerrar sesión

`Stack.Protected` no saca del historial las pantallas que esconde: solo las filtra al dibujar. Las del flujo con el que se entró (por ejemplo, Crear cuenta → Revisá tu mail) quedan debajo del home y, al cerrar sesión, se mostraba la última en lugar del login. `useSignOutRedirect` (en `_layout`) detecta el paso de "con sesión" a "sin sesión" y llama a `router.dismissTo('/sign-in')`: descarta esas pantallas hasta el login, o lo pone en lugar de la actual si la app abrió con la sesión guardada.

## Consecuencias

- Hay que editar en Supabase las plantillas **Confirm signup** y **Reset password** para que muestren `{{ .Token }}` en lugar del link, y activar _Confirm email_. Pasos en [`docs/setup-supabase.md`](../setup-supabase.md).
- El mail integrado de Supabase tiene un límite bajo de envíos por hora: antes de tener usuarios reales hace falta un SMTP propio con dominio verificado.
- Los textos de Términos y Política de privacidad son provisorios.
- OAuth (Google/Apple) sigue siendo compatible: mismo cliente y mismo `onAuthStateChange`. Está anotado en el spec como tarea de Etapa 1, después del primer build de desarrollo.
