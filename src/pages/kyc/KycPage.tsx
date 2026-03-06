import { useState, useEffect } from 'react';
import { PageHeader, Card } from '../../components/layout/Common';
import { ShieldCheck, Search, CheckCircle2, XCircle, Clock, Loader2, FileText, User, Phone, Mail, Eye, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { api } from '../../lib/api';

const statusColor = (s: string) => {
  const v = (s || '').toLowerCase();
  if (v === 'approved') return 'bg-emerald-50 text-emerald-700 border-emerald-100';
  if (v === 'rejected') return 'bg-rose-50 text-rose-700 border-rose-100';
  return 'bg-amber-50 text-amber-700 border-amber-100';
};

const KycPage = () => {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [acting, setActing]           = useState('');
  const [selected, setSelected]       = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject]   = useState(false);

  const load = (status?: string) => {
    setLoading(true);
    api.getKyc(status || undefined)
      .then(d => setSubmissions(d.submissions || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (id: string) => {
    setActing(id);
    try {
      await api.approveKyc(id);
      setSubmissions(ss => ss.map(s => s.id === id ? { ...s, status: 'approved' } : s));
      setSelected((prev: any) => prev?.id === id ? { ...prev, status: 'approved' } : prev);
    } catch (e: any) { alert(e.message); }
    setActing('');
  };

  const handleReject = async () => {
    if (!selected) return;
    setActing(selected.id);
    try {
      await api.rejectKyc(selected.id, rejectReason);
      setSubmissions(ss => ss.map(s => s.id === selected.id ? { ...s, status: 'rejected' } : s));
      setSelected((prev: any) => prev ? { ...prev, status: 'rejected' } : prev);
      setShowReject(false);
      setRejectReason('');
    } catch (e: any) { alert(e.message); }
    setActing('');
  };

  const changeFilter = (s: string) => { setStatusFilter(s); load(s || undefined); };

  const filtered = submissions.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    const name = s.User ? `${s.User.firstName} ${s.User.lastName}`.toLowerCase() : '';
    return name.includes(q) || s.User?.email?.toLowerCase().includes(q);
  });

  const pending  = submissions.filter(s => (s.status || '').toLowerCase() === 'pending').length;
  const approved = submissions.filter(s => (s.status || '').toLowerCase() === 'approved').length;
  const rejected = submissions.filter(s => (s.status || '').toLowerCase() === 'rejected').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader title="KYC Management" description="Review and process customer identity verification submissions." />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Pending Review', value: pending,  icon: Clock,        color: 'amber'   },
          { label: 'Approved',       value: approved, icon: CheckCircle2, color: 'emerald' },
          { label: 'Rejected',       value: rejected, icon: XCircle,      color: 'rose'    },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center border',
              stat.color === 'emerald' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
              stat.color === 'amber'   ? 'bg-amber-50 border-amber-100 text-amber-600' :
              'bg-rose-50 border-rose-100 text-rose-600'
            )}>
              <stat.icon size={20} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none mb-1">{stat.label}</p>
              <p className="text-xl font-black text-slate-900 leading-none">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <Card title="KYC Submissions" description="All identity verification submissions from customers.">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="relative w-full max-w-sm">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Search customer name or email..." value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 focus:bg-white transition-all" />
          </div>
          <div className="flex gap-2 flex-wrap">
            {[
              { value: '',         label: 'All'      },
              { value: 'pending',  label: 'Pending'  },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
            ].map(f => (
              <button key={f.value} onClick={() => changeFilter(f.value)}
                className={cn('px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all',
                  statusFilter === f.value ? 'bg-primary-600 text-white border-primary-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                )}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 size={28} className="animate-spin text-primary-500" /></div>
        ) : (
          <div className="overflow-x-auto -mx-8">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50/50 border-y border-slate-100 text-slate-400 font-black uppercase text-[10px] tracking-[0.15em]">
                <tr>
                  <th className="px-8 py-4">Customer</th>
                  <th className="px-8 py-4">Contact</th>
                  <th className="px-8 py-4">Submitted</th>
                  <th className="px-8 py-4">Status</th>
                  <th className="px-8 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((sub, i) => (
                  <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-black text-xs border border-slate-200">
                          {sub.User ? `${sub.User.firstName?.[0]}${sub.User.lastName?.[0]}` : <User size={14} />}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 leading-none">
                            {sub.User ? `${sub.User.firstName} ${sub.User.lastName}` : '—'}
                          </p>
                          <p className="text-[10px] text-slate-400 font-bold mt-1">{sub.User?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-xs font-bold text-slate-600">{sub.User?.phoneNumber1 || '—'}</td>
                    <td className="px-8 py-5 text-xs text-slate-500 font-bold">
                      {new Date(sub.createdAt).toLocaleDateString('en-NG')}
                    </td>
                    <td className="px-8 py-5">
                      <span className={cn('inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border', statusColor(sub.status))}>
                        {sub.status || 'pending'}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setSelected(sub)}
                          className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all" title="View details">
                          <Eye size={16} />
                        </button>
                        {(sub.status || 'pending').toLowerCase() === 'pending' && (
                          <>
                            <button onClick={() => handleApprove(sub.id)} disabled={acting === sub.id}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg text-[10px] font-black uppercase hover:bg-emerald-100 transition-all">
                              {acting === sub.id ? <Loader2 size={12} className="animate-spin" /> : <><CheckCircle2 size={12} /> Approve</>}
                            </button>
                            <button onClick={() => { setSelected(sub); setShowReject(true); }}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-lg text-[10px] font-black uppercase hover:bg-rose-100 transition-all">
                              <XCircle size={12} /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="px-8 py-16 text-center">
                    <FileText size={40} className="text-slate-200 mx-auto mb-3" />
                    <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No KYC submissions found</p>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-black uppercase">
          {filtered.length} submissions
        </div>
      </Card>

      {/* Detail modal */}
      {selected && !showReject && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">KYC Submission</h3>
                <p className="text-sm text-slate-500 mt-1">{selected.User ? `${selected.User.firstName} ${selected.User.lastName}` : '—'}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-slate-100 rounded-xl"><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="p-8 space-y-4">
              {[
                { label: 'Email',   value: selected.User?.email,       icon: Mail  },
                { label: 'Phone',   value: selected.User?.phoneNumber1, icon: Phone },
                { label: 'Status',  value: selected.status || 'pending', icon: ShieldCheck },
                { label: 'Submitted', value: new Date(selected.createdAt).toLocaleString('en-NG'), icon: Clock },
              ].filter(f => f.value).map((item, i) => (
                <div key={i} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 shadow-sm">
                    <item.icon size={18} strokeWidth={2.5} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{item.label}</p>
                    <p className="text-sm font-bold text-slate-900">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
            {(selected.status || 'pending').toLowerCase() === 'pending' && (
              <div className="p-8 pt-0 flex gap-3">
                <button onClick={() => { setSelected(null); }} className="flex-1 py-3 bg-slate-50 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-100 transition-all">Close</button>
                <button onClick={() => setShowReject(true)} className="flex-1 py-3 bg-rose-50 text-rose-700 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-rose-100 transition-all border border-rose-100">Reject</button>
                <button onClick={() => { handleApprove(selected.id); setSelected(null); }} disabled={acting === selected.id}
                  className="flex-1 py-3 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2">
                  {acting === selected.id ? <Loader2 size={14} className="animate-spin" /> : <><CheckCircle2 size={14} /> Approve</>}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject reason modal */}
      {showReject && selected && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">Reject KYC</h3>
                <p className="text-sm text-slate-500 mt-1">Provide a reason for rejection</p>
              </div>
              <button onClick={() => setShowReject(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="p-8 space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Rejection Reason (optional)</label>
                <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={3}
                  placeholder="e.g. Documents unclear, address mismatch..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 resize-none transition-all" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowReject(false)} className="flex-1 py-4 bg-slate-50 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-100 transition-all">Cancel</button>
                <button onClick={handleReject} disabled={acting === selected.id}
                  className="flex-1 py-4 bg-rose-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2">
                  {acting === selected.id ? <Loader2 size={14} className="animate-spin" /> : <><XCircle size={14} /> Confirm Reject</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KycPage;
