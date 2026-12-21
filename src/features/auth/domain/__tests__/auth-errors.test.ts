import { classifyAuthError, classifyThrown } from '../auth-errors';

describe('classifyAuthError', () => {
  it('sin conexión o servidor caído', () => {
    expect(classifyAuthError({ name: 'AuthRetryableFetchError', status: 0 })).toEqual({
      kind: 'network',
    });
    expect(classifyAuthError({ name: 'AuthRetryableFetchError', status: 503 })).toEqual({
      kind: 'network',
    });
  });

  it.each([
    ['invalid_credentials', 'password'],
    ['email_address_invalid', 'email'],
    ['weak_password', 'password'],
    ['same_password', 'password'],
    ['otp_expired', 'code'],
  ])('%s es un error del campo %s', (code, field) => {
    expect(classifyAuthError({ name: 'AuthApiError', code })).toMatchObject({
      kind: 'field',
      field,
    });
  });

  it('los límites de envío son del formulario', () => {
    expect(classifyAuthError({ code: 'over_email_send_rate_limit' })).toMatchObject({
      kind: 'form',
      message: expect.stringMatching(/Esperá unos minutos/),
    });
  });

  it('distingue el mail sin confirmar', () => {
    expect(classifyAuthError({ code: 'email_not_confirmed' })).toEqual({ kind: 'unconfirmed' });
  });

  it('cualquier otro código es inesperado', () => {
    expect(classifyAuthError({ code: 'algo_raro' })).toEqual({ kind: 'unexpected' });
    expect(classifyAuthError({})).toEqual({ kind: 'unexpected' });
  });
});

describe('classifyThrown', () => {
  it('solo toma como falta de conexión un AuthRetryableFetchError', () => {
    const network = Object.assign(new Error('Failed to fetch'), {
      name: 'AuthRetryableFetchError',
    });
    expect(classifyThrown(network)).toEqual({ kind: 'network' });
    expect(classifyThrown(new TypeError('x is not a function'))).toEqual({ kind: 'unexpected' });
    expect(classifyThrown('raro')).toEqual({ kind: 'unexpected' });
  });
});
