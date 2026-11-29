import { useEffect, useId, useState } from 'react';

import { priorAuthApi, type PriorAuthPreview } from '../api/priorAuth';

type PreviewState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; preview: PriorAuthPreview };

export function VisitPriorAuthPreview({
  requestId, sessionId, initiallyOpen,
}: {
  requestId: string;
  sessionId: string;
  initiallyOpen: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const [state, setState] = useState<PreviewState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const contentId = useId();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void priorAuthApi.readPreview(requestId, sessionId).then((result) => {
      if (cancelled) return;
      setState(result.ok
        ? { kind: 'loaded', preview: result.value }
        : { kind: 'error', message: result.failure.message });
    });
    return () => { cancelled = true; };
  }, [open, requestId, sessionId, attempt]);

  return (
    <div className="mt-3">
      <button
        type="button"
        className="visit-text-action"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => {
          setState({ kind: 'loading' });
          setOpen(!open);
        }}
      >
        {open ? 'Hide request details' : 'View request details'}
      </button>
      <div id={contentId} hidden={!open} className="mt-3 space-y-3 border-t border-slate-200 pt-3">
        {open && state.kind === 'loading' && <p role="status">Loading request details…</p>}
        {open && state.kind === 'error' && (
          <div>
            <p role="status" className="text-red-800">{state.message}</p>
            <button type="button" className="visit-text-action mt-2" onClick={() => {
              setState({ kind: 'loading' });
              setAttempt((current) => current + 1);
            }}>Try again</button>
          </div>
        )}
        {open && state.kind === 'loaded' && <RequestContents preview={state.preview} />}
      </div>
    </div>
  );
}

function RequestContents({ preview }: { preview: PriorAuthPreview }) {
  const { planType, procedures, diagnoses, evidence } = preview;
  return (
    <>
      {planType && <p><strong>Plan</strong> {planType}</p>}
      <RequestCodes title="Requested procedures" system="CPT" entries={procedures} />
      <RequestCodes title="Supporting diagnoses" system="ICD-10-CM" entries={diagnoses} />
      <section>
        <h4 className="font-semibold text-teal-900">Clinical evidence and policy notes</h4>
        {evidence.length === 0 ? (
          <p className="mt-1 text-slate-600">No clinical evidence was included.</p>
        ) : (
          <ul className="mt-1 space-y-2">
            {evidence.map(({ criterion, text }, index) => (
              <li key={index} className="rounded-md bg-slate-50 p-2">
                {criterion && <p className="font-medium">{criterion}</p>}
                <p className="whitespace-pre-wrap">{text || 'No supporting documentation was included for this criterion.'}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function RequestCodes({
  title, system, entries,
}: {
  title: string;
  system: string;
  entries: PriorAuthPreview['procedures'];
}) {
  return (
    <section>
      <h4 className="font-semibold text-teal-900">{title}</h4>
      {entries.length === 0 ? (
        <p className="mt-1 text-slate-600">None included in the request.</p>
      ) : (
        <ul className="mt-1 space-y-1">
          {entries.map(({ code, description }, index) => (
            <li key={index}>{system} {code}{description && <span className="ml-2">{description}</span>}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
