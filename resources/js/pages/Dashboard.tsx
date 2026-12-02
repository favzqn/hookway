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

const statusStyles: Record<Delivery['status'], string> = {
    pending: 'bg-amber-100 text-amber-800',
    delivered: 'bg-emerald-100 text-emerald-800',
    failed: 'bg-red-100 text-red-800',
};

export default function Dashboard({ endpoints, deliveries, events }: Props) {
    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
            <header className="border-b border-zinc-200 bg-white">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                    <div>
                        <h1 className="text-lg font-semibold tracking-tight">Hookway</h1>
                        <p className="text-sm text-zinc-500">Webhook gateway — receive once, deliver everywhere.</p>
                    </div>
                    <code className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-600">POST /api/ingest/&#123;token&#125;</code>
                </div>
            </header>

            <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
                <section>
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Endpoints</h2>
                    {endpoints.length === 0 ? (
                        <p className="rounded border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-500">
                            No endpoints yet. Create one with{' '}
                            <code className="rounded bg-zinc-100 px-1">POST /api/endpoints</code>.
                        </p>
                    ) : (
                        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                            <table className="w-full text-sm">
                                <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
                                    <tr>
                                        <th className="px-4 py-2 font-medium">Name</th>
                                        <th className="px-4 py-2 font-medium">URL</th>
                                        <th className="px-4 py-2 font-medium">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {endpoints.map((endpoint) => (
                                        <tr key={endpoint.id} className="border-b border-zinc-100 last:border-0">
                                            <td className="px-4 py-2 font-medium">{endpoint.name}</td>
                                            <td className="px-4 py-2 font-mono text-xs text-zinc-600">{endpoint.url}</td>
                                            <td className="px-4 py-2">
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                                        endpoint.active ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-100 text-zinc-500'
                                                    }`}
                                                >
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
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Recent deliveries</h2>
                        <span className="text-xs text-zinc-400">{deliveries.length} shown</span>
                    </div>
                    {deliveries.length === 0 ? (
                        <p className="rounded border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-500">
                            Nothing delivered yet — send a payload to your ingest URL.
                        </p>
                    ) : (
                        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
                            <table className="w-full text-sm">
                                <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
                                    <tr>
                                        <th className="px-4 py-2 font-medium">#</th>
                                        <th className="px-4 py-2 font-medium">Event</th>
                                        <th className="px-4 py-2 font-medium">Endpoint</th>
                                        <th className="px-4 py-2 font-medium">Status</th>
                                        <th className="px-4 py-2 font-medium">Attempts</th>
                                        <th className="px-4 py-2 font-medium">Response</th>
                                        <th className="px-4 py-2 font-medium"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deliveries.map((delivery) => (
                                        <tr key={delivery.id} className="border-b border-zinc-100 last:border-0">
                                            <td className="px-4 py-2 text-zinc-500">{delivery.id}</td>
                                            <td className="px-4 py-2 text-zinc-500">#{delivery.event_id}</td>
                                            <td className="px-4 py-2 text-zinc-500">#{delivery.endpoint_id}</td>
                                            <td className="px-4 py-2">
                                                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[delivery.status]}`}>
                                                    {delivery.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2 text-zinc-600">{delivery.attempts}</td>
                                            <td className="px-4 py-2 font-mono text-xs text-zinc-600">
                                                {delivery.response_status ?? '—'}
                                                {delivery.error ? (
                                                    <span className="ml-2 text-red-600" title={delivery.error}>
                                                        {delivery.error}
                                                    </span>
                                                ) : null}
                                            </td>
                                            <td className="px-4 py-2 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(`/api/deliveries/${delivery.id}/replay`)}
                                                    className="rounded border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50"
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
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Latest events</h2>
                    <div className="space-y-2">
                        {events.map((event) => (
                            <div key={event.id} className="rounded-lg border border-zinc-200 bg-white p-4">
                                <div className="mb-1 flex items-center justify-between text-xs text-zinc-400">
                                    <span>
                                        Event #{event.id} · {new Date(event.created_at).toLocaleString()}
                                    </span>
                                </div>
                                <pre className="overflow-x-auto rounded bg-zinc-50 p-3 text-xs text-zinc-700">
                                    {JSON.stringify(event.payload, null, 2)}
                                </pre>
                            </div>
                        ))}
                        {events.length === 0 && (
                            <p className="rounded border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-500">
                                No events yet.
                            </p>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}
