import { useCallback, useEffect, useState } from 'react';

import { RESEND_COOLDOWN_SECONDS, secondsUntil } from '../domain/credentials';

/**
 * Espera para "Reenviar código". Arranca al montar la pantalla (el código se acaba de mandar)
 * y otra vez con `restart` después de cada reenvío.
 */
export function useResendCooldown(seconds = RESEND_COOLDOWN_SECONDS) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    const tick = () => setRemaining(secondsUntil(endsAt, Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  const restart = useCallback(() => setEndsAt(Date.now() + seconds * 1000), [seconds]);

  return { remaining, canResend: remaining === 0, restart };
}
