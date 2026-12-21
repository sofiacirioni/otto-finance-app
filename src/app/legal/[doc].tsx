import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { LegalScreen, legalDocumentIdSchema, legalDocuments } from '@/features/auth';

export default function LegalRoute() {
  const router = useRouter();
  const parsed = legalDocumentIdSchema.safeParse(useLocalSearchParams<{ doc: string }>().doc);
  if (!parsed.success) return <Redirect href="/" />;

  const { title, body, pending } = legalDocuments[parsed.data];
  return (
    <LegalScreen
      title={title}
      body={body}
      pending={pending}
      onAccept={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
