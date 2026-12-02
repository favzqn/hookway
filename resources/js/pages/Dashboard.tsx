// Direction after unslop by @heydamir (CC BY 4.0): dispatch-board manifest,
// quiet chrome, one signal system (status + attempt dots), mono for IDs.
import { router } from '@inertiajs/react';

interface Endpoint {
    id: number;
    name: string;
    url: string;
    active: boolean;
    created_at: string;
}

interface Delivery {
    id: number;
    event_id: number;
    endpoint_id: number;
    status: 'pending' | 'delivered' | 'failed';
    attempts: number;
    response_status: number | null;
    error: string | null;
    created_at: string;
}

interface Event {
    id: number;
    payload: unknown;
    created_at: string;
}

interface Props {
    endpoints: Endpoint[];
    deliveries: Delivery[];
    events: Event[];
}

const signal: Record<Delivery['status'], { dot: string; label: string }> = {
    pending: { dot: 'bg-amber-500', label: 'text-amber-700' },
    delivered: { dot: 'bg-emerald-600', label: 'text-emerald-700' },
    failed: { dot: 'bg-red-600', label: 'text-red-700' },
};

function formatStamp(iso: string): string {
    const d = new Date(iso);
    return `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
}

function SectionLabel({ children, note }: { children: React.ReactNode; note?: string }) {
    return (
        <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[13px] font-medium text-zinc-500">{children}</h2>
            {note && <span className="text-xs tabular-nums text-zinc-400">{note}</span>}
        </div>
    );
}

function StatusSignal({ status }: { status: Delivery['status'] }) {
    return (
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${signal[status].label}`}>
            <span className={`size-1.5 rounded-full ${signal[status].dot}`} aria-hidden />
            {status}
        </span>
    );
}

function AttemptDots({ attempts }: { attempts: number }) {
    const shown = Math.min(Math.max(attempts, 1), 5);
    return (
        <span className="inline-flex items-center gap-1" title={`${attempts} attempt${attempts === 1 ? '' : 's'}`}>
            <span className="flex gap-0.5" aria-hidden>
                {Array.from({ length: shown }, (_, i) => (
                    <span key={i} className="size-1.5 rounded-full bg-zinc-800" />
                ))}
            </span>
            <span className="ml-1 text-xs tabular-nums text-zinc-500">{attempts}</span>
        </span>
    );
}

export default function Dashboard({ endpoints, deliveries, events }: Props) {
    const endpointName = (id: number) => endpoints.find((e) => e.id === id)?.name ?? `#${id}`;

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
            <header className="border-b border-zinc-200 bg-white">
                <div className="mx-auto flex max-w-5xl items-center justify-between gap-6 px-6 py-5">
                    <div>
                        <h1 className="text-[17px] font-semibold tracking-tight">Hookway</h1>
                        <p className="text-[13px] text-zinc-500">Receive once, deliver everywhere</p>
                    </div>
                    <code className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-600">
                        POST /api/ingest/{'{token}'}
                    </code>
                </div>
            </header>

            <main className="mx-auto max-w-5xl space-y-10 px-6 py-10">
                <section>
                    <SectionLabel note={`${endpoints.length} total`}>Endpoints</SectionLabel>
                    {endpoints.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-5 text-sm text-zinc-500">
                            No endpoints yet — create one with <code className="rounded bg-zinc-100 px-1 font-mono text-xs">POST /api/endpoints</code>
                        </p>
                    ) : (
                        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                            <table className="w-full text-sm tabular-nums">
                                <thead>
                                    <tr className="border-b border-zinc-200 text-left text-xs font-medium text-zinc-500">
                                        <th className="px-4 py-2.5 font-medium">Name</th>
                                        <th className="px-4 py-2.5 font-medium">URL</th>
                                        <th className="px-4 py-2.5 text-right font-medium">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {endpoints.map((endpoint) => (
                                        <tr key={endpoint.id} className="border-b border-zinc-100 last:border-0">
                                            <td className="px-4 py-3 font-medium">{endpoint.name}</td>
                                            <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                                                <span className="block max-w-md truncate" title={endpoint.url}>{endpoint.url}</span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600">
                                                    <span className={`size-1.5 rounded-full ${endpoint.active ? 'bg-emerald-600' : 'bg-zinc-300'}`} aria-hidden />
                                                    {endpoint.active ? 'active' : 'paused'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section>
                    <SectionLabel note={`${deliveries.length} shown`}>Recent deliveries</SectionLabel>
                    {deliveries.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-5 text-sm text-zinc-500">
                            No deliveries yet — POST a payload to your ingest URL
                        </p>
                    ) : (
                        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                            <table className="w-full text-sm tabular-nums">
                                <thead>
                                    <tr className="border-b border-zinc-200 text-left text-xs font-medium text-zinc-500">
                                        <th className="px-4 py-2.5 font-medium">ID</th>
                                        <th className="px-4 py-2.5 font-medium">Route</th>
                                        <th className="px-4 py-2.5 font-medium">Status</th>
                                        <th className="px-4 py-2.5 font-medium">Attempts</th>
                                        <th className="px-4 py-2.5 font-medium">Response</th>
                                        <th className="px-4 py-2.5"><span className="sr-only">Actions</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deliveries.map((delivery) => (
                                        <tr key={delivery.id} className="border-b border-zinc-100 last:border-0">
                                            <td className="px-4 py-3 font-mono text-xs text-zinc-500">{delivery.id}</td>
                                            <td className="px-4 py-3 text-zinc-700">
                                                <span className="font-mono text-xs text-zinc-400">#{delivery.event_id}</span>
                                                <span className="mx-1.5 text-zinc-300" aria-hidden>→</span>
                                                {endpointName(delivery.endpoint_id)}
                                            </td>
                                            <td className="px-4 py-3"><StatusSignal status={delivery.status} /></td>
                                            <td className="px-4 py-3"><AttemptDots attempts={delivery.attempts} /></td>
                                            <td className="max-w-56 px-4 py-3">
                                                {delivery.error ? (
                                                    <span className="block truncate font-mono text-xs text-red-700" title={delivery.error}>
                                                        {delivery.error.replace(/^.*failed: /, '')}
                                                    </span>
                                                ) : (
                                                    <span className="font-mono text-xs text-zinc-600">{delivery.response_status ?? '—'}</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(`/api/deliveries/${delivery.id}/replay`)}
                                                    className="rounded-md border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900"
                                                >
                                                    Replay
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section>
                    <SectionLabel>Events</SectionLabel>
                    {events.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-5 text-sm text-zinc-500">No events yet</p>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {events.map((event) => (
                                <article key={event.id} className="rounded-lg border border-zinc-200 bg-white p-4">
                                    <div className="mb-2 flex items-baseline justify-between font-mono text-xs text-zinc-400">
                                        <span className="text-zinc-600">#{event.id}</span>
                                        <span>{formatStamp(event.created_at)}</span>
                                    </div>
                                    <pre className="max-h-44 overflow-auto rounded-md bg-zinc-50 p-3 font-mono text-xs leading-relaxed text-zinc-700">
                                        {JSON.stringify(event.payload, null, 2)}
                                    </pre>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
