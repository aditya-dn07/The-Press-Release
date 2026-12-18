import QueueAge from './QueueAge';
import Link from 'next/link';
import AdminIcon from './AdminIcon';
import { staffRead } from '@/lib/staff-server';
import { statusLabel, type Status } from '@/lib/releases';

type Dashboard = {overview:[number,number,{action:string;createdAt:string}[]]|null; counts: Partial<Record<Status, number>>; total: number; attention: { id: string; slug: string;releaseVersionRows:{submittedAt:string}[]; title: string; status: Status; organisation: { name: string } }[] };
export default async function AdminOverview() {
  const [{counts, total, attention, overview}, {administrator}] = await Promise.all([
    staffRead<Dashboard>('dashboard'), staffRead<{administrator:boolean}>('context'),
  ]);
  const awaiting = (counts.Submitted ?? 0) + (counts.Resubmitted ?? 0);
  const stages = [
    { label: 'Awaiting review', value: awaiting, color: '#4275e7' },
    { label: 'In review', value: counts.InReview ?? 0, color: '#8c6cdb' },
    { label: 'Approved', value: counts.Approved ?? 0, color: '#39a7b5' },
    { label: 'Scheduled', value: counts.Scheduled ?? 0, color: '#d69b2f' },
    { label: 'Published', value: counts.Published ?? 0, color: '#279b77' },
    { label: 'Changes requested', value: counts.ChangesRequested ?? 0, color: '#dc7d57' },
    { label: 'Rejected / withdrawn', value: (counts.Rejected ?? 0) + (counts.Withdrawn ?? 0), color: '#8a96a9' },
  ];
  let start = 0;
  const segments = stages.map(stage => { const end = start + (total ? stage.value / total * 100 : 0), segment = `${stage.color} ${start}% ${end}%`; start = end; return segment; });
  const metrics = [
    { label: 'Awaiting review', value: awaiting, detail: 'New & resubmitted releases', icon: 'file', tone: 'blue', status: '' },
    { label: 'In review', value: counts.InReview ?? 0, detail: 'Currently with the editorial team', icon: 'book', tone: 'purple', status: 'InReview' },
    { label: 'Scheduled', value: counts.Scheduled ?? 0, detail: 'Approved for future publication', icon: 'clock', tone: 'amber', status: 'Scheduled' },
    { label: 'Published', value: counts.Published ?? 0, detail: 'Releases with published status', icon: 'check', tone: 'green', status: 'Published' },
  ];
  return <section className="admin-overview" aria-label="Publishing overview">
    {administrator&&<nav className="publisher-tools" aria-label="Publishing shortcuts">
      <Link href="/admin/publishers" prefetch={false}>Manage publishers</Link>
      <Link href="/admin/articles" prefetch={false}>All articles</Link>
    </nav>}
    {overview&&<div className="desk-overview">
      <Link href="/admin/publishers?status=pending_verification"><strong>{overview[0]}</strong> pending verifications</Link>
      <Link href="/admin/readers"><strong>{overview[1]}</strong> new accounts in 7 days</Link>
      <details><summary>Recent activity</summary>{overview[2].map((e,i)=><p key={i}>{e.action.replaceAll('_',' ')} · {new Date(e.createdAt).toLocaleString('en-NZ',{timeZone:'Pacific/Auckland'})} NZ</p>)}</details>
    </div>}
    <div className="admin-metric-grid">{metrics.map(metric => <Link href={"/admin/review" + (metric.status ? "?status=" + metric.status : "")} prefetch={false} className="admin-stat-card" key={metric.label} data-tone={metric.tone}><div className="admin-stat-top"><span>{metric.label}</span><span className="admin-stat-icon"><AdminIcon name={metric.icon}/></span></div><strong>{metric.value.toLocaleString('en-NZ')}</strong><div className="admin-stat-bottom"><span>{metric.detail}</span><AdminIcon name="arrow" size={15}/></div></Link>)}</div>
    <div className="admin-overview-panels">
      <section className="admin-surface admin-pipeline"><div className="admin-surface-heading"><div><h2>Release pipeline</h2><p>Current status across your visible submissions</p></div><span className="admin-data-label"><span/>Current records</span></div><div className="admin-pipeline-body"><span className="sr-only">{total.toLocaleString("en-NZ")} total visible submissions.</span><div className="admin-donut" style={{ background: total ? `conic-gradient(${segments.join(',')})` : '#e9edf4' }} aria-hidden="true"><div><strong>{total.toLocaleString('en-NZ')}</strong><span>Total submissions</span></div></div><ul className="admin-pipeline-legend">{stages.map(stage => <li key={stage.label}><span className="admin-chart-dot" style={{ background: stage.color }}/><span>{stage.label}</span><strong>{stage.value.toLocaleString('en-NZ')}</strong></li>)}</ul></div></section>
      <section className="admin-surface admin-attention"><div className="admin-surface-heading"><div><h2>Needs attention</h2><p>Oldest updates first · highlighted after 24 hours</p></div><Link href="/admin/review" prefetch={false} aria-label="View review queue"><AdminIcon name="arrow" size={18}/></Link></div>{attention.length ? <ul>{attention.map(item => <li key={item.id}><span className="admin-attention-icon"><AdminIcon name="file" size={17}/></span><div><Link href={'/admin/releases/' + item.slug} prefetch={false}>{item.title}</Link><p>{item.organisation.name}</p><QueueAge submitted={item.releaseVersionRows[0]?.submittedAt}/></div><span className="status-chip" data-status={item.status}>{statusLabel[item.status]}</span></li>)}</ul> : <div className="admin-empty"><span className="admin-empty-icon"><AdminIcon name="check" size={25}/></span><strong>You’re all caught up</strong><p>New submissions will appear here when they need review.</p><Link href="/admin/review" prefetch={false}>View all submissions <AdminIcon name="arrow" size={15}/></Link></div>}</section>
    </div>
  </section>;
}
