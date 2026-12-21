import { supabase } from '@/lib/supabase';

import { signUp } from '../auth-repository';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: { signUp: jest.fn() } } }));

const supabaseSignUp = jest.mocked(supabase.auth.signUp);
const input = { email: 'ana@mail.com', password: 'contraseña-larga' };

/** Respuesta de `supabase.auth.signUp` reducida a lo que mira el repositorio. */
function respond(response: { user?: { identities: unknown[] }; error?: { code: string } }) {
  supabaseSignUp.mockResolvedValue({
    data: { user: response.user ?? null, session: null },
    error: response.error ?? null,
  } as unknown as Awaited<ReturnType<typeof supabase.auth.signUp>>);
}

describe('signUp: no revela si el mail ya tiene cuenta (ADR 0007)', () => {
  it('un mail nuevo sigue a la verificación', async () => {
    respond({ user: { identities: [{}] } });
    await expect(signUp(input)).resolves.toEqual({ ok: true });
  });

  it('un mail con cuenta (usuario sin identidades) responde igual', async () => {
    respond({ user: { identities: [] } });
    await expect(signUp(input)).resolves.toEqual({ ok: true });
  });

  it.each(['user_already_exists', 'email_exists'])('el error %s responde igual', async (code) => {
    respond({ error: { code } });
    await expect(signUp(input)).resolves.toEqual({ ok: true });
  });

  it('los demás errores sí se informan', async () => {
    respond({ error: { code: 'weak_password' } });
    await expect(signUp(input)).resolves.toMatchObject({
      ok: false,
      failure: { kind: 'field', field: 'password' },
    });
  });
});
