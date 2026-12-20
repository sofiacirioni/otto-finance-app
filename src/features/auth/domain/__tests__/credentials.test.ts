import {
  emailSchema,
  otpCodeSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  validateForm,
} from '../credentials';

describe('emailSchema', () => {
  it('normaliza espacios y mayúsculas', () => {
    expect(emailSchema.parse('  Ana@Mail.COM ')).toBe('ana@mail.com');
  });

  it.each(['', 'ana', 'ana@', '@mail.com', 'ana mail.com'])('rechaza %p', (input) => {
    expect(emailSchema.safeParse(input).success).toBe(false);
  });
});

describe('otpCodeSchema', () => {
  it.each(['123456', ' 123456 '])('acepta %p', (input) => {
    expect(otpCodeSchema.parse(input)).toBe('123456');
  });

  it.each(['', '12345', '1234567', '12a456', '123 456'])('rechaza %p', (input) => {
    expect(otpCodeSchema.safeParse(input).success).toBe(false);
  });
});

describe('validateForm', () => {
  it('devuelve los valores limpios', () => {
    expect(validateForm(signInSchema, { email: ' Ana@Mail.com', password: 'x' })).toEqual({
      ok: true,
      value: { email: 'ana@mail.com', password: 'x' },
    });
  });

  it('devuelve el primer error de cada campo', () => {
    expect(validateForm(signInSchema, { email: 'ana', password: '' })).toEqual({
      ok: false,
      errors: { email: 'Ingresá un mail válido.', password: 'Ingresá tu contraseña.' },
    });
  });

  it('en el login acepta contraseñas cortas; en el registro pide al menos 8 caracteres', () => {
    const input = { email: 'ana@mail.com', password: 'corta' };
    expect(validateForm(signInSchema, input).ok).toBe(true);
    expect(validateForm(signUpSchema, input)).toEqual({
      ok: false,
      errors: { password: 'La contraseña tiene que tener al menos 8 caracteres.' },
    });
  });

  it('rechaza contraseñas de más de 72 caracteres', () => {
    const result = validateForm(signUpSchema, { email: 'ana@mail.com', password: 'a'.repeat(73) });
    expect(result.ok).toBe(false);
  });

  it('pide que las dos contraseñas coincidan', () => {
    expect(
      validateForm(resetPasswordSchema, {
        code: '123456',
        password: 'contraseña1',
        confirmPassword: 'contraseña2',
      }),
    ).toEqual({ ok: false, errors: { confirmPassword: 'Las contraseñas no coinciden.' } });

    expect(
      validateForm(resetPasswordSchema, {
        code: '123456',
        password: 'contraseña1',
        confirmPassword: 'contraseña1',
      }).ok,
    ).toBe(true);
  });
});
