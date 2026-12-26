import { Suspense } from 'react';
import { getCallsPerUser, getRecentErrors, getSlowestTools, getSummary } from '@/lib/queries';
import { UserChart } from '@/components/UserChart';

export default function Page() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      <header>
        <h1 className="text-2xl font-semibold">MCP Gateway</h1>
        <p className="text-sm text-zinc-400">Tool calls in the last 7 days</p>
      </header>

      <Suspense fallback={<Box title="Overview">Loading…</Box>}>
        <Summary />
      </Suspense>

      <div className="grid gap-6 md:grid-cols-2">
        <Suspense fallback={<Box title="Calls per user">Loading…</Box>}>
          <CallsPerUser />
        </Suspense>
        <Suspense fallback={<Box title="Slowest tools">Loading…</Box>}>
          <SlowestTools />
        </Suspense>
      </div>

      <Suspense fallback={<Box title="Recent errors">Loading…</Box>}>
        <RecentErrors />
      </Suspense>
    </main>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
      <h2 className="mb-4 text-sm font-medium text-zinc-400">{title}</h2>
      {children}
    </section>
  );
}

async function Summary() {
  const s = await getSummary();
  const errorRate = s.total ? Math.round((s.errors / s.total) * 100) : 0;
  const stats = [
    { label: 'Total calls', value: s.total },
    { label: 'Error rate', value: `${errorRate}%` },
    { label: 'Avg duration', value: `${s.avgMs} ms` },
    { label: 'Active users', value: s.users },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="text-sm text-zinc-400">{stat.label}</p>
          <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

async function CallsPerUser() {
  const data = await getCallsPerUser();
  return (
    <Box title="Calls per user">
      <UserChart data={data} />
    </Box>
  );
}

async function SlowestTools() {
  const rows = await getSlowestTools();
  return (
    <Box title="Slowest tools (avg)">
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.server}.${r.tool}`} className="border-b border-zinc-800 last:border-0">
              <td className="py-2 font-mono">{r.server}.{r.tool}</td>
              <td className="py-2 text-right text-zinc-400">{r.calls} calls</td>
              <td className="py-2 text-right">{r.avgMs} ms</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Box>
  );
}

async function RecentErrors() {
  const rows = await getRecentErrors();
  return (
    <Box title="Recent errors">
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-400">No errors 🎉</p>
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-zinc-800 last:border-0">
                <td className="whitespace-nowrap py-2 pr-4 text-zinc-400">
                  {r.createdAt.toLocaleString('en-CA', { timeZone: 'America/Vancouver' })}
                </td>
                <td className="py-2 pr-4">{r.user}</td>
                <td className="py-2 pr-4 font-mono">{r.server}.{r.tool}</td>
                <td className="py-2 text-red-400">{r.error}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Box>
  );
}