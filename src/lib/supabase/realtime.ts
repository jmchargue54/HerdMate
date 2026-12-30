'use client';
import { browserClient } from './client';
/** Only mount on a future approved conversation screen. Always return cleanup. */
export function subscribeToApprovedConversation(conversationId: string, onMessage: () => void) {
  const db = browserClient();
  const channel = db
    .channel(`conversation:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      onMessage,
    )
    .subscribe();
  return () => {
    void db.removeChannel(channel);
  };
}
