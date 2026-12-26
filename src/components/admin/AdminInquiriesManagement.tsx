import React, { useEffect, useMemo, useState } from 'react';
import { Mail, RefreshCw, Search, Send, Trash2, ExternalLink, X } from 'lucide-react';

type InquiryStatus = 'new' | 'in_progress' | 'resolved';

interface InquiryRow {
  id: number;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: InquiryStatus | string;
  admin_notes?: string;
  created_at?: string;
}

interface AdminInquiriesProps {
  token?: string;
}

export default function AdminInquiriesManagement({ token }: AdminInquiriesProps) {
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const [replyTarget, setReplyTarget] = useState<InquiryRow | null>(null);
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replyNotice, setReplyNotice] = useState<string | null>(null);
  const [sendingReply, setSendingReply] = useState(false);

  const authHeaders = (): HeadersInit => {
    const h: Record<string, string> = {};
    const resolvedToken =
      token ||
      (typeof window !== "undefined"
        ? localStorage.getItem("trs_admin_token") ||
          localStorage.getItem("admin_token") ||
          localStorage.getItem("token") ||
          localStorage.getItem("trs_token") ||
          localStorage.getItem("auth_token") ||
          ""
        : "");
    if (resolvedToken) h.Authorization = `Bearer ${resolvedToken}`;
    return h;
  };

  const fetchInquiries = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/inquiries', {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`Failed to load inquiries (${res.status})`);
      const data = await res.json();
      setInquiries(Array.isArray(data?.inquiries) ? data.inquiries : []);
    } catch (e: any) {
      setError(e?.message || 'Unable to load inquiries');
      setInquiries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const counts = useMemo(() => {
    let fresh = 0;
    let progress = 0;
    let resolved = 0;
    for (const row of inquiries) {
      if (row.status === 'resolved') resolved++;
      else if (row.status === 'in_progress') progress++;
      else fresh++;
    }
    return { fresh, progress, resolved, total: inquiries.length };
  }, [inquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(row.name || '').toLowerCase().includes(q) ||
        String(row.email || '').toLowerCase().includes(q) ||
        String(row.subject || '').toLowerCase().includes(q) ||
        String(row.message || '').toLowerCase().includes(q)
      );
    });
  }, [inquiries, statusFilter, search]);

  const updateRow = async (row: InquiryRow, nextStatus: InquiryStatus, nextNotes?: string) => {
    setBusyId(row.id);
    setError(null);
    try {
      const notes = nextNotes !== undefined ? nextNotes : row.admin_notes || '';
      const res = await fetch(`/api/admin/inquiries/${row.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ status: nextStatus, admin_notes: notes }),
      });
      if (!res.ok) throw new Error(`Update failed (${res.status})`);
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: nextStatus, admin_notes: notes } : item
        )
      );
    } catch (e: any) {
      setError(e?.message || 'Could not update inquiry');
    } finally {
      setBusyId(null);
    }
  };

  const deleteRow = async (row: InquiryRow) => {
    setBusyId(row.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/inquiries/${row.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      setInquiries((prev) => prev.filter((item) => item.id !== row.id));
    } catch (e: any) {
      setError(e?.message || 'Could not delete inquiry');
    } finally {
      setBusyId(null);
    }
  };

  const openReplyModal = (row: InquiryRow) => {
    setReplyTarget(row);
    setReplySubject(`Re: ${row.subject || 'Your Inquiry'} | TRS TEXTILES`);
    setReplyBody('');
    setReplyNotice(null);
  };

  const sendEmailReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget || !replyBody.trim()) return;
    setSendingReply(true);
    setReplyNotice(null);
    try {
      const res = await fetch(`/api/admin/inquiries/${replyTarget.id}/reply`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          subject: replySubject.trim(),
          message: replyBody.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Reply failed (${res.status})`);
      }
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === replyTarget.id
            ? { ...item, status: 'resolved', admin_notes: data.admin_notes || item.admin_notes }
            : item
        )
      );
      setReplyTarget(null);
      setReplyBody('');
    } catch (err: any) {
      setReplyNotice(err?.message || 'Failed to send email reply');
    } finally {
      setSendingReply(false);
    }
  };

  const mailtoHref = (row: InquiryRow) => {
    const subj = encodeURIComponent(`Re: ${row.subject || 'Your Inquiry'} | TRS TEXTILES`);
    const body = encodeURIComponent(`Hello ${row.name || 'Customer'},\n\n`);
    return `mailto:${encodeURIComponent(row.email)}?subject=${subj}&body=${body}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#0A1F3A]">Contact Inquiries</h2>
          <p className="text-sm text-slate-500">
            Customer messages from Contact Us ? reply via email and track status
          </p>
        </div>
        <button
          type="button"
          onClick={fetchInquiries}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', `All (${counts.total})`],
              ['new', `New (${counts.fresh})`],
              ['in_progress', `In Progress (${counts.progress})`],
              ['resolved', `Resolved (${counts.resolved})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                statusFilter === key
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, subject..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading inquiries...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No inquiries in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0B1F3A]">{row.name}</span>
                    <span className="text-xs text-slate-500">&lt;{row.email}&gt;</span>
                    {row.phone && <span className="text-xs text-slate-500">? {row.phone}</span>}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        row.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : row.status === 'in_progress'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {row.status === 'in_progress' ? 'In Progress' : row.status === 'resolved' ? 'Resolved' : 'New'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-800">{row.subject}</p>
                </div>
                {row.created_at && (
                  <span className="text-xs text-slate-400">
                    {new Date(row.created_at).toLocaleString()}
                  </span>
                )}
              </div>

              <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                {row.message}
              </p>

              {row.admin_notes && (
                <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-600 font-sans">
                  {row.admin_notes}
                </pre>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openReplyModal(row)}
                  disabled={busyId === row.id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#16325b] disabled:opacity-50"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Reply via Email
                </button>
                <a
                  href={mailtoHref(row)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Mail App
                </a>
                {row.status !== 'in_progress' && (
                  <button
                    type="button"
                    onClick={() => updateRow(row, 'in_progress')}
                    disabled={busyId === row.id}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    Mark In Progress
                  </button>
                )}
                {row.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => updateRow(row, 'resolved')}
                    disabled={busyId === row.id}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    Mark Resolved
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteRow(row)}
                  disabled={busyId === row.id}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {replyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#0B1F3A]">Reply to {replyTarget.name}</h3>
                <p className="text-xs text-slate-500">{replyTarget.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={sendEmailReply} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
                <input
                  value={replySubject}
                  onChange={(e) => setReplySubject(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Message</label>
                <textarea
                  rows={5}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  required
                  placeholder="Write your email reply..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              {replyNotice && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 space-y-1.5">
                  <p>{replyNotice}</p>
                  <a
                    href={mailtoHref(replyTarget)}
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    Open in Mail App instead
                  </a>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingReply}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white hover:bg-[#16325b] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {sendingReply ? 'Sending...' : 'Send Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
