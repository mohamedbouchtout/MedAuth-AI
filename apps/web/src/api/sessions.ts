/**
 * This app's binding of the shared session client.
 *
 * The client itself is `@medauth/session-client`, which `apps/mobile` and this
 * app both import — see that package's note for why one definition of
 * "re-mint, never re-start" is worth more than two tidy local copies. What stays
 * here is the one thing that is genuinely this app's: which host to talk to.
 *
 * `API_BASE_URL` is track-a-clinical. It is not `TRACK_B_RAG_URL`, which is a
 * different service, and not either WebSocket origin.
 */

import { createSessionsApi } from '@medauth/session-client';

import { API_BASE_URL } from '../config';

export type {
  ApiFailure,
  ApiResult,
  Session,
  SessionsApi,
  StartVisitInput,
} from '@medauth/session-client';

/** The client the nudge hook uses when none is injected. */
export const sessionsApi = createSessionsApi(API_BASE_URL);

export interface SavedVisit {
  sessionId: string;
  startedAt: string;
  endedAt: string;
}

export async function readVisitHistory(
  providerId: string,
  cursor: string | null = null,
): Promise<{ visits: SavedVisit[]; nextCursor: string | null }> {
  const query = new URLSearchParams({ provider_id: providerId });
  if (cursor !== null) query.set('cursor', cursor);
  const response = await fetch(`${API_BASE_URL}/sessions?${query}`);
  if (!response.ok) throw new Error('Visit history could not be loaded.');
  const { data } = await response.json() as {
    data: {
      visits: { session_id: string; started_at: string; ended_at: string }[];
      next_cursor: string | null;
    };
  };
  return {
    visits: data.visits.map((visit) => ({
      sessionId: visit.session_id,
      startedAt: visit.started_at,
      endedAt: visit.ended_at,
    })),
    nextCursor: data.next_cursor,
  };
}
