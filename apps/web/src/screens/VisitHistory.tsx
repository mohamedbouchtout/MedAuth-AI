import { resolveLaunch } from '@medauth/fhir-client';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { fhirApi } from '../api/fhirClient';
import { readVisitHistory, type SavedVisit } from '../api/sessions';
import { VisitPriorAuth, VisitSoapPreview } from '../components/VisitResults';
import { NO_PROVIDER_MESSAGE } from './PatientPicker';

type HistoryState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; providerId: string; visits: SavedVisit[]; nextCursor: string | null };

const visitDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function VisitHistory({ launchId }: { launchId: string }) {
  const [state, setState] = useState<HistoryState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<SavedVisit | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageError, setPageError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await resolveLaunch(fhirApi, launchId);
      if (cancelled) return;
      if (result.kind === 'failed' || result.kind === 'no-provider') {
        setState({
          kind: 'error',
          message: result.kind === 'failed' ? result.failure.message : NO_PROVIDER_MESSAGE,
        });
        return;
      }
      const providerId = result.kind === 'resolved' ? result.subject.providerId : result.providerId;
      const page = await readVisitHistory(providerId);
      if (!cancelled) setState({ kind: 'loaded', providerId, ...page });
    }

    void load().catch(() => {
      if (!cancelled) setState({ kind: 'error', message: 'Visit history could not be loaded.' });
    });
    return () => { cancelled = true; };
  }, [launchId, attempt]);

  async function loadMore() {
    if (state.kind !== 'loaded' || state.nextCursor === null || loadingMore) return;
    setLoadingMore(true);
    setPageError(false);
    try {
      const page = await readVisitHistory(state.providerId, state.nextCursor);
      setState({ ...state, visits: [...state.visits, ...page.visits], nextCursor: page.nextCursor });
    } catch {
      setPageError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <main className="visit-workspace px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Visits</h1>
          <Link className="visit-action" to="/">New visit</Link>
        </header>
        {state.kind === 'loading' && <p role="status">Loading visit history…</p>}
        {state.kind === 'error' && (
          <section className="visit-panel">
            <p role="alert">{state.message}</p>
            <button type="button" className="visit-text-action mt-2" onClick={() => {
              setState({ kind: 'loading' });
              setAttempt((current) => current + 1);
            }}>Try again</button>
          </section>
        )}
        {state.kind === 'loaded' && (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]">
            <section className="visit-panel" aria-label="Completed visits">
              <h2 className="visit-panel-title">Completed visits</h2>
              {state.visits.length === 0 && <p className="mt-3 text-sm">No completed visits yet.</p>}
              <ul className="mt-2 divide-y divide-slate-200">
                {state.visits.map((visit) => (
                  <li key={visit.sessionId}>
                    <button
                      type="button"
                      aria-pressed={selected?.sessionId === visit.sessionId}
                      className="visit-choice w-full rounded-md px-2 py-3 text-left text-sm font-medium"
                      onClick={() => setSelected(visit)}
                    >
                      <time dateTime={visit.startedAt}>{visitDate.format(new Date(visit.startedAt))}</time>
                    </button>
                  </li>
                ))}
              </ul>
              {pageError && <p role="alert" className="mt-2 text-sm text-red-800">Older visits could not be loaded.</p>}
              {state.nextCursor !== null && (
                <button type="button" className="visit-text-action mt-3" disabled={loadingMore} onClick={() => void loadMore()}>
                  {loadingMore ? 'Loading…' : 'Load older visits'}
                </button>
              )}
            </section>
            {selected && (
              <section key={selected.sessionId} className="min-w-0 space-y-3" aria-label="Saved encounter">
                <div className="visit-panel">
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="visit-panel-title">SOAP note</h2>
                    <Link className="visit-text-action" to={`/notes/${selected.sessionId}`}>Review note</Link>
                  </div>
                  <VisitSoapPreview sessionId={selected.sessionId} />
                </div>
                <VisitPriorAuth providerId={state.providerId} sessionId={selected.sessionId} />
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
