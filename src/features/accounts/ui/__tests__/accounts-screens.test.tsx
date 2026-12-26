import { Link, Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { ThemeProvider } from '@/components/theme-provider';

import EditAccountRoute from '../../../../app/(app)/cuentas/[id]';
import * as repo from '../../data/accounts-repository';
import type { Account, AccountDetail } from '../../domain/account';
import { NewAccountScreen } from '../account-form-screen';
import { AccountsScreen } from '../accounts-screen';

jest.mock('../../data/accounts-repository', () => ({
  listAccounts: jest.fn(),
  getAccount: jest.fn(),
  createAccount: jest.fn(),
  updateAccount: jest.fn(),
  setAccountArchived: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: () => {} },
}));

const mocked = jest.mocked(repo);

const BANCO = 'aaaaaaaa-0000-4000-8000-000000000001';
const VISA = 'aaaaaaaa-0000-4000-8000-000000000002';
const VIEJA = 'aaaaaaaa-0000-4000-8000-000000000003';

const accounts: Account[] = [
  { id: BANCO, name: 'Banco', type: 'bank', currency: 'ARS', archivedAt: null, balance: 123456 },
  {
    id: VISA,
    name: 'Visa',
    type: 'credit_card',
    currency: 'ARS',
    archivedAt: null,
    balance: -3000000,
  },
  {
    id: VIEJA,
    name: 'Caja vieja',
    type: 'cash',
    currency: 'USD',
    archivedAt: '2026-12-01T00:00:00Z',
    balance: 5000,
  },
];

const detail = (overrides: Partial<AccountDetail> = {}): AccountDetail => ({
  ...accounts[0]!,
  openingBalance: 100000,
  ...overrides,
});

/** Las rutas de cuentas, encima de una pantalla de inicio para poder volver. */
const renderAt = (initialUrl: string) =>
  renderRouter(
    {
      _layout: () => (
        <ThemeProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      ),
      index: () => <Link href="/cuentas/nueva">Inicio: nueva cuenta</Link>,
      'cuentas/index': AccountsScreen,
      'cuentas/nueva': NewAccountScreen,
      'cuentas/[id]': EditAccountRoute,
    },
    { initialUrl },
  );

const press = (element: Parameters<typeof fireEvent.press>[0]) =>
  act(async () => fireEvent.press(element));
const type = (element: Parameters<typeof fireEvent.changeText>[0], text: string) =>
  act(async () => fireEvent.changeText(element, text));

beforeEach(() => {
  jest.clearAllMocks();
  mocked.listAccounts.mockResolvedValue({ ok: true, value: [] });
});

describe('AccountsScreen', () => {
  it('lista las activas con su saldo y aparte las archivadas', async () => {
    mocked.listAccounts.mockResolvedValue({ ok: true, value: accounts });
    await renderAt('/cuentas');

    expect(await screen.findByText('Banco')).toBeTruthy();
    expect(screen.getByText('$ 1.234,56')).toBeTruthy();
    expect(screen.getByText('-$ 30.000')).toBeTruthy();
    expect(screen.getByText('Tarjeta de crédito · ARS')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Archivadas' })).toBeTruthy();
    expect(screen.getByText('US$ 50')).toBeTruthy();
  });

  it('al tocar una cuenta abre su edición', async () => {
    mocked.listAccounts.mockResolvedValue({ ok: true, value: accounts });
    mocked.getAccount.mockResolvedValue({ ok: true, value: detail() });
    const router = await renderAt('/cuentas');

    await press(await screen.findByRole('button', { name: /^Banco, Banco/ }));
    expect(router.getPathname()).toBe(`/cuentas/${BANCO}`);
  });

  it('sin cuentas invita a crear la primera', async () => {
    mocked.listAccounts.mockResolvedValue({ ok: true, value: [] });
    const router = await renderAt('/cuentas');

    await press(await screen.findByRole('button', { name: 'Agregar cuenta' }));
    expect(router.getPathname()).toBe('/cuentas/nueva');
  });

  it('sin conexión muestra Reintentar y vuelve a pedir', async () => {
    mocked.listAccounts.mockResolvedValueOnce({ ok: false, failure: { kind: 'network' } });
    mocked.listAccounts.mockResolvedValueOnce({ ok: true, value: accounts });
    await renderAt('/cuentas');

    expect(await screen.findByText('Sin conexión')).toBeTruthy();
    await press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Banco')).toBeTruthy();
  });
});

describe('NewAccountScreen', () => {
  it('crea una tarjeta con la deuda como saldo negativo y vuelve', async () => {
    mocked.createAccount.mockResolvedValue({ ok: true, value: VISA });
    const router = await renderAt('/');
    await press(screen.getByText('Inicio: nueva cuenta'));

    await type(screen.getByLabelText('Nombre'), 'Visa');
    await press(screen.getByRole('radio', { name: 'Tarjeta de crédito' }));
    await type(screen.getByLabelText('¿Cuánto debés?'), '30.000');
    await press(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(mocked.createAccount).toHaveBeenCalledWith({
      name: 'Visa',
      type: 'credit_card',
      currency: 'ARS',
      openingBalance: -3000000,
    });
    expect(router.getPathname()).toBe('/');
  });

  it('valida antes de enviar', async () => {
    await renderAt('/cuentas/nueva');
    await type(screen.getByLabelText('Saldo actual de la cuenta'), 'mil');
    await press(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByText('Poné un nombre para la cuenta.')).toBeTruthy();
    expect(screen.getByText('Escribí un monto, por ejemplo 1.234,56.')).toBeTruthy();
    expect(mocked.createAccount).not.toHaveBeenCalled();
  });

  it('muestra en el nombre que ya hay otra cuenta activa con ese nombre', async () => {
    mocked.createAccount.mockResolvedValue({
      ok: false,
      failure: {
        kind: 'field',
        field: 'name',
        message: 'Ya tenés una cuenta activa con ese nombre.',
      },
    });
    await renderAt('/cuentas/nueva');
    await type(screen.getByLabelText('Nombre'), 'Banco');
    await press(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByText('Ya tenés una cuenta activa con ese nombre.')).toBeTruthy();
  });
});

describe('NewAccountScreen con error inesperado', () => {
  it('dice que no se pudo guardar y deja reintentar', async () => {
    mocked.createAccount
      .mockResolvedValueOnce({ ok: false, failure: { kind: 'unexpected' } })
      .mockResolvedValueOnce({ ok: true, value: BANCO });
    await renderAt('/cuentas/nueva');
    await type(screen.getByLabelText('Nombre'), 'Banco');
    await press(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByText('No pudimos guardar los cambios.')).toBeTruthy();
    await press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(mocked.createAccount).toHaveBeenCalledTimes(2);
  });
});

describe('EditAccountScreen', () => {
  it('carga la cuenta, no deja cambiar la moneda y guarda los cambios', async () => {
    mocked.getAccount.mockResolvedValue({ ok: true, value: detail() });
    mocked.updateAccount.mockResolvedValue({ ok: true, value: undefined });
    await renderAt(`/cuentas/${BANCO}`);

    const name = await screen.findByLabelText('Nombre');
    expect(name.props.value).toBe('Banco');
    expect(screen.getByLabelText('Saldo actual de la cuenta').props.value).toBe('1.000');
    expect(screen.getByRole('radio', { name: 'Dólares' }).props.accessibilityState).toMatchObject({
      disabled: true,
    });

    await type(name, 'Banco Galicia');
    await press(screen.getByRole('button', { name: 'Guardar' }));
    expect(mocked.updateAccount).toHaveBeenCalledWith(BANCO, {
      name: 'Banco Galicia',
      type: 'bank',
      currency: 'ARS',
      openingBalance: 100000,
    });
  });

  it('muestra la deuda de una tarjeta en positivo', async () => {
    mocked.getAccount.mockResolvedValue({
      ok: true,
      value: detail({ id: VISA, name: 'Visa', type: 'credit_card', openingBalance: -3000000 }),
    });
    await renderAt(`/cuentas/${VISA}`);
    expect((await screen.findByLabelText('¿Cuánto debés?')).props.value).toBe('30.000');
  });

  it('archiva la cuenta', async () => {
    mocked.getAccount.mockResolvedValue({ ok: true, value: detail() });
    mocked.setAccountArchived.mockResolvedValue({ ok: true, value: undefined });
    const router = await renderAt(`/cuentas/${BANCO}`);

    await press(await screen.findByRole('button', { name: 'Archivar cuenta' }));
    expect(mocked.setAccountArchived).toHaveBeenCalledWith(BANCO, true);
    // Se entró por link, sin historial: vuelve al listado.
    expect(router.getPathname()).toBe('/cuentas');
  });

  it('una cuenta archivada no se edita y se puede desarchivar', async () => {
    mocked.getAccount
      .mockResolvedValueOnce({ ok: true, value: detail({ archivedAt: '2026-12-01T00:00:00Z' }) })
      .mockResolvedValueOnce({ ok: true, value: detail() });
    mocked.setAccountArchived.mockResolvedValue({ ok: true, value: undefined });
    await renderAt(`/cuentas/${BANCO}`);

    expect(await screen.findByText(/Esta cuenta está archivada/)).toBeTruthy();
    expect(screen.getByLabelText('Nombre').props.editable).toBe(false);
    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull();

    await press(screen.getByRole('button', { name: 'Desarchivar cuenta' }));
    expect(mocked.setAccountArchived).toHaveBeenCalledWith(BANCO, false);
    expect(await screen.findByRole('button', { name: 'Guardar' })).toBeTruthy();
  });

  it('un id que no es un uuid vuelve al listado', async () => {
    mocked.listAccounts.mockResolvedValue({ ok: true, value: [] });
    const router = await renderAt('/cuentas/cualquiera');
    expect(router.getPathname()).toBe('/cuentas');
  });
});
