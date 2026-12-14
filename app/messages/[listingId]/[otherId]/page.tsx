import { ConversationClient } from './ConversationClient';

export const dynamic = 'force-dynamic';

export default function ConversationPage({
  params,
}: {
  params: { listingId: string; otherId: string };
}) {
  return <ConversationClient listingId={params.listingId} otherId={params.otherId} />;
}
