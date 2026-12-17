import { fireEvent, render } from '@testing-library/react-native';

import { Text } from '@/components/text';

import { FormCard } from '../form-card';

describe('FormCard', () => {
  it('muestra título, subtítulo, contenido, botón y pie', async () => {
    const { getByRole, getByText } = await render(
      <FormCard
        title="¡Que bueno verte!"
        subtitle="Ingresá tus credenciales"
        actionLabel="Ingresar"
        onAction={() => {}}
        footer={<Text>¿No tenés una cuenta?</Text>}
      >
        <Text>Campos</Text>
      </FormCard>,
    );
    expect(getByRole('header', { name: '¡Que bueno verte!' })).toBeTruthy();
    expect(getByText('Ingresá tus credenciales')).toBeTruthy();
    expect(getByText('Campos')).toBeTruthy();
    expect(getByRole('button', { name: 'Ingresar' })).toBeTruthy();
    expect(getByText('¿No tenés una cuenta?')).toBeTruthy();
  });

  it('sin subtítulo ni pie no los muestra', async () => {
    const { queryByText } = await render(
      <FormCard title="¡Listo!" actionLabel="Continuar" onAction={() => {}} />,
    );
    expect(queryByText('Ingresá tus credenciales')).toBeNull();
    expect(queryByText('¿No tenés una cuenta?')).toBeNull();
  });

  it('el botón llama a onAction y respeta actionDisabled', async () => {
    const onAction = jest.fn();
    const { getByRole, rerender } = await render(
      <FormCard title="Ingresar" actionLabel="Ingresar" onAction={onAction} />,
    );
    await fireEvent.press(getByRole('button', { name: 'Ingresar' }));
    expect(onAction).toHaveBeenCalledTimes(1);

    await rerender(
      <FormCard title="Ingresar" actionLabel="Ingresar" onAction={onAction} actionDisabled />,
    );
    await fireEvent.press(getByRole('button', { name: 'Ingresar' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
