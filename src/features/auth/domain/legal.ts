import { z } from 'zod';

export const legalDocumentIds = ['terms', 'privacy'] as const;
export const legalDocumentIdSchema = z.enum(legalDocumentIds);
export type LegalDocumentId = z.infer<typeof legalDocumentIdSchema>;

export type LegalDocument = {
  title: string;
  body: string;
  /** Texto provisorio: falta la redacción final. */
  pending: boolean;
};

// PENDIENTE: los dos textos son provisorios. Reemplazarlos por la redacción final antes de
// publicar la app y poner `pending: false`.
export const legalDocuments: Record<LegalDocumentId, LegalDocument> = {
  terms: {
    title: 'Términos y condiciones',
    pending: true,
    body: [
      'Otto es una app para registrar y ordenar tus finanzas personales. Usarla implica aceptar estos términos.',
      'Otto solo lee y registra la información que cargás vos: no hace pagos, transferencias ni inversiones, y no se conecta con tu home banking.',
      'La mascota informa sobre tus datos y resume noticias económicas, pero no da recomendaciones de inversión. Las decisiones sobre tu plata son tuyas.',
      'Sos responsable de mantener segura tu contraseña y de que los datos que cargás sean correctos.',
      'Podemos actualizar estos términos. Si el cambio es importante, te avisamos en la app.',
    ].join('\n\n'),
  },
  privacy: {
    title: 'Política de privacidad',
    pending: true,
    body: [
      'Guardamos tu mail y los movimientos, cuentas y categorías que cargás, para mostrarte tus finanzas.',
      'Cada usuario ve solo sus propios datos. No vendemos ni compartimos tu información con terceros para publicidad.',
      'Cuando usás la mascota, el texto o la voz que mandás se procesa en nuestros servidores para interpretar el pedido.',
      'Podés pedir que borremos tu cuenta y todos tus datos en cualquier momento.',
    ].join('\n\n'),
  },
};
