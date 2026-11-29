import { useNote } from '../hooks/useNote';
import { usePriorAuthQueue } from '../hooks/usePriorAuthQueue';
import { queueEntryView } from '../priorAuth/queue';
import { VisitPriorAuthPreview } from './VisitPriorAuthPreview';

export function VisitSoapPreview({ sessionId }: { sessionId: string }) {
  const { state, retry } = useNote(sessionId);

  if (state.kind === 'loaded') {
    const { note } = state;
    const sections = [
      ['Subjective', note.soapSubjective],
      ['Objective', note.soapObjective],
      ['Assessment', note.soapAssessment],
      ['Plan', note.soapPlan],
    ] as const;

    return (
      <div>
        <p className="mb-2 text-xs font-medium text-teal-800">
          {note.reviewedByProvider ? 'Reviewed by clinician' : 'Draft for clinician review'}
        </p>
        <dl className="divide-y divide-slate-200">
          {sections.map(([label, value]) => (
            <div key={label} className="py-3">
              <dt className="text-sm font-semibold text-teal-900">{label}</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                {value?.trim() ? value : 'No content recorded.'}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  const canRetry = state.kind === 'error' || (state.kind === 'pending' && state.exhausted);
  let message = 'Preparing the SOAP note…';
  if (state.kind === 'missing') message = 'The visit could not be found.';
  if (state.kind === 'error') message = state.failure.message;
  if (state.kind === 'pending' && state.exhausted) message = 'The SOAP note is still pending.';

  return (
    <div>
      <p role="status" className="text-sm text-slate-600">{message}</p>
      {canRetry && <button type="button" className="visit-text-action mt-2" onClick={retry}>Check again</button>}
    </div>
  );
}

export function VisitPriorAuth({ providerId, sessionId }: { providerId: string; sessionId: string }) {
  const { state, refresh, loadMore } = usePriorAuthQueue(providerId, { sessionId });
  const requests = state.kind === 'loaded'
    ? state.requests.filter((request) => request.sessionId === sessionId)
    : [];

  return (
    <section className="visit-panel" aria-label="Prior authorization requests for this visit">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="visit-panel-title">Requests for this visit</h3>
        <button type="button" className="visit-text-action" onClick={refresh} disabled={state.kind === 'loading'}>
          Refresh
        </button>
      </div>
      {state.kind === 'loading' && <p role="status" className="mt-2 text-sm text-slate-600">Checking for requests…</p>}
      {state.kind === 'error' && <p role="status" className="mt-2 text-sm text-red-800">{state.failure.message}</p>}
      {state.kind === 'loaded' && (
        <>
          {requests.length === 0 && (
            <p className="mt-2 text-sm text-slate-600">
              {state.nextCursor === null
                ? 'No requests are available for this visit yet. Refresh to check for updates.'
                : 'No requests for this visit on the pages loaded so far.'}
            </p>
          )}
          <ul className="divide-y divide-slate-200">
            {requests.map((request, index) => {
              const entry = queueEntryView(request);
              return (
                <li key={request.requestId} className="py-3 text-sm">
                  <p className="font-semibold text-teal-900">{entry.label}</p>
                  {request.payerName && <p className="mt-1 font-medium">{request.payerName}</p>}
                  <p className="mt-1 text-slate-600">{entry.detail}</p>
                  <VisitPriorAuthPreview requestId={request.requestId} sessionId={sessionId} initiallyOpen={index === 0} />
                </li>
              );
            })}
          </ul>
          {state.nextCursor !== null && (
            <button type="button" className="visit-text-action mt-2" onClick={loadMore} disabled={state.loadingMore}>
              {state.loadingMore ? 'Loading…' : 'Check more requests'}
            </button>
          )}
        </>
      )}
    </section>
  );
}
