/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, ArrowRight, Check, Download, ExternalLink, FileText, Filter, LifeBuoy, MessageSquare, Plus, RefreshCw, RotateCcw, Save, Search, Settings2, Sparkles, Store, Truck, UserPlus, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, count, laneNames, money, readable, useData, useRefresh, type Row, type Session } from '@/lib/api';
import { Avatar, Bubble, Button, ConfirmButton, Empty, ErrorState, Loading, Modal, PageHead, Panel, Pill, SearchField, Toggle } from '@/components/ui/uttara';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Reveal } from '@/motion';
import './workspace.css';

type Props = { page: string; session: Session };
type MaybeError = Error | null;

const role = (session: Session) => session.user.role;
const canEdit = (session: Session) => ['owner', 'support_lead'].includes(role(session));
const canManage = (session: Session) => role(session) === 'owner';
const isRestricted = (session: Session) => ['analyst', 'agent'].includes(role(session));

function asRows(value: unknown): Row[] {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    const record = value as Row;
    for (const key of ['rows', 'items', 'data', 'results']) if (Array.isArray(record[key])) return record[key];
  }
  return [];
}

function displayDate(value: unknown) {
  if (!value) return '—';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function displayTime(value: unknown) {
  if (!value) return '—';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'U';
}

function PageState({ loading, error, retry, children }: { loading: boolean; error?: MaybeError; retry?: () => void; children: ReactNode }) {
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} retry={retry} />;
  return <>{children}</>;
}

function Stat({ label, value, detail, tone = '' }: { label: string; value: ReactNode; detail?: string; tone?: string }) {
  return <div className={`stat-card ${tone}`}><span className="stat-label">{label}</span><strong className="stat-number">{value}</strong>{detail && <span className="muted">{detail}</span>}</div>;
}

function SectionLink({ to, children, active }: { to: string; children: ReactNode; active?: boolean }) {
  return <Link className={`tab ${active ? 'active' : ''}`} to={to}>{children}</Link>;
}

function EmptyWithLink({ title, description, to, label, onClear }: { title: string; description: string; to?: string; label?: string; onClear?: () => void }) {
  return <Empty title={title} description={description}>{onClear && <Button variant="primary" onClick={onClear}>{label || 'Clear search'}</Button>}{!onClear && to && label && <Link className="btn btn-primary" to={to}>{label}</Link>}</Empty>;
}

function OrdersPage({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row[]>('/orders');
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const parentRef = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => asRows(data).filter((order) => {
    const haystack = [order.number, order.customerName, order.city, order.awb].join(' ').toLowerCase();
    return haystack.includes(query.toLowerCase()) && (status === 'all' || order.status === status);
  }), [data, query, status]);
  const virtualizer = useVirtualizer({ count: rows.length, getScrollElement: () => parentRef.current, estimateSize: () => 64, overscan: 8 });

  function exportCsv() {
    const escape = (value: unknown) => {
      const text = String(value ?? '').replace(/"/g, '""');
      const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safe}"`;
    };
    const csv = [['Order', 'Customer', 'City', 'Status', 'Total', 'Courier', 'AWB', 'Date'], ...rows.map((row) => [row.number, row.customerName, row.city, readable(row.status), money(row.totalPaise), row.courier, row.awb, displayDate(row.date)])].map((line) => line.map(escape).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'uttara-orders.csv'; anchor.click(); URL.revokeObjectURL(url);
    toast.success('Orders exported');
  }

  return <div className="workspace-page">
    <PageHead eyebrow="Commerce" title="Orders" description="Find an order, inspect delivery context, and keep customers moving."><Button variant="secondary" onClick={exportCsv}><Download size={16} /> Export CSV</Button></PageHead>
    <div className="stat-grid"><Stat label="Orders in view" value={count(rows.length)} detail={query || status !== 'all' ? 'Filtered results' : 'Last 90 days'} /><Stat label="COD pending" value={count(rows.filter((row) => row.codStatus === 'pending').length)} tone="waiting" /><Stat label="Needs attention" value={count(rows.filter((row) => ['delivery_failed', 'rto', 'cancelled'].includes(row.status)).length)} tone="alert" /></div>
    <Panel title="Order ledger" subtitle="Virtualized for fast lookup across a growing demo workspace." action={<div className="toolbar-actions"><SearchField value={query} onChange={setQuery} placeholder="Search order, customer or AWB" /><label className="select-wrap"><Filter size={14} /><select aria-label="Filter orders by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'rto', 'returned'].map((item) => <option key={item} value={item}>{readable(item)}</option>)}</select></label></div>}>
      <PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Orders could not be loaded.')) : null} retry={() => void refetch()}>
        {rows.length === 0 ? <EmptyWithLink title="No orders match that search" description="Try an order number, customer name, city, or AWB." label="Clear search" onClear={() => { setQuery(''); setStatus('all'); }} /> : <div className="table-wrap virtual-table" ref={parentRef}><table className="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Payment</th><th className="numeric">Total</th><th>Courier</th><th>Placed</th></tr></thead></table><div className="virtual-scroll" style={{ height: Math.min(560, Math.max(240, rows.length * 64)), position: 'relative' }}><div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>{virtualizer.getVirtualItems().map((item) => { const order = rows[item.index]; return <button type="button" className="virtual-row" key={order.id || item.key} style={{ transform: `translateY(${item.start}px)` }} onClick={() => navigate(`/app/orders/${order.id}`)}><span className="mono">{order.number || '—'}</span><span><strong>{order.customerName || 'Unknown customer'}</strong><small>{order.city || '—'}</small></span><span><Pill status={order.status}>{readable(order.status)}</Pill></span><span><Pill status={order.codStatus || order.paymentMode}>{order.paymentMode === 'cod' ? readable(order.codStatus || 'pending') : 'Prepaid'}</Pill></span><span className="numeric">{money(order.totalPaise)}</span><span>{order.courier || '—'}<small className="mono">{order.awb || '—'}</small></span><span className="muted">{displayDate(order.date)}</span></button>; })}</div></div></div>}
      </PageState>
    </Panel>
  </div>;
}

function OrderDetail({ session }: { session: Session }) {
  const { id, orderId } = useParams<{ id?: string; orderId?: string }>();
  const resolvedOrderId = id || orderId;
  const { data, isLoading, isError, error, refetch } = useData<Row>(`/orders/${resolvedOrderId || ''}`);
  const refresh = useRefresh();
  const [saving, setSaving] = useState(false);
  const order = (data && (data as Row).order) || data || {};
  async function update(patch: Row) { if (!resolvedOrderId) return; setSaving(true); try { await api(`/orders/${resolvedOrderId}`, 'PATCH', patch); await refresh(); toast.success('Order updated'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Order could not be updated'); } finally { setSaving(false); } }
  return <div className="workspace-page"><PageHead eyebrow="Order detail" title={order.number || 'Order'} description={`${order.customerName || 'Customer'} · ${order.city || 'Location not available'}`}><Link className="btn btn-secondary" to="/app/orders"><ArrowLeft size={16} /> Back to orders</Link></PageHead><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Order could not be loaded.')) : null} retry={() => void refetch()}>{!order.id ? <EmptyWithLink title="Order not found" description="This order may have been removed or the link is stale." to="/app/orders" label="View orders" /> : <div className="grid-two"><Panel title="Order facts" subtitle="The verified commerce record used in support replies."><div className="facts-grid"><div><span className="eyebrow">Placed</span><strong>{displayDate(order.date)}</strong></div><div><span className="eyebrow">Total</span><strong>{money(order.totalPaise)}</strong></div><div><span className="eyebrow">Payment</span><Pill status={order.codStatus || order.paymentMode}>{order.paymentMode === 'cod' ? readable(order.codStatus || 'pending') : 'Prepaid'}</Pill></div><div><span className="eyebrow">Shipment</span><Pill status={order.status}>{readable(order.status)}</Pill></div></div><div className="detail-list"><div><span>Courier</span><strong>{order.courier || '—'} <span className="mono">{order.awb || ''}</span></strong></div><div><span>Pincode</span><strong className="mono">{order.pincode || '—'}</strong></div><div><span>Items</span><strong>{asRows(order.items).map((item) => `${item.title} × ${item.qty}`).join(', ') || '—'}</strong></div></div>{canEdit(session) && <div className="button-row"><Button variant="secondary" loading={saving} onClick={() => void update({ status: 'packed' })}>Mark packed</Button><Button variant="primary" loading={saving} onClick={() => void update({ status: 'delivered' })}>Mark delivered</Button>{order.paymentMode === 'cod' && order.codStatus === 'pending' && <Button variant="secondary" loading={saving} onClick={() => void update({ codStatus: 'confirmed' })}>Confirm COD</Button>}</div>}</Panel><Panel title="Shipment timeline" subtitle="Latest scans from the simulated courier."><div className="timeline">{asRows(order.scans).length === 0 ? <p className="muted">No scans have arrived yet.</p> : asRows(order.scans).map((scan, index) => <div className="timeline-item" key={`${scan.time}-${index}`}><span className={`timeline-dot ${index === 0 ? 'current' : ''}`} /><div><strong>{readable(scan.status)}</strong><p>{scan.location || 'Courier network'} · {displayTime(scan.time)}</p></div></div>)}</div></Panel></div>}</PageState></div>;
}

function ReturnsPage({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row[]>('/returns');
  const refresh = useRefresh();
  const [query, setQuery] = useState('');
  const rows = asRows(data).filter((item) => [item.orderNumber, item.customerName, item.reason, item.status].join(' ').toLowerCase().includes(query.toLowerCase()));
  async function update(id: string, status: string) { try { await api(`/returns/${id}`, 'PATCH', { status }); await refresh(); toast.success(`Return ${readable(status).toLowerCase()}`); } catch (err) { toast.error(err instanceof Error ? err.message : 'Return could not be updated'); } }
  return <div className="workspace-page"><PageHead eyebrow="Commerce" title="Returns" description="Keep every request clear, eligible, and owned."><SearchField value={query} onChange={setQuery} placeholder="Search return, order or customer" /></PageHead><Panel title="Return queue" subtitle={`${count(rows.length)} requests in this view`}><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Returns could not be loaded.')) : null} retry={() => void refetch()}>{rows.length === 0 ? <EmptyWithLink title="No return requests found" description="New requests will appear here when a customer asks to return or exchange an item." label="Clear search" onClear={() => setQuery('')} /> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Type</th><th>Reason</th><th>Amount</th><th>Status</th><th /></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td className="mono">{item.orderNumber}</td><td>{item.customerName}</td><td>{readable(item.type)}</td><td>{item.reason}</td><td className="numeric">{money(item.amountPaise)}</td><td><Pill status={item.status}>{readable(item.status)}</Pill></td><td>{canEdit(session) && !['rejected', 'received'].includes(item.status) && <Button variant="ghost" onClick={() => void update(item.id, item.status === 'requested' ? 'approved' : 'received')}>{item.status === 'requested' ? 'Approve' : 'Mark received'}</Button>}</td></tr>)}</tbody></table></div>}</PageState></Panel></div>;
}

function CustomersPage() {
  const { id } = useParams<{ id?: string }>();
  const { data, isLoading, isError, error, refetch } = useData<Row[]>(id ? `/customers/${id}` : '/customers');
  const [query, setQuery] = useState('');
  if (id) return <CustomerDetail data={data as Row | undefined} loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Customer could not be loaded.')) : null} retry={() => void refetch()} />;
  const rows = asRows(data).filter((customer) => [customer.name, customer.phone, customer.email, customer.city].join(' ').toLowerCase().includes(query.toLowerCase()));
  return <div className="workspace-page"><PageHead eyebrow="Relationships" title="Customers" description="See the context behind every support question."><SearchField value={query} onChange={setQuery} placeholder="Search name, phone or city" /></PageHead><Panel title="Customer directory" subtitle="Commerce history stays close to the conversation."><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Customers could not be loaded.')) : null} retry={() => void refetch()}>{rows.length === 0 ? <EmptyWithLink title="No customers match" description="Try a name, city, phone number, or email." label="Clear search" onClear={() => setQuery('')} /> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Customer</th><th>Phone</th><th>City</th><th>Language</th><th className="numeric">Orders</th><th className="numeric">Value</th><th>Opt-in</th></tr></thead><tbody>{rows.map((customer) => <tr key={customer.id} className="clickable-row" onClick={() => window.location.assign(`/app/customers/${customer.id}`)}><td><Link className="identity customer-link" to={`/app/customers/${customer.id}`} onClick={(event) => event.stopPropagation()}><Avatar name={customer.name} /> <span><strong>{customer.name}</strong><small>{customer.email || 'No email'}</small></span></Link></td><td className="mono">{customer.phone}</td><td>{customer.city || '—'}</td><td>{customer.language || 'en'}</td><td className="numeric">{count(customer.ordersCount)}</td><td className="numeric">{money(customer.totalPaise)}</td><td><Pill status={customer.marketingOptIn ? 'confirmed' : ''}>{customer.marketingOptIn ? 'Opted in' : 'Not opted in'}</Pill></td></tr>)}</tbody></table></div>}</PageState></Panel></div>;
}

function CustomerDetail({ data, loading, error, retry }: { data?: Row; loading: boolean; error: MaybeError; retry: () => void }) {
  const customer = data?.customer || data || {};
  return <div className="workspace-page"><PageHead eyebrow="Customer detail" title={customer.name || 'Customer'} description={customer.city || 'Customer profile'}><Link className="btn btn-secondary" to="/app/customers"><ArrowLeft size={16} /> Back to customers</Link></PageHead><PageState loading={loading} error={error} retry={retry}>{!customer.id ? <EmptyWithLink title="Customer not found" description="This profile may have been removed or the link is stale." to="/app/customers" label="View customers" /> : <div className="grid-two"><Panel title="Profile"><div className="profile-hero"><Avatar name={customer.name} tone="human" size="large" /><div><h2>{customer.name}</h2><p>{customer.phone} · {customer.email || 'No email'}</p></div></div><div className="facts-grid"><div><span className="eyebrow">City</span><strong>{customer.city || '—'}</strong></div><div><span className="eyebrow">Language</span><strong>{customer.language || 'en'}</strong></div><div><span className="eyebrow">Orders</span><strong>{count(customer.ordersCount)}</strong></div><div><span className="eyebrow">Lifetime value</span><strong>{money(customer.totalPaise)}</strong></div></div></Panel><Panel title="Recent orders" subtitle="A compact view of this customer's commerce history.">{asRows(data?.orders).length === 0 ? <Empty title="No orders yet" description="Commerce history will appear after the first order." /> : <div className="compact-list">{asRows(data?.orders).map((order) => <Link to={`/app/orders/${order.id}`} key={order.id}><span><strong className="mono">{order.number}</strong><small>{displayDate(order.date)}</small></span><span><Pill status={order.status}>{readable(order.status)}</Pill><strong>{money(order.totalPaise)}</strong></span></Link>)}</div>}</Panel></div>}</PageState></div>;
}

function KnowledgePage({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row[]>('/knowledge');
  const refresh = useRefresh();
  const [query, setQuery] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Row | null>(null);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [saving, setSaving] = useState(false);
  const rows = asRows(data).filter((article) => [article.title, article.category, article.body].join(' ').toLowerCase().includes(query.toLowerCase()));
  async function saveArticle(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); const payload = { title: String(form.get('title') || ''), category: String(form.get('category') || ''), body: String(form.get('body') || ''), status: String(form.get('status') || 'draft') }; setSaving(true); try { await api(editing ? `/knowledge/${editing.id}` : '/knowledge', editing ? 'PATCH' : 'POST', payload); await refresh(); setModal(false); setEditing(null); toast.success(editing ? 'Article updated' : 'Article created'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Article could not be saved'); } finally { setSaving(false); } }
  async function searchKnowledge(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!question.trim()) return; try { setAnswer(await api<Row>('/knowledge/search', 'POST', { question })); } catch (err) { toast.error(err instanceof Error ? err.message : 'Search could not be completed'); } }
  return <div className="workspace-page"><PageHead eyebrow="Agent knowledge" title="Knowledge base" description="Give Uttara a source it can stand behind.">{canEdit(session) && <Button variant="primary" onClick={() => { setEditing(null); setModal(true); }}><Plus size={16} /> Add article</Button>}</PageHead><div className="grid-two"><Panel title="Ask the knowledge base" subtitle="Test what the agent can retrieve before publishing a policy."><form className="inline-form" onSubmit={searchKnowledge}><input className="field" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about returns, shipping or care" aria-label="Knowledge base question" /><Button variant="secondary" type="submit"><Search size={16} /> Ask</Button></form>{answer && <div className="answer-card"><div className="answer-label"><Sparkles size={15} /> Retrieved answer <span className="muted">Score {Number(answer.score || 0).toFixed(2)}</span></div><p>{answer.answer || 'No answer found.'}</p>{answer.source && <span className="muted">Source: {typeof answer.source === 'string' ? answer.source : String(answer.source.title || 'Published article')}</span>}</div>}</Panel><Panel title="Coverage" subtitle="Keep the high-volume questions easy to answer."><div className="coverage-list">{['Shipping', 'Returns', 'COD', 'Sizing', 'Product', 'Care'].map((category) => { const total = rows.filter((article) => String(article.category).toLowerCase() === category.toLowerCase()).length; return <div key={category}><span>{category}</span><strong>{total}</strong></div>; })}</div></Panel></div><Panel title="Articles" subtitle={`${count(rows.length)} articles in this workspace`}><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Knowledge base could not be loaded.')) : null} retry={() => void refetch()}>{rows.length === 0 ? <EmptyWithLink title="No articles match" description="Try another term or add the first article." label="Clear search" onClear={() => setQuery('')} /> : <><div className="toolbar"><SearchField value={query} onChange={setQuery} placeholder="Search articles" /></div><div className="article-list">{rows.map((article) => <article key={article.id}><div><div className="article-meta"><Pill status={article.status}>{readable(article.status)}</Pill><span>{article.category}</span><span>v{article.version || 1}</span></div><h3>{article.title}</h3><p>{String(article.body || '').slice(0, 180)}{String(article.body || '').length > 180 ? '…' : ''}</p></div>{canEdit(session) && <Button variant="ghost" onClick={() => { setEditing(article); setModal(true); }}>Edit</Button>}</article>)}</div></>}</PageState></Panel><Modal open={modal} onOpenChange={setModal} title={editing ? 'Edit article' : 'Add article'} description="Write one clear source of truth for the agent."><form className="stack-form" onSubmit={saveArticle}><label>Title<input className="field" name="title" defaultValue={editing?.title || ''} required /></label><label>Category<input className="field" name="category" defaultValue={editing?.category || 'faq'} required /></label><label>Article body<textarea className="field textarea" name="body" defaultValue={editing?.body || ''} rows={7} required /></label><label>Status<select className="field" name="status" defaultValue={editing?.status || 'draft'}><option value="draft">Draft</option><option value="published">Published</option></select></label><div className="modal-actions"><Button variant="secondary" type="button" onClick={() => setModal(false)}>Cancel</Button><Button variant="primary" type="submit" loading={saving}><Save size={16} /> Save article</Button></div></form></Modal></div>;
}

function AgentPage({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row>('/agent');
  const refresh = useRefresh();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState('Where is my order?');
  const [reply, setReply] = useState<Row | null>(null);
  const agent = data || {};
  const skills = asRows(agent.skills);
  async function save(patch: Row) { setSaving(true); try { await api('/agent', 'PATCH', patch); await refresh(); toast.success('Agent settings saved'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Agent settings could not be saved'); } finally { setSaving(false); } }
  async function test(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!message.trim()) return; setTesting(true); try { setReply(await api<Row>('/agent/test', 'POST', { message })); } catch (err) { toast.error(err instanceof Error ? err.message : 'Agent test could not be completed'); } finally { setTesting(false); } }
  return <div className="workspace-page"><PageHead eyebrow="Agent" title="Your support agent" description="Shape the voice, skills, and guardrails that guide every answer." /> <PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Agent settings could not be loaded.')) : null} retry={() => void refetch()}><div className="grid-two"><Panel title="Persona" subtitle="Customers should know who is helping them."><div className="stack-form"><label>Display name<input className="field" defaultValue={agent.displayName || ''} disabled={isRestricted(session)} onBlur={(event) => { if (event.target.value !== agent.displayName && event.target.value.trim()) void save({ displayName: event.target.value }); }} /></label><div><span className="field-label">Tone</span><div className="option-grid">{['warm', 'crisp', 'playful'].map((tone) => <button type="button" className={`option-card ${agent.tone === tone ? 'selected' : ''}`} key={tone} disabled={isRestricted(session)} onClick={() => void save({ tone })}><strong>{readable(tone)}</strong><span>{tone === 'warm' ? 'Personal and reassuring' : tone === 'crisp' ? 'Short and precise' : 'Light without losing clarity'}</span></button>)}</div></div><div><span className="field-label">Languages</span><div className="chip-row">{['en', 'hi', 'kn'].map((language) => { const selected = Array.isArray(agent.languages) && agent.languages.includes(language); return <button type="button" className={`choice-chip ${selected ? 'selected' : ''}`} key={language} disabled={isRestricted(session)} onClick={() => { const current = Array.isArray(agent.languages) ? agent.languages : ['en']; const next = current.includes(language) ? current.filter((item) => item !== language) : [...current, language]; void save({ languages: next }); }}>{language === 'en' ? 'English' : language === 'hi' ? 'हिन्दी' : 'ಕನ್ನಡ'}</button>; })}</div></div></div></Panel><Panel title="Skill library" subtitle="Turn on only the jobs your team is ready to support."><div className="skill-list">{skills.length === 0 ? <Empty title="No skills configured" description="Add skills through the agent setup to make answers more useful." /> : skills.map((skill) => <div className="skill-row" key={skill.id}><div><strong>{skill.name}</strong><p>{skill.description}</p></div><Toggle value={Boolean(skill.enabled)} label={`${skill.name} skill`} onChange={(enabled) => { if (!isRestricted(session)) void save({ skills: skills.map((item) => item.id === skill.id ? { ...item, enabled } : item) }); }} /></div>)}</div></Panel></div><Panel title="Test console" subtitle="Try a customer message and inspect how Uttara classified it."><form className="inline-form" onSubmit={test}><input className="field" value={message} onChange={(event) => setMessage(event.target.value)} aria-label="Test customer message" /><Button variant="primary" type="submit" loading={testing}><Sparkles size={16} /> Test reply</Button></form>{reply && <div className="test-result"><Bubble author="ai" body={reply.reply || 'No reply returned.'} /><div className="test-meta"><Pill>{readable(reply.intent || 'unknown')}</Pill><span>Language: {reply.language || 'en'}</span><span>Confidence: {reply.confidence ? `${Math.round(Number(reply.confidence) * 100)}%` : '—'}</span><span>Source: {reply.source || 'Rule brain'}</span></div></div>}</Panel></PageState></div>;
}

function AutomationsPage({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row[]>('/automations');
  const refresh = useRefresh();
  const rows = asRows(data);
  async function toggle(item: Row) { try { await api(`/automations/${item.id}`, 'PATCH', { active: !item.active }); await refresh(); toast.success(`${item.name} ${item.active ? 'paused' : 'activated'}`); } catch (err) { toast.error(err instanceof Error ? err.message : 'Automation could not be updated'); } }
  return <div className="workspace-page"><PageHead eyebrow="Agent operations" title="Automations" description="Make helpful outreach timely, bounded, and easy to audit." /><Panel title="Lifecycle automations" subtitle="Quiet hours and customer actions are respected by the scheduler."><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Automations could not be loaded.')) : null} retry={() => void refetch()}>{rows.length === 0 ? <EmptyWithLink title="No automations configured" description="Your workspace has no lifecycle messages yet." to="/app/automations" label="Refresh" /> : <div className="automation-list">{rows.map((item) => <article key={item.id}><div className="automation-icon"><Sparkles size={18} /></div><div className="automation-main"><div className="article-meta"><Pill status={item.active ? 'connected' : ''}>{item.active ? 'Active' : 'Paused'}</Pill><span>{readable(item.type)}</span></div><h3>{item.name}</h3><p>{item.description}</p><div className="metric-line"><span>{count(item.sent)} sent</span><span>{count(item.replied)} replied</span><span>{count(item.resolved)} resolved</span><span>{money(item.impactPaise)} impact</span></div></div><Toggle value={Boolean(item.active)} label={`${item.name} automation`} onChange={() => { if (canEdit(session)) void toggle(item); }} /></article>)}</div>}</PageState></Panel></div>;
}

function AnalyticsPage() {
  const { data, isLoading, isError, error, refetch } = useData<Row>('/dashboard');
  const [period, setPeriod] = useState(30);
  const dashboard = data || {};
  const metrics = dashboard.metrics || {};
  const daily = asRows(dashboard.daily).slice(-period).map((item) => ({ date: item.date, ai: Number(item.ai || 0), human: Number(item.human || 0) }));
  const lanes = Object.entries(dashboard.lanes || {}).map(([lane, value]) => ({ lane, count: Number(typeof value === 'object' ? (value as Row).count : value) || 0 }));
  const intents = asRows(dashboard.intents);
  const rate = Number(metrics.rate || 0);
  const ratePercent = rate <= 1 ? rate * 100 : rate;
  const totalDaily = daily.reduce((sum, item) => sum + item.ai + item.human, 0);
  return <div className="workspace-page"><PageHead eyebrow="Performance" title="Analytics" description="See where the agent is creating leverage, and where people need help."><label className="select-wrap analytics-period">Period<select aria-label="Analytics period" value={period} onChange={(event) => setPeriod(Number(event.target.value))}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label></PageHead><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Analytics could not be loaded.')) : null} retry={() => void refetch()}><div className="stat-grid"><Stat label="Resolved by AI" value={count(Number(metrics.resolved || 0))} detail={`${period}-day view`} tone="resolved" /><Stat label="Resolution rate" value={`${Math.round(ratePercent)}%`} detail="Answer quality signal" /><Stat label="Response time" value={metrics.responseTime ? `${metrics.responseTime} min` : '—'} detail="Median first answer" /><Stat label="CSAT" value={metrics.csat ? `${metrics.csat}/5` : '—'} detail="Customer satisfaction" /></div><div className="metric-grid"><Stat label="COD confirmed" value={count(Number(metrics.codConfirmed || 0))} detail="Orders kept moving" /><Stat label="RTO avoided" value={count(Number(metrics.rtoAvoided || 0))} detail="Delivery rescues" /><Stat label="Carts recovered" value={count(Number(metrics.cartRecovered || 0))} detail="Recovered to order" /><Stat label="Daily conversations" value={count(totalDaily)} detail="AI + human" /></div><div className="grid-two"><Panel title="Conversation volume" subtitle={`Daily AI and human conversations over the last ${period} days.`}><ChartFrame empty={!daily.length}><ResponsiveContainer width="100%" height={280}><LineChart data={daily}><CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="date" tick={{ fill: 'var(--ink-2)' }} /><YAxis allowDecimals={false} tick={{ fill: 'var(--ink-2)' }} /><Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8 }} /><Line type="monotone" dataKey="ai" name="AI" stroke="var(--primary)" strokeWidth={3} dot={false} /><Line type="monotone" dataKey="human" name="Human" stroke="var(--human)" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer></ChartFrame></Panel><Panel title="Current lanes" subtitle="Where conversations are waiting right now."><ChartFrame empty={!lanes.length}><ResponsiveContainer width="100%" height={280}><BarChart data={lanes} layout="vertical"><CartesianGrid stroke="var(--line)" horizontal={false} /><XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--ink-2)' }} /><YAxis type="category" dataKey="lane" width={110} tickFormatter={(value) => laneNames[value] || readable(value)} tick={{ fill: 'var(--ink-2)' }} /><Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8 }} /><Bar dataKey="count" fill="var(--human)" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></ChartFrame></Panel></div><Panel title="Daily detail" subtitle="The same filtered series in a readable table.">{daily.length === 0 ? <Empty title="No daily data" description="The dashboard will show a row when conversations are recorded." /> : <div className="table-wrap" role="region" aria-label="Daily analytics detail" tabIndex={0}><table className="data-table analytics-table"><thead><tr><th>Date</th><th className="numeric">AI</th><th className="numeric">Human</th><th className="numeric">Total</th></tr></thead><tbody>{daily.map((item) => <tr key={String(item.date)}><td>{displayDate(item.date)}</td><td className="numeric">{count(item.ai)}</td><td className="numeric">{count(item.human)}</td><td className="numeric">{count(item.ai + item.human)}</td></tr>)}</tbody></table></div>}</Panel><Panel title="Top intents" subtitle="Use this to decide which knowledge and skills deserve attention.">{intents.length === 0 ? <Empty title="Intent data is warming up" description="Once conversations arrive, the most common questions will appear here." /> : <div className="intent-grid">{intents.slice(0, 8).map((intent) => <div key={intent.name}><span>{readable(intent.name)}</span><strong>{count(Number(intent.count || 0))}</strong><div className="progress"><span style={{ width: `${Math.min(100, Number(intent.count || 0) / Math.max(1, Number(intents[0]?.count || 1)) * 100)}%` }} /></div></div>)}</div>}</Panel></PageState></div>;
}

function ChartFrame({ empty, children }: { empty: boolean; children: ReactNode }) { return empty ? <Empty title="No trend data yet" description="The chart will populate as conversations are handled." /> : <div className="chart-frame">{children}</div>; }

function UsagePage({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row>('/usage');
  const refresh = useRefresh();
  const usage = data || {};
  const [query, setQuery] = useState('');
  const [disputeItem, setDisputeItem] = useState<Row | null>(null);
  const [note, setNote] = useState('');
  const [disputing, setDisputing] = useState(false);
  const resolutions = asRows(usage.resolutions);
  const filteredResolutions = resolutions.filter((item) => [item.customerName, item.conversationId, item.outcome, item.reason].join(' ').toLowerCase().includes(query.toLowerCase()));
  const dailyRows = asRows(usage.daily);
  const fallbackDaily = Object.entries(resolutions.reduce<Record<string, number>>((totals, item) => { const date = String(item.date || item.decidedAt || item.createdAt || 'Unknown'); totals[date] = (totals[date] || 0) + 1; return totals; }, {})).map(([date, count]) => ({ date, count }));
  const daily = (dailyRows.length ? dailyRows : fallbackDaily).slice(-30).map((item) => ({ date: item.date, count: Number((item as Row).count || (item as Row).resolutions || 0) }));
  async function dispute() { if (!disputeItem || !note.trim()) return; setDisputing(true); try { await api(`/usage/${disputeItem.id}/dispute`, 'POST', { note: note.trim() }); await refresh(); setDisputeItem(null); setNote(''); toast.success('Resolution disputed'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Dispute could not be recorded'); } finally { setDisputing(false); } }
  return <div className="workspace-page"><PageHead eyebrow="Metering" title="Usage" description="Every billable resolution has a reason you can inspect. Nothing is charged here." /><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Usage could not be loaded.')) : null} retry={() => void refetch()}><div className="stat-grid"><Stat label="Resolutions this month" value={count(usage.count || 0)} detail="Billable after disputes" tone="resolved" /><Stat label="Display rate" value={money(usage.ratePaise || 0)} detail="Per resolved conversation" /><Stat label="Estimated amount" value={money(usage.amountPaise || 0)} detail="For planning only" /></div><Panel title="Daily resolutions" subtitle="A compact view of the current usage window."><ChartFrame empty={!daily.length}><ResponsiveContainer width="100%" height={220}><BarChart data={daily}><CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="date" tick={{ fill: 'var(--ink-2)' }} /><YAxis allowDecimals={false} tick={{ fill: 'var(--ink-2)' }} /><Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8 }} /><Bar dataKey="count" name="Resolutions" fill="var(--resolved)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></ChartFrame></Panel><Panel title="Resolution ledger" subtitle="Disputes remove a resolution from the count and create an audit entry." action={<SearchField value={query} onChange={setQuery} placeholder="Search customer or reason" />}>{filteredResolutions.length === 0 ? <Empty title="No resolutions match" description="Resolved conversations will show their outcome and evidence here."><Button variant="primary" onClick={() => setQuery('')}>Clear search</Button></Empty> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Customer</th><th>Outcome</th><th>Reason</th><th>Date</th><th>Billable</th><th className="numeric">Rate</th><th /></tr></thead><tbody>{filteredResolutions.map((item) => <tr key={item.id}><td>{item.customerName || '—'}<small className="mono">{item.conversationId || ''}</small></td><td><Pill status={item.billable ? 'resolved' : 'waiting'}>{readable(item.outcome || 'resolved')}</Pill></td><td>{item.reason || '—'}{item.disputed && <small className="alert-text">Disputed</small>}</td><td className="muted">{displayDate(item.date)}</td><td>{item.billable ? 'Yes' : 'No'}</td><td className="numeric">{money(item.ratePaise)}</td><td>{canManage(session) && item.billable && !item.disputed && <Button variant="ghost" onClick={() => { setDisputeItem(item); setNote(''); }}>Dispute</Button>}</td></tr>)}</tbody></table></div>}</Panel><p className="muted usage-disclaimer">No charges are made in this demo.</p><Modal open={Boolean(disputeItem)} onOpenChange={(open) => { if (!open) setDisputeItem(null); }} title="Dispute resolution" description="Record why this resolution should not count toward usage."><form className="stack-form" onSubmit={(event) => { event.preventDefault(); void dispute(); }}><label>Reason<textarea className="field textarea" value={note} onChange={(event) => setNote(event.target.value)} rows={5} placeholder="Explain what should be reviewed." required /></label><div className="modal-actions"><Button variant="secondary" type="button" onClick={() => setDisputeItem(null)}>Cancel</Button><Button variant="primary" type="submit" loading={disputing}>Submit dispute</Button></div></form></Modal></PageState></div>;
}

function ActivityPage() {
  const { data, isLoading, isError, error, refetch } = useData<Row[]>('/activity');
  const rows = asRows(data);
  return <div className="workspace-page"><PageHead eyebrow="Workspace" title="Activity" description="A chronological record of changes, events, and handoffs." /><Panel title="Recent activity" subtitle="Newest events first."><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Activity could not be loaded.')) : null} retry={() => void refetch()}>{rows.length === 0 ? <Empty title="No activity yet" description="Changes from your team and simulated connectors will appear here." /> : <div className="activity-list">{rows.map((item, index) => <article key={item.id || index}><span className="activity-dot"><Check size={14} /></span><div><strong>{item.title || item.action || readable(item.type || 'Workspace update')}</strong><p>{item.description || item.message || 'A workspace event was recorded.'}</p><span className="muted">{item.actor || item.userName || 'Uttara'} · {displayTime(item.date || item.createdAt || item.time)}</span></div></article>)}</div>}</PageState></Panel></div>;
}

function DesignSystemPage() {
  const tokens = ['canvas', 'surface', 'surface-2', 'line', 'ink', 'ink-2', 'primary', 'on-primary', 'ai-tint', 'human', 'resolved', 'waiting', 'alert'];
  const [replay, setReplay] = useState(0);
  const [motionOn, setMotionOn] = useState(true);
  const [contrasts, setContrasts] = useState<Record<string, string>>({});
  useEffect(() => {
    const channel = (value: string) => {
      const text = value.trim();
      if (text.startsWith('#')) return [0, 2, 4].map(offset => parseInt(text.slice(1 + offset, 3 + offset), 16));
      return (text.match(/\d+(?:\.\d+)?/g) || []).slice(0, 3).map(Number);
    };
    const luminance = (value: string) => channel(value).map(part => { const normalized = part / 255; return normalized <= 0.04045 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4); }).reduce((sum, part, index) => sum + part * [0.2126, 0.7152, 0.0722][index], 0);
    const pairs = [['ink / canvas', '--ink', '--canvas'], ['ink-2 / surface', '--ink-2', '--surface'], ['on-primary / primary', '--on-primary', '--primary'], ['human / surface', '--human', '--surface'], ['resolved / surface', '--resolved', '--surface'], ['waiting / surface', '--waiting', '--surface'], ['alert / surface', '--alert', '--surface']];
    const update = () => {
      const styles = getComputedStyle(document.documentElement);
      const values: Record<string, string> = {};
      pairs.forEach(([label, foreground, background]) => {
        const first = luminance(styles.getPropertyValue(foreground));
        const second = luminance(styles.getPropertyValue(background));
        values[label] = `${((Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)).toFixed(2)}:1`;
      });
      setContrasts(values);
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  function demoButton(label: string) { toast.success(`${label} feedback received`); }
  const motionPreview = <div className="motion-preview"><Bubble author="ai" body="Your order is packed and moving next." /><Button variant="secondary" onClick={() => { setReplay((current) => current + 1); toast.success('Motion replayed'); }}>Replay motion</Button></div>;
  return <div className="workspace-page"><PageHead eyebrow="Reference" title="Design system" description="The working vocabulary behind Uttara's warm counter interface." /><div className="grid-two"><Panel title="Colour tokens" subtitle="Semantic tokens keep identity and state legible across themes."><div className="token-grid">{tokens.map((token) => <div className="token-swatch" key={token}><span style={{ background: `var(--${token})` }} /><div><strong>--{token}</strong><small>Semantic token</small></div></div>)}</div><div className="contrast-list"><span className="eyebrow">Computed contrast</span>{Object.entries(contrasts).map(([label, ratio]) => <div key={label}><span>{label}</span><strong>{ratio}</strong></div>)}</div></Panel><Panel title="Type scale" subtitle="Figtree for the interface, JetBrains Mono for facts."><div className="type-samples"><div><span className="eyebrow">H1 / Page title</span><h1>Warm answers, quickly.</h1></div><div><span className="eyebrow">H2 / Section title</span><h2>One clear next action</h2></div><div><span className="eyebrow">Body</span><p>Customers should get a useful answer without making your team repeat the same work.</p></div><div><span className="eyebrow">Mono</span><p className="mono">#KK10234 · DEMO-SHIP-9182</p></div></div></Panel></div><Panel title="Component states" subtitle="The essentials stay useful in loading, empty, and error conditions."><div className="state-grid"><div><span className="eyebrow">Buttons</span><div className="button-row"><Button variant="primary" onClick={() => demoButton('Primary')}>Primary action</Button><Button variant="secondary" onClick={() => demoButton('Secondary')}>Secondary</Button><Button variant="danger" onClick={() => demoButton('Destructive')}>Destructive</Button><Button variant="secondary" disabled>Disabled</Button><Button variant="primary" loading>Loading</Button></div></div><div><span className="eyebrow">Status</span><div className="chip-row"><Pill status="ai_handling">AI handling</Pill><Pill status="waiting_customer">Waiting</Pill><Pill status="needs_human">Needs human</Pill><Pill status="resolved">Resolved</Pill></div></div><div><span className="eyebrow">Identities</span><div className="identity-row"><Avatar name="Uttara" tone="ai" /><Avatar name="Human team" tone="human" /><Avatar name="Customer" /></div><div className="bubble-stack"><Bubble author="customer" body="Can I change my delivery date?" /><Bubble author="ai" body="Yes — I can help with that." /><Bubble author="human" body="I’m checking the courier scan now." /></div></div></div></Panel><div className="grid-two"><Panel title="Motion" subtitle="Replay the supported entrance motion and respect the preference toggle."><div className="motion-toolbar"><Toggle value={motionOn} label="Motion previews" onChange={setMotionOn} /><span className="muted">{motionOn ? 'Motion on' : 'Reduced preview'}</span></div>{motionOn ? <Reveal key={replay}>{motionPreview}</Reveal> : motionPreview}</Panel><Panel title="Shape and depth" subtitle="Spacing, radius, and shadow references used by the workspace."><div className="design-previews"><div><span className="preview-box preview-space">24</span><small>Spacing token</small></div><div><span className="preview-box preview-radius">14</span><small>Card radius</small></div><div><span className="preview-box preview-shadow">Lift</span><small>Shadow lift</small></div></div></Panel></div></div>;
}

function SettingsPage({ session }: { session: Session }) {
  const location = useLocation();
  const path = location.pathname;
  const requestedSubsection = path.split('/').pop() || 'brand';
  const subsection = ['brand', 'connections', 'team', 'account', 'data'].includes(requestedSubsection) ? requestedSubsection : 'brand';
  const refresh = useRefresh();
  const tabs = [['brand', 'Brand'], ['connections', 'Connections'], ['team', 'Team'], ['account', 'Account'], ['data', 'Data']].filter(([key])=>session.user.role==='owner'||key==='account'||(session.user.role==='support_lead'&&key==='team'));
  return <div className="workspace-page"><PageHead eyebrow="Workspace settings" title="Settings" description="Keep your brand, access, and simulated connections in order." /><nav className="tabs" aria-label="Settings sections">{tabs.map(([key, label]) => <SectionLink key={key} to={`/app/settings/${key}`} active={subsection === key}>{label}</SectionLink>)}</nav>{subsection === 'brand' && <BrandSettings session={session} refresh={refresh} />}{subsection === 'connections' && <ConnectionsSettings session={session} />}{subsection === 'team' && <TeamSettings session={session} />}{subsection === 'account' && <AccountSettings session={session} />}{subsection === 'data' && <DataSettings session={session} />}</div>;
}

function BrandSettings({ session, refresh }: { session: Session; refresh: () => Promise<unknown> }) {
  const [name, setName] = useState(session.org.name);
  const [aiEnabled, setAiEnabled] = useState(session.org.aiEnabled);
  const [saving, setSaving] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setSaving(true); try { await api('/org', 'PATCH', { name, aiEnabled }); await refresh(); toast.success('Brand settings saved'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Brand settings could not be saved'); } finally { setSaving(false); } }
  return <Panel title="Brand profile" subtitle="These details appear across your support workspace."><form className="stack-form narrow-form" onSubmit={save}><label>Brand name<input className="field" value={name} onChange={(event) => setName(event.target.value)} disabled={!canManage(session)} required /></label><div className="setting-row"><div><strong>AI answers</strong><p>Let Uttara handle eligible conversations for this brand.</p></div><Toggle value={aiEnabled} label="AI answers" onChange={(value) => { if (canManage(session)) setAiEnabled(value); }} /></div><div className="form-actions">{canManage(session) && <Button variant="primary" type="submit" loading={saving}><Save size={16} /> Save changes</Button>}</div></form></Panel>;
}

function ConnectionsSettings({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row[]>('/connections');
  const refresh = useRefresh();
  async function sync(id: string) { try { await api(`/connections/${id}/sync`, 'POST'); await refresh(); toast.success('Sync started'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Sync could not be started'); } }
  async function disconnect(id: string) { try { await api(`/connections/${id}`, 'PATCH', { status: 'disconnected' }); await refresh(); toast.success('Connection disconnected'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Connection could not be updated'); } }
  async function reconnect(id: string) { try { await api(`/connections/${id}`, 'PATCH', { status: 'connected_simulated' }); await refresh(); toast.success('Connection reconnected'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Connection could not be reconnected'); } }
  const rows = asRows(data);
  return <Panel title="Connections" subtitle="Simulated connectors keep the demo useful without provider credentials."><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Connections could not be loaded.')) : null} retry={() => void refetch()}>{rows.length === 0 ? <EmptyWithLink title="No connections yet" description="Connect a store or courier during onboarding." to="/app/onboarding" label="Start onboarding" /> : <div className="connection-list">{rows.map((item) => <article key={item.id}><div className="connection-icon">{item.kind === 'courier' ? <Truck size={18} /> : <Store size={18} />}</div><div><strong>{item.provider}</strong><p>{readable(item.kind)} · Last sync {displayTime(item.lastSync)}</p></div><Pill status={item.status}>{readable(item.status)}</Pill>{canManage(session) && <div className="button-row"><Button variant="ghost" onClick={() => void sync(item.id)}><RefreshCw size={15} /> Sync</Button>{item.status === 'disconnected' ? <Button variant="ghost" onClick={() => void reconnect(item.id)}>Reconnect</Button> : <Button variant="ghost" onClick={() => void disconnect(item.id)}>Disconnect</Button>}</div>}</article>)}</div>}</PageState></Panel>;
}

function TeamSettings({ session }: { session: Session }) {
  const { data, isLoading, isError, error, refetch } = useData<Row[]>('/team');
  const refresh = useRefresh();
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('agent');
  const [inviteLink, setInviteLink] = useState('');
  const [saving, setSaving] = useState(false);
  async function invite(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setSaving(true); try { const response = await api<Row>('/team/invite', 'POST', { email, role: inviteRole }); await refresh(); setEmail(''); setInviteLink(String(response.demoLink || '')); toast.success(response.demoLink ? 'Invite created with a demo link' : 'Invite sent'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Invite could not be created'); } finally { setSaving(false); } }
  return <div className="grid-two"><Panel title="Team members" subtitle="Access is scoped to this brand."><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Team could not be loaded.')) : null} retry={() => void refetch()}>{asRows(data).length === 0 ? <Empty title="No teammates yet" description="Invite the people who handle the conversations you hand off." /> : <div className="team-list">{asRows(data).map((member) => <div key={member.id}><Avatar name={member.name || member.email} /><span><strong>{member.name || member.email}</strong><small>{member.email}</small></span><Pill>{readable(member.role)}</Pill></div>)}</div>}</PageState></Panel><Panel title="Invite teammate" subtitle="Demo invites return a shareable link from the API.">{['owner','support_lead'].includes(session.user.role) ? <form className="stack-form" onSubmit={invite}><label>Email<input className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teammate@brand.com" required /></label><label>Role<select className="field" value={inviteRole} onChange={(event) => setInviteRole(event.target.value)}><option value="agent">Agent</option><option value="support_lead">Support lead</option><option value="analyst">Analyst</option></select></label><Button variant="primary" type="submit" loading={saving}><UserPlus size={16} /> Create invite</Button>{inviteLink && <div className="callout invite-link"><div><strong>Demo mode: this link would be emailed.</strong><a href={inviteLink}>{inviteLink}</a></div></div>}</form> : <p className="muted">Only owners and support leads can invite teammates.</p>}</Panel></div>;
}

function AccountSettings({ session }: { session: Session }) {
  const [loggingOutOthers, setLoggingOutOthers] = useState(false);
  async function logoutOthers() { setLoggingOutOthers(true); try { await api('/auth/logout-others', 'POST'); toast.success('Other sessions signed out'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Other sessions could not be signed out'); } finally { setLoggingOutOthers(false); } }
  return <Panel title="Account" subtitle="Your signed-in identity and workspace role."><div className="profile-hero"><Avatar name={session.user.name} tone="human" size="large" /><div><h2>{session.user.name}</h2><p>{session.user.email}</p><Pill>{readable(session.user.role)}</Pill></div></div><div className="callout"><Settings2 size={18} /><div><strong>Need to change access?</strong><p>Ask the workspace owner to update your role. This demo keeps account security outside the workspace pages.</p><Link className="text-link" to="/forgot-password">Reset your password <ExternalLink size={14} /></Link></div></div><div className="form-actions"><Button variant="secondary" loading={loggingOutOthers} onClick={() => void logoutOthers()}>Sign out other sessions</Button></div></Panel>;
}

function DataSettings({ session }: { session: Session }) {
  const [resetting, setResetting] = useState(false);
  const refresh = useRefresh();
  async function reset() { setResetting(true); try { await api('/demo/reset', 'POST'); await refresh(); toast.success('Demo data reset'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Demo data could not be reset'); } finally { setResetting(false); } }
  return <Panel title="Demo data" subtitle="Use simulated events to make the core flows visible in seconds."><div className="event-grid">{[['cod', 'New COD order'], ['ndr', 'Failed delivery'], ['cart', 'Abandoned cart'], ['delivered', 'Delivered order']].map(([type, label]) => <Button key={type} variant="secondary" disabled={!canManage(session)} onClick={async () => { try { await api('/demo/events', 'POST', { type }); toast.success(`${label} simulated`); } catch (err) { toast.error(err instanceof Error ? err.message : 'Event could not be simulated'); } }}>{label}</Button>)}</div><div className="danger-zone"><div><strong>Reset demo workspace</strong><p>Restore the seeded conversations, orders, and settings. This cannot be undone.</p></div>{canManage(session)&&<ConfirmButton danger title="Reset demo data" description="This restores the seeded workspace and removes demo changes." onConfirm={reset}><RotateCcw size={16} /> Reset demo data</ConfirmButton>}</div>{resetting && <p className="muted">Resetting the demo workspace…</p>}</Panel>;
}

function OnboardingPage({ session }: { session: Session }) {
 const navigate=useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [brand, setBrand] = useState(session.org.name);
  const [store, setStore] = useState('shopify');
  const [courier, setCourier] = useState('shiprocket');
  const [policy, setPolicy] = useState('Returns accepted within 7 days for unused items.');
  const [tone, setTone] = useState('warm');
  const [languages, setLanguages] = useState<string[]>(['en', 'hi']);
  const labels = ['Brand', 'Store', 'Courier', 'Policies', 'Agent', 'Launch'];
  async function next() { setSaving(true); try { if (step === 0) await api('/org', 'PATCH', { name: brand }); if (step === 1 || step === 2) { const connections = asRows(await api<Row[]>('/connections')); const kind = step === 1 ? 'store' : 'courier'; const provider = step === 1 ? store : courier; const connection = connections.find((item) => item.kind === kind && String(item.provider).toLowerCase() === provider); if (!connection) throw new Error('This simulated connector is unavailable. Choose another provider.');await api(`/connections/${connection.id}`, 'PATCH', { status: 'connected_simulated' }); } if (step === 3) await api('/knowledge', 'POST', { title: 'Returns policy', category: 'returns', body: policy, status: 'published' }); if (step === 4) await api('/agent', 'PATCH', { tone, languages }); if (step === 5) { await api('/org', 'PATCH', { onboardingCompletedAt: new Date().toISOString() }); toast.success('Your agent is ready');navigate(`/chat/${session.org.slug}`); } setStep((current) => Math.min(labels.length - 1, current + 1)); } catch (err) { toast.error(err instanceof Error ? err.message : 'That step could not be saved'); } finally { setSaving(false); } }
  function back() { setStep((current) => Math.max(0, current - 1)); }
  return <div className="workspace-page onboarding-page"><PageHead eyebrow="First workspace setup" title="Set up your answer desk" description="Six small steps to connect the demo, teach the basics, and launch your agent." /><div className="stepper" aria-label="Onboarding progress">{labels.map((label, index) => <div className={`step ${index < step ? 'done' : index === step ? 'current' : ''}`} key={label}><span>{index < step ? <Check size={14} /> : index + 1}</span><small>{label}</small></div>)}</div><Panel title={labels[step]} subtitle={step === 0 ? 'Start with the brand customers will recognise.' : step === 1 ? 'Choose the simulated store to import sample orders.' : step === 2 ? 'Choose a courier for shipment scans.' : step === 3 ? 'Give the agent a policy it can quote.' : step === 4 ? 'Choose a helpful, human voice.' : 'Review the setup and open the chat simulator.'}><div className="onboarding-body">{step === 0 && <label>Brand name<input className="field" value={brand} onChange={(event) => setBrand(event.target.value)} /></label>}{step === 1 && <ChoiceCards value={store} onChange={setStore} options={[['shopify', 'Shopify', 'Import a seeded catalog and orders'], ['woocommerce', 'WooCommerce', 'Use a flexible store mirror']]}/>} {step === 2 && <ChoiceCards value={courier} onChange={setCourier} options={[['shiprocket', 'Shiprocket', 'Simulated Indian courier scans'], ['delhivery', 'Delhivery', 'Alternative courier adapter']]}/>} {step === 3 && <label>Returns policy<textarea className="field textarea" rows={8} value={policy} onChange={(event) => setPolicy(event.target.value)} /></label>} {step === 4 && <div className="stack-form"><div><span className="field-label">Tone</span><ChoiceCards value={tone} onChange={setTone} options={[['warm', 'Warm', 'Personal and reassuring'], ['crisp', 'Crisp', 'Short and precise'], ['playful', 'Playful', 'Light, still clear']]}/></div><div><span className="field-label">Languages</span><div className="chip-row">{['en', 'hi', 'kn'].map((language) => <button type="button" className={`choice-chip ${languages.includes(language) ? 'selected' : ''}`} key={language} onClick={() => setLanguages((current) => current.includes(language) ? current.filter((item) => item !== language) : [...current, language])}>{language === 'en' ? 'English' : language === 'hi' ? 'हिन्दी' : 'ಕನ್ನಡ'}</button>)}</div></div></div>} {step === 5 && <div className="launch-card"><div className="launch-mark"><Sparkles size={22} /></div><div><h2>Everything is ready</h2><p>{brand} has a store, courier, policy, and {tone} agent voice. Open the simulator to send a real test message.</p></div></div>}</div><div className="form-actions"><Button variant="secondary" disabled={step === 0 || saving} onClick={back}><ArrowLeft size={16} /> Back</Button>{step === labels.length - 1 ? <Button variant="primary" loading={saving} onClick={() => void next()}>Chat with your agent <ArrowRight size={16} /></Button> : <Button variant="primary" loading={saving} onClick={() => void next()}>{step === labels.length - 2 ? 'Review setup' : 'Save and continue'} <ArrowRight size={16} /></Button>}</div></Panel></div>;
}

function ChoiceCards({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: string[][] }) { return <div className="choice-cards">{options.map(([id, title, description]) => <button type="button" key={id} className={`option-card ${value === id ? 'selected' : ''}`} onClick={() => onChange(id)}><span className="choice-indicator">{value === id && <Check size={14} />}</span><span><strong>{title}</strong><small>{description}</small></span></button>)}</div>; }

function AdminPage() {
  const { data, isLoading, isError, error, refetch } = useData<Row>('/admin/overview');
  const admin = data || {};
  return <div className="workspace-page"><PageHead eyebrow="Platform" title="Admin console" description="A calm operational view across the Uttara platform." /><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Admin overview could not be loaded.')) : null} retry={() => void refetch()}><div className="stat-grid"><Stat label="Organizations" value={count(admin.organizations ?? 0)} /><Stat label="Users" value={count(admin.users ?? 0)} /><Stat label="Jobs healthy" value={count(admin.healthyJobs ?? admin.jobs ?? 0)} tone="resolved" /><Stat label="Webhook errors" value={count(admin.webhookErrors ?? 0)} tone="alert" /></div><div className="admin-links"><Link to="/admin/organizations"><Users size={18} /><span><strong>Organizations</strong><small>Workspace health and onboarding</small></span><ArrowRight size={16} /></Link><Link to="/admin/users"><Avatar name="Users" /><span><strong>Users</strong><small>Roles, access, and sign-ins</small></span><ArrowRight size={16} /></Link><Link to="/admin/system"><LifeBuoy size={18} /><span><strong>System</strong><small>Jobs, outbox, and webhooks</small></span><ArrowRight size={16} /></Link></div></PageState></div>;
}

function AdminSubpage({ kind }: { kind: 'organizations' | 'users' | 'system' }) {
  const { data, isLoading, isError, error, refetch } = useData<Row[]|Row>(`/admin/${kind}`);
  const rows:Row[] = kind==='system' && data && !Array.isArray(data)?Object.entries(data).map(([metric,value])=>({metric,value})):asRows(data);
  return <div className="workspace-page"><PageHead eyebrow="Platform admin" title={readable(kind)} description="Operational detail for the platform team."><Link className="btn btn-secondary" to="/admin"><ArrowLeft size={16} /> Back to admin</Link></PageHead><Panel title={`${readable(kind)} overview`}><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error(`${readable(kind)} could not be loaded.`)) : null} retry={() => void refetch()}>{rows.length === 0 ? <Empty title={`No ${kind} records`} description="The platform endpoint returned no records for this view." /> : <div className="table-wrap" role="region" aria-label={`${readable(kind)} ledger`} tabIndex={0}><table className="data-table"><thead><tr>{Object.keys(rows[0]).slice(0, 6).map((key) => <th key={key}>{readable(key)}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row.id || index}>{Object.keys(rows[0]).slice(0, 6).map((key) => <td key={key}>{typeof row[key] === 'boolean' ? (row[key] ? 'Yes' : 'No') : String(row[key] ?? '—')}</td>)}</tr>)}</tbody></table></div>}</PageState></Panel></div>;
}

function DashboardFallback() {
  const { data, isLoading, isError, error, refetch } = useData<Row>('/dashboard');
  const metrics = data || {};
  return <div className="workspace-page"><PageHead eyebrow="Workspace" title="Dashboard" description="A quick read on the answer desk today." /><PageState loading={isLoading} error={isError ? (error instanceof Error ? error : new Error('Dashboard could not be loaded.')) : null} retry={() => void refetch()}><div className="stat-grid"><Stat label="Conversations" value={count(metrics.conversations ?? 0)} /><Stat label="Resolved" value={count(metrics.resolved ?? 0)} tone="resolved" /><Stat label="Needs human" value={count(metrics.handoffs ?? 0)} tone="alert" /><Stat label="AI enabled" value={metrics.aiEnabled === false ? 'Off' : 'On'} /></div><Panel title="Start with a decision" subtitle="The workspace routes are ready for orders, returns, customers, and your agent."><div className="quick-links"><Link to="/app/orders"><Store size={18} /><span><strong>Find an order</strong><small>Verify status and shipment scans</small></span><ArrowRight size={16} /></Link><Link to="/app/knowledge"><FileText size={18} /><span><strong>Improve knowledge</strong><small>Give answers a source</small></span><ArrowRight size={16} /></Link><Link to="/app/agent"><MessageSquare size={18} /><span><strong>Test the agent</strong><small>Try a real customer question</small></span><ArrowRight size={16} /></Link></div></Panel></PageState></div>;
}

export default function WorkspacePages({ page, session }: Props) {
  const location = useLocation();
  if (page === 'orders') return <OrderRoute session={session} />;
  if (page === 'returns') return <ReturnsPage session={session} />;
  if (page === 'customers') return <CustomersPage />;
  if (page === 'knowledge') return <KnowledgePage session={session} />;
  if (page === 'agent') return <AgentPage session={session} />;
  if (page === 'automations') return <AutomationsPage session={session} />;
  if (page === 'analytics') return <AnalyticsPage />;
  if (page === 'usage') return <UsagePage session={session} />;
  if (page === 'activity') return <ActivityPage />;
  if (page === 'design-system') return <DesignSystemPage />;
  if (page === 'settings') return <SettingsPage session={session} />;
  if (page === 'onboarding') return <OnboardingPage session={session} />;
  if (page === 'admin') {
    const subpage = location.pathname.split('/').filter(Boolean).at(1);
    if (subpage === 'organizations' || subpage === 'users' || subpage === 'system') return <AdminSubpage kind={subpage} />;
    return <AdminPage />;
  }
  return <DashboardFallback />;
}

function OrderRoute({ session }: { session: Session }) {
  const { id, orderId } = useParams<{ id?: string; orderId?: string }>();
  return id || orderId ? <OrderDetail session={session} /> : <OrdersPage session={session} />;
}
