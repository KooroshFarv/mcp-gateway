'use client';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export function UserChart({ data }: { data: { user: string; calls: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data}>
        <XAxis dataKey="user" stroke="#a1a1aa" fontSize={12} />
        <YAxis allowDecimals={false} stroke="#a1a1aa" fontSize={12} />
        <Tooltip cursor={{ fill: '#27272a' }} contentStyle={{ background: '#18181b', border: '1px solid #3f3f46' }} />
        <Bar dataKey="calls" fill="#34d399" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}