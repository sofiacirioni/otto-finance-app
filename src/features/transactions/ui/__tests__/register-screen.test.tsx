import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { ThemeProvider } from '@/components/theme-provider';
import * as accountsRepo from '@/features/accounts/data/accounts-repository';
import type { Account } from '@/features/accounts';

import * as repo from '../../data/transactions-repository';
import { RegisterScreen } from '../register-screen';

jest.mock('@/features/accounts/data/accounts-repository', () => ({
  listAccounts: jest.fn(),
}));

jest.mock('../../data/transactions-repository', () => ({
  listMovementCategories: jest.fn(),
  registerMovement: jest.fn(),
}));

// El calendario es nativo (@expo/ui): no hace falta en estas pruebas.
jest.mock('@expo/ui/community/datetime-picker', () => ({ DateTimePicker: () => null }));

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: () => {} },
}));

const accountsMock = jest.mocked(accountsRepo);
const mocked = jest.mocked(repo);

const ids = {
  bank: 'aaaaaaaa-0000-4000-8000-000000000001',
  wallet: 'aaaaaaaa-0000-4000-8000-000000000002',
  usd: 'aaaaaaaa-0000-4000-8000-000000000003',
  old: 'aaaaaaaa-0000-4000-8000-000000000004',
  groceries: 'bbbbbbbb-0000-4000-8000-000000000001',
  salary: 'bbbbbbbb-0000-4000-8000-000000000002',
  conversion: 'bbbbbbbb-0000-4000-8000-000000000003',
};

const account = (id: string, name: string, overrides: Partial<Account> = {}): Account => ({
  id,
  name,
  type: 'bank',
  currency: 'ARS',
  archivedAt: null,
  balance: 0,
  ...overrides,
});

const accounts: Account[] = [
  account(ids.bank, 'Banco'),
  account(ids.wallet, 'Mercado Pago', { type: 'wallet' }),
  account(ids.usd, 'Dólares', { type: 'cash', currency: 'USD' }),
  account(ids.old, 'Caja vieja', { archivedAt: '2026-12-01T00:00:00Z' }),
];

const renderRegister = () =>
  renderRouter(
    {
      _layout: () => (
        <ThemeProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      ),
      registrar: RegisterScreen,
      'cuentas/nueva': () => <Text>Nueva cuenta</Text>,
    },
    { initialUrl: '/registrar' },
  );

const press = (element: Parameters<typeof fireEvent.press>[0]) =>
  act(async () => fireEvent.press(element));
const type = (element: Parameters<typeof fireEvent.changeText>[0], text: string) =>
  act(async () => fireEvent.changeText(element, text));

/** Abre la fila (por su etiqueta) y elige una opción de la hoja. */
async function choose(row: string, option: string) {
  await press(screen.getByRole('button', { name: new RegExp(`^${row}:`) }));
  await press(screen.getByRole('radio', { name: new RegExp(`^${option}`) }));
}

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });

beforeEach(() => {
  jest.clearAllMocks();
  accountsMock.listAccounts.mockResolvedValue({ ok: true, value: accounts });
  mocked.listMovementCategories.mockResolvedValue({
    ok: true,
    value: {
      categories: [
        { id: ids.groceries, name: 'Supermercado', kind: 'expense' },
        { id: ids.salary, name: 'Sueldo', kind: 'income' },
      ],
      conversionCategoryId: ids.conversion,
    },
  });
  mocked.registerMovement.mockResolvedValue({ ok: true, value: 'tx-1' });
});

describe('RegisterScreen', () => {
  it('muestra la mascota, el globo y la tarjeta vacía con Guardar deshabilitado', async () => {
    await renderRegister();

    expect(await screen.findByText('¿Qué querés registrar?')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Nuevo movimiento' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Gasto' }).props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(screen.getByRole('button', { name: 'Fecha: Hoy' })).toBeTruthy();
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('registra un gasto, la mascota festeja y la tarjeta queda vacía', async () => {
    const router = await renderRegister();
    await type(await screen.findByLabelText('Monto'), '5.000');
    await type(screen.getByLabelText('Descripción'), 'verdulería');
    await choose('Categoría', 'Supermercado');
    await choose('Cuenta', 'Mercado Pago');
    await press(saveButton());

    expect(mocked.registerMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'verdulería',
        entries: [
          { account_id: ids.wallet, amount: -500000, currency: 'ARS' },
          { category_id: ids.groceries, amount: 500000, currency: 'ARS' },
        ],
      }),
    );
    expect(await screen.findByText('¡Excelente! ¿Querés registrar otro?')).toBeTruthy();
    expect(screen.getByLabelText('Monto').props.value).toBe('');
    expect(screen.getByRole('button', { name: 'Categoría: Elegí una categoría' })).toBeTruthy();
    expect(router.getPathname()).toBe('/registrar');
  });

  it('al editar después de guardar, la mascota vuelve a preguntar', async () => {
    await renderRegister();
    await type(await screen.findByLabelText('Monto'), '100');
    await choose('Categoría', 'Supermercado');
    await choose('Cuenta', 'Banco');
    await press(saveButton());
    expect(await screen.findByText('¡Excelente! ¿Querés registrar otro?')).toBeTruthy();

    await type(screen.getByLabelText('Monto'), '200');
    expect(screen.getByText('¿Qué querés registrar?')).toBeTruthy();
  });

  it('las cuentas archivadas no se ofrecen', async () => {
    await renderRegister();
    await press(await screen.findByRole('button', { name: /^Cuenta:/ }));

    const names = screen.getAllByRole('radio').map((r) => r.props.accessibilityLabel as string);
    expect(names).toEqual(expect.arrayContaining(['Banco, ARS', 'Dólares, USD']));
    expect(names.some((name) => name.startsWith('Caja vieja'))).toBe(false);
  });

  it('la categoría ofrece solo las del tipo elegido', async () => {
    await renderRegister();
    await press(await screen.findByRole('radio', { name: 'Ingreso' }));
    await press(screen.getByRole('button', { name: /^Categoría:/ }));

    expect(screen.getByRole('radio', { name: 'Sueldo' })).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Supermercado' })).toBeNull();
  });

  it('marca lo que falta al guardar y no llama a la base', async () => {
    await renderRegister();
    await type(await screen.findByLabelText('Monto'), '100');
    await press(saveButton());

    expect(screen.getByText('Elegí una categoría.')).toBeTruthy();
    expect(screen.getByText('Elegí una cuenta.')).toBeTruthy();
    expect(mocked.registerMovement).not.toHaveBeenCalled();
  });

  it('en una transferencia, el destino no ofrece la cuenta de origen', async () => {
    await renderRegister();
    await press(await screen.findByRole('radio', { name: 'Transferencia' }));
    await choose('Origen', 'Banco');
    await press(screen.getByRole('button', { name: /^Destino:/ }));

    const sheet = screen.getByRole('header', { name: 'Cuenta de destino' }).parent!;
    expect(within(sheet).queryByRole('radio', { name: /^Banco/ })).toBeNull();
    expect(within(sheet).getByRole('radio', { name: /^Mercado Pago/ })).toBeTruthy();
  });

  it('una transferencia entre monedas pide los dos montos y muestra la cotización', async () => {
    await renderRegister();
    await press(await screen.findByRole('radio', { name: 'Transferencia' }));
    await choose('Origen', 'Banco');
    await choose('Destino', 'Dólares');

    await type(screen.getByLabelText('Monto que sale de Banco'), '120.000');
    await type(screen.getByLabelText('Monto que entra en Dólares'), '100');
    expect(screen.getByText('Cotización: $ 1.200 por US$ 1')).toBeTruthy();

    await press(saveButton());
    expect(mocked.registerMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Cambio de moneda',
        entries: [
          { account_id: ids.bank, amount: -12000000, currency: 'ARS' },
          { category_id: ids.conversion, amount: 12000000, currency: 'ARS' },
          { category_id: ids.conversion, amount: -10000, currency: 'USD' },
          { account_id: ids.usd, amount: 10000, currency: 'USD' },
        ],
      }),
    );
  });

  it('si la base rechaza el movimiento, la mascota lo dice y la tarjeta conserva lo cargado', async () => {
    mocked.registerMovement.mockResolvedValue({
      ok: false,
      failure: { kind: 'form', message: 'Esa cuenta está archivada. Elegí otra.' },
    });
    await renderRegister();
    await type(await screen.findByLabelText('Monto'), '100');
    await choose('Categoría', 'Supermercado');
    await choose('Cuenta', 'Banco');
    await press(saveButton());

    expect(await screen.findByText('Esa cuenta está archivada. Elegí otra.')).toBeTruthy();
    expect(screen.getByLabelText('Monto').props.value).toBe('100');
  });

  it('sin cuentas activas invita a crear una', async () => {
    accountsMock.listAccounts.mockResolvedValue({
      ok: true,
      value: [account(ids.old, 'Caja vieja', { archivedAt: '2026-12-01T00:00:00Z' })],
    });
    const router = await renderRegister();

    await press(await screen.findByRole('button', { name: 'Agregar cuenta' }));
    expect(router.getPathname()).toBe('/cuentas/nueva');
  });
});
