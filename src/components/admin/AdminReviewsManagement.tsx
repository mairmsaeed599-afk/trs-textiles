import React, { useEffect, useMemo, useState } from 'react';
import { Star, Check, X, Trash2, MessageSquare, RefreshCw, Search } from 'lucide-react';

export interface AdminReviewRow {
  id?: number | string;
  _id?: string;
  product_id?: number | string;
  product_name?: string;
  product_title?: string;
  customer_name?: string;
  reviewerName?: string;
  user_name?: string;
  customer_email?: string;
  rating?: number;
  comment?: string;
  message?: string;
  review_text?: string;
  admin_reply?: string;
  status?: 'pending' | 'approved' | 'rejected' | string;
  created_at?: string;
}

interface AdminReviewsProps {
  token?: string | null;
}

function getAuthHeaders(token?: string | null): HeadersInit {
  const saved =
    token ||
    (typeof localStorage !== 'undefined'
      ? localStorage.getItem('trs_admin_token') ||
        localStorage.getItem('admin_token') ||
        localStorage.getItem('token') || localStorage.getItem('trs_token') || localStorage.getItem('auth_token') ||
        ''
      : '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (saved) headers['Authorization'] = `Bearer ${saved}`;
  return headers;
}

export default function AdminReviewsManagement({ token }: AdminReviewsProps) {
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const keyOf = (r: AdminReviewRow, idx = 0) => String(r.id ?? r._id ?? idx);

  const statusOf = (r: AdminReviewRow): 'pending' | 'approved' | 'rejected' => {
    const s = String(r.status || 'pending').toLowerCase();
    if (s === 'approved' || s === 'rejected') return s;
    return 'pending';
  };

  const fetchReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/reviews', {
        credentials: 'include',
        headers: getAuthHeaders(token),
      });
      if (!res.ok) throw new Error(`Failed to load reviews (${res.status})`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.reviews || data?.items || [];
      setReviews(Array.isArray(list) ? list : []);
    } catch (e: any) {
      setError(e?.message || 'Unable to load reviews');
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const counts = useMemo(() => {
    let pending = 0, approved = 0, rejected = 0;
    for (const r of reviews) {
      const st = statusOf(r);
      if (st === 'approved') approved++;
      else if (st === 'rejected') rejected++;
      else pending++;
    }
    return { pending, approved, rejected, total: reviews.length };
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      const st = statusOf(r);
      if (tab !== 'all' && st !== tab) return false;
      if (!q) return true;
      const hay = [
        r.customer_name,
        r.reviewerName,
        r.user_name,
        r.product_title,
        r.product_name,
        r.comment,
        r.message,
        r.review_text,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [reviews, tab, search]);

  const patchReview = async (
    r: AdminReviewRow,
    idx: number,
    payload: { status?: 'pending' | 'approved' | 'rejected'; admin_reply?: string }
  ) => {
    const id = keyOf(r, idx);
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders(token),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Update failed (${res.status})`);
      setReviews((prev) =>
        prev.map((item, i) => (keyOf(item, i) === id ? { ...item, ...payload } : item))
      );
      if (payload.admin_reply !== undefined) {
        setReplyOpenId(null);
        setReplyDraft('');
      }
    } catch (e: any) {
      setError(e?.message || 'Could not update review');
    } finally {
      setBusyId(null);
    }
  };

  const deleteReview = async (r: AdminReviewRow, idx: number) => {
    const id = keyOf(r, idx);
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(token),
      });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      setReviews((prev) => prev.filter((item, i) => keyOf(item, i) !== id));
    } catch (e: any) {
      setError(e?.message || 'Could not delete review');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#0A1F3A]">Customer Reviews</h2>
          <p className="text-xs text-slate-500">
            Ratings &amp; messages only — approved reviews appear live on the storefront
          </p>
        </div>
        <button
          type="button"
          onClick={fetchReviews}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          {(
            [
              ['pending', `Pending (${counts.pending})`],
              ['approved', `Approved (${counts.approved})`],
              ['rejected', `Rejected (${counts.rejected})`],
              ['all', `All (${counts.total})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={
                tab === key
                  ? 'rounded-lg bg-[#0A1F3A] px-3 py-1.5 text-white'
                  : 'rounded-lg bg-slate-100 px-3 py-1.5 text-slate-700 hover:bg-slate-200'
              }
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer or message..."
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#0A1F3A]"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No reviews in this tab.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((r, idx) => {
            const id = keyOf(r, idx);
            const st = statusOf(r);
            const rating = Math.max(1, Math.min(5, Number(r.rating ?? 5)));
            const buyer = r.customer_name || r.reviewerName || r.user_name || 'Customer';
            const productLabel =
              r.product_title || r.product_name || (r.product_id ? `Product #${r.product_id}` : 'Storefront');
            const msg = r.comment || r.message || r.review_text || '';
            const dateStr = r.created_at ? new Date(r.created_at).toLocaleDateString() : '';

            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{buyer}</div>
                      <div className="text-[11px] text-slate-500">
                        {productLabel}
                        {dateStr ? ` • ${dateStr}` : ''}
                      </div>
                    </div>
                    <span
                      className={
                        st === 'approved'
                          ? 'rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700'
                          : st === 'rejected'
                          ? 'rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700'
                          : 'rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700'
                      }
                    >
                      {st === 'approved' ? 'Live on Web' : st === 'rejected' ? 'Rejected' : 'Pending'}
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="h-3.5 w-3.5" fill={n <= rating ? 'currentColor' : 'none'} />
                    ))}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700">{msg}</p>

                  {r.admin_reply && (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-800">Admin Reply: </span>
                      {r.admin_reply}
                    </div>
                  )}

                  {replyOpenId === id && (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={2}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Write reply..."
                        className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-[#0A1F3A]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === id}
                          onClick={() => patchReview(r, idx, { admin_reply: replyDraft.trim() })}
                          className="rounded-lg bg-[#0A1F3A] px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          Save Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyOpenId(null);
                            setReplyDraft('');
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === id}
                      onClick={() => patchReview(r, idx, { status: 'approved' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === id}
                      onClick={() => patchReview(r, idx, { status: 'rejected' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyOpenId(id);
                        setReplyDraft(r.admin_reply || '');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Reply
                    </button>
                    <button
                      type="button"
                      disabled={busyId === id}
                      onClick={() => deleteReview(r, idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
