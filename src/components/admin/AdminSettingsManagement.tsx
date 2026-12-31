import React, { useEffect, useState } from 'react';
import {
  Store,
  Truck,
  CreditCard,
  Mail,
  Shield,
  Sliders,
  Save,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';

export type SettingsTabKey =
  | 'store'
  | 'delivery'
  | 'payments'
  | 'notifications'
  | 'security'
  | 'maintenance';

export interface ZoneRate {
  zone: string;
  fee: number;
  eta: string;
}

export interface StoreSettingsPayload {
  store: {
    name: string;
    tagline: string;
    announcementBar: string;
    announcementEnabled: boolean;
    supportEmail: string;
    whatsappNumber: string;
    warehouseAddress: string;
    invoiceFooterNote: string;
    returnPolicyUrl: string;
    socials: {
      facebook: string;
      instagram: string;
      youtube: string;
      tiktok: string;
      linkedin: string;
    };
  };
  delivery: {
    mode: 'flat' | 'free_threshold' | 'zone';
    flatShippingFee: number;
    freeShippingThreshold: number;
    freeDeliveryEnabled: boolean;
    estimatedDeliveryDays: string;
    packagingFeeEnabled: boolean;
    packagingFee: number;
    zones: ZoneRate[];
  };
  payments: {
    codEnabled: boolean;
    bankTransferEnabled: boolean;
    bankAccountDetails: string;
    jazzcashEnabled: boolean;
    jazzcashAccountDetails: string;
    cardGatewayEnabled: boolean;
    minCodAmount: number;
    maxCodAmount: number;
    requireConfirmationForHighValue: boolean;
    highValueThreshold: number;
    currencyDisplay: 'PKR / Rs.' | 'PKR' | 'Rs.';
    checkoutNote: string;
  };
  notifications: {
    smtpConnected: boolean;
    senderEmail: string;
    emailOtpEnabled: boolean;
    orderConfirmationEnabled: boolean;
    orderStatusUpdateEnabled: boolean;
    adminAlertRecipients: string;
  };
  maintenance: {
    checkoutMaintenanceMode: boolean;
    maintenanceMessage: string;
    defaultReviewModeration: 'require_approval' | 'auto_approve';
    lowStockThreshold: number;
    updatedAt?: string;
  };
}

const DEFAULT_SETTINGS: StoreSettingsPayload = {
  store: {
    name: 'TRS TEXTILE',
    tagline: 'Premium Unstitched Fabrics Collection',
    announcementBar: 'Free Delivery Across Pakistan on Orders Above Rs. 5,000',
    announcementEnabled: true,
    supportEmail: 'info@trstextiles.com',
    whatsappNumber: '+92 300 1234567',
    warehouseAddress: '123 Fashion Street, Lahore, Pakistan',
    invoiceFooterNote: 'Thank you for shopping with TRS TEXTILE.',
    returnPolicyUrl: 'https://trstextiles.com/returns',
    socials: {
      facebook: '',
      instagram: '',
      youtube: '',
      tiktok: '',
      linkedin: '',
    },
  },
  delivery: {
    mode: 'flat',
    flatShippingFee: 250,
    freeShippingThreshold: 5000,
    freeDeliveryEnabled: false,
    estimatedDeliveryDays: '2-4 Business Days',
    packagingFeeEnabled: false,
    packagingFee: 0,
    zones: [
      { zone: 'Lahore', fee: 150, eta: '1-2 Business Days' },
      { zone: 'Other Cities', fee: 300, eta: '3-5 Business Days' },
    ],
  },
  payments: {
    codEnabled: true,
    bankTransferEnabled: false,
    bankAccountDetails: '',
    jazzcashEnabled: false,
    jazzcashAccountDetails: '',
    cardGatewayEnabled: false,
    minCodAmount: 1000,
    maxCodAmount: 50000,
    requireConfirmationForHighValue: false,
    highValueThreshold: 15000,
    currencyDisplay: 'PKR / Rs.',
    checkoutNote: 'Cash on Delivery available across Pakistan.',
  },
  notifications: {
    smtpConnected: true,
    senderEmail: 'info@trstextiles.com',
    emailOtpEnabled: true,
    orderConfirmationEnabled: true,
    orderStatusUpdateEnabled: true,
    adminAlertRecipients: 'admin@trstextiles.com, support@trstextiles.com',
  },
  maintenance: {
    checkoutMaintenanceMode: false,
    maintenanceMessage: 'We are updating our checkout system. Please check back shortly.',
    defaultReviewModeration: 'require_approval',
    lowStockThreshold: 10,
    updatedAt: '',
  },
};

function mergeSettings(raw: any): StoreSettingsPayload {
  const d = raw?.settings || raw || {};
  return {
    store: {
      ...DEFAULT_SETTINGS.store,
      ...(d.store || {}),
      socials: {
        ...DEFAULT_SETTINGS.store.socials,
        ...(d.store?.socials || {}),
      },
    },
    delivery: {
      ...DEFAULT_SETTINGS.delivery,
      ...(d.delivery || {}),
      zones:
        Array.isArray(d.delivery?.zones) && d.delivery.zones.length
          ? d.delivery.zones
          : DEFAULT_SETTINGS.delivery.zones,
    },
    payments: {
      ...DEFAULT_SETTINGS.payments,
      ...(d.payments || {}),
    },
    notifications: {
      ...DEFAULT_SETTINGS.notifications,
      ...(d.notifications || {}),
    },
    maintenance: {
      ...DEFAULT_SETTINGS.maintenance,
      ...(d.maintenance || {}),
    },
  };
}

function flattenSettingsForApi(form: StoreSettingsPayload): Record<string, string> {
  return {
    store_name: form.store.name,
    tagline: form.store.tagline,
    announcement_bar: form.store.announcementBar,
    announcement_enabled: String(form.store.announcementEnabled),
    support_email: form.store.supportEmail,
    whatsapp_number: form.store.whatsappNumber,
    warehouse_address: form.store.warehouseAddress,
    invoice_footer_note: form.store.invoiceFooterNote,
    return_policy_url: form.store.returnPolicyUrl,
    social_facebook: form.store.socials.facebook,
    social_instagram: form.store.socials.instagram,
    social_youtube: form.store.socials.youtube,
    social_tiktok: form.store.socials.tiktok,
    social_linkedin: form.store.socials.linkedin,
    shipping_mode: form.delivery.mode,
    standard_shipping_fee: String(form.delivery.flatShippingFee),
    free_shipping_threshold: String(form.delivery.freeShippingThreshold),
    free_delivery_enabled: String(form.delivery.freeDeliveryEnabled),
    estimated_delivery_days: form.delivery.estimatedDeliveryDays,
    packaging_fee_enabled: String(form.delivery.packagingFeeEnabled),
    packaging_fee: String(form.delivery.packagingFee),
    city_rates_json: JSON.stringify(form.delivery.zones),
    cod_enabled: String(form.payments.codEnabled),
    bank_transfer_enabled: String(form.payments.bankTransferEnabled),
    bank_account_details: form.payments.bankAccountDetails,
    jazzcash_enabled: String(form.payments.jazzcashEnabled),
    jazzcash_account_details: form.payments.jazzcashAccountDetails,
    card_gateway_enabled: String(form.payments.cardGatewayEnabled),
    min_cod_amount: String(form.payments.minCodAmount),
    max_cod_amount: String(form.payments.maxCodAmount),
    require_cod_confirmation: String(form.payments.requireConfirmationForHighValue),
    high_value_threshold: String(form.payments.highValueThreshold),
    currency_display: form.payments.currencyDisplay,
    checkout_note: form.payments.checkoutNote,
    smtp_connected: String(form.notifications.smtpConnected),
    sender_email: form.notifications.senderEmail,
    email_otp_enabled: String(form.notifications.emailOtpEnabled),
    order_confirmation_email: String(form.notifications.orderConfirmationEnabled),
    order_status_email: String(form.notifications.orderStatusUpdateEnabled),
    admin_alert_recipients: form.notifications.adminAlertRecipients,
    checkout_maintenance_mode: String(form.maintenance.checkoutMaintenanceMode),
    maintenance_message: form.maintenance.maintenanceMessage,
    review_moderation_mode: form.maintenance.defaultReviewModeration,
    low_stock_threshold: String(form.maintenance.lowStockThreshold),
    settings_updated_at: form.maintenance.updatedAt || new Date().toISOString(),
  };
}

function unflattenSettingsFromApi(raw: any): StoreSettingsPayload {
  const m = raw?.settings && typeof raw.settings === 'object' ? raw.settings : raw || {};
  if (m.store && typeof m.store === 'object') return mergeSettings(m);
  let zones = DEFAULT_SETTINGS.delivery.zones;
  if (m.city_rates_json) {
    try {
      const parsed = JSON.parse(m.city_rates_json);
      if (Array.isArray(parsed) && parsed.length) zones = parsed;
    } catch {}
  }
  return mergeSettings({
    store: {
      name: m.store_name ?? DEFAULT_SETTINGS.store.name,
      tagline: m.tagline ?? DEFAULT_SETTINGS.store.tagline,
      announcementBar: m.announcement_bar ?? DEFAULT_SETTINGS.store.announcementBar,
      announcementEnabled: m.announcement_enabled === undefined ? true : String(m.announcement_enabled) === 'true',
      supportEmail: m.support_email ?? DEFAULT_SETTINGS.store.supportEmail,
      whatsappNumber: m.whatsapp_number ?? DEFAULT_SETTINGS.store.whatsappNumber,
      warehouseAddress: m.warehouse_address ?? DEFAULT_SETTINGS.store.warehouseAddress,
      invoiceFooterNote: m.invoice_footer_note ?? DEFAULT_SETTINGS.store.invoiceFooterNote,
      returnPolicyUrl: m.return_policy_url ?? DEFAULT_SETTINGS.store.returnPolicyUrl,
      socials: {
        facebook: m.social_facebook ?? '',
        instagram: m.social_instagram ?? '',
        youtube: m.social_youtube ?? '',
        tiktok: m.social_tiktok ?? '',
        linkedin: m.social_linkedin ?? '',
      },
    },
    delivery: {
      mode: m.shipping_mode ?? DEFAULT_SETTINGS.delivery.mode,
      flatShippingFee: Number(m.standard_shipping_fee ?? DEFAULT_SETTINGS.delivery.flatShippingFee),
      freeShippingThreshold: Number(m.free_shipping_threshold ?? DEFAULT_SETTINGS.delivery.freeShippingThreshold),
      freeDeliveryEnabled: String(m.free_delivery_enabled) === 'true',
      estimatedDeliveryDays: m.estimated_delivery_days ?? DEFAULT_SETTINGS.delivery.estimatedDeliveryDays,
      packagingFeeEnabled: String(m.packaging_fee_enabled) === 'true',
      packagingFee: Number(m.packaging_fee ?? 0),
      zones,
    },
    payments: {
      codEnabled: m.cod_enabled === undefined ? true : String(m.cod_enabled) === 'true',
      bankTransferEnabled: String(m.bank_transfer_enabled) === 'true',
      bankAccountDetails: m.bank_account_details ?? DEFAULT_SETTINGS.payments.bankAccountDetails,
      jazzcashEnabled: String(m.jazzcash_enabled) === 'true',
      jazzcashAccountDetails: m.jazzcash_account_details ?? DEFAULT_SETTINGS.payments.jazzcashAccountDetails,
      cardGatewayEnabled: String(m.card_gateway_enabled) === 'true',
      minCodAmount: Number(m.min_cod_amount ?? DEFAULT_SETTINGS.payments.minCodAmount),
      maxCodAmount: Number(m.max_cod_amount ?? DEFAULT_SETTINGS.payments.maxCodAmount),
      requireConfirmationForHighValue: String(m.require_cod_confirmation) === 'true',
      highValueThreshold: Number(m.high_value_threshold ?? DEFAULT_SETTINGS.payments.highValueThreshold),
      currencyDisplay: m.currency_display ?? DEFAULT_SETTINGS.payments.currencyDisplay,
      checkoutNote: m.checkout_note ?? DEFAULT_SETTINGS.payments.checkoutNote,
    },
    notifications: {
      smtpConnected: m.smtp_connected === undefined ? true : String(m.smtp_connected) === 'true',
      senderEmail: m.sender_email ?? DEFAULT_SETTINGS.notifications.senderEmail,
      emailOtpEnabled: m.email_otp_enabled === undefined ? true : String(m.email_otp_enabled) === 'true',
      orderConfirmationEnabled: m.order_confirmation_email === undefined ? true : String(m.order_confirmation_email) === 'true',
      orderStatusUpdateEnabled: m.order_status_email === undefined ? true : String(m.order_status_email) === 'true',
      adminAlertRecipients: m.admin_alert_recipients ?? DEFAULT_SETTINGS.notifications.adminAlertRecipients,
    },
    maintenance: {
      checkoutMaintenanceMode: String(m.checkout_maintenance_mode) === 'true',
      maintenanceMessage: m.maintenance_message ?? DEFAULT_SETTINGS.maintenance.maintenanceMessage,
      defaultReviewModeration: m.review_moderation_mode ?? DEFAULT_SETTINGS.maintenance.defaultReviewModeration,
      lowStockThreshold: Number(m.low_stock_threshold ?? DEFAULT_SETTINGS.maintenance.lowStockThreshold),
      updatedAt: m.settings_updated_at || '',
    },
  });
}

function authHeaders(token?: string | null): HeadersInit {
  const saved =
    token ||
    (typeof localStorage !== 'undefined'
      ? localStorage.getItem('trs_admin_token') ||
        localStorage.getItem('admin_token') ||
        localStorage.getItem('token') ||
        ''
      : '');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (saved) h['Authorization'] = `Bearer ${saved}`;
  return h;
}

export default function AdminSettingsManagement({
  token,
  adminEmail,
}: {
  token?: string | null;
  adminEmail?: string | null;
}) {
  const [tab, setTab] = useState<SettingsTabKey>('store');
  const [form, setForm] = useState<StoreSettingsPayload>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingMail, setTestingMail] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState(adminEmail || '');
  const [emailPassword, setEmailPassword] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [showPw, setShowPw] = useState({ cur: false, next: false, conf: false });

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/admin/settings', {
          credentials: 'include',
          headers: authHeaders(token),
        });
        if (res.ok) {
          const data = await res.json();
          if (alive) setForm(unflattenSettingsFromApi(data));
        }
      } catch {
        // Keep defaults
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  const saveSettings = async () => {
    setSaving(true);
    setBanner(null);
    try {
      const payload: StoreSettingsPayload = {
        ...form,
        maintenance: {
          ...form.maintenance,
          updatedAt: new Date().toISOString(),
        },
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(token),
        body: JSON.stringify({ settings: flattenSettingsForApi(payload) }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || err?.message || `Failed to save settings (${res.status})`);
      }
      const saved = await res.json();
      setForm(unflattenSettingsFromApi(saved));
      setBanner({ type: 'ok', text: 'Settings updated successfully!' });
    } catch (e: any) {
      setBanner({ type: 'err', text: e?.message || 'Could not save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const sendTestEmail = async () => {
    setTestingMail(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/settings/test-email', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(token),
        body: JSON.stringify({
          recipients: form.notifications.adminAlertRecipients,
          senderEmail: form.notifications.senderEmail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Test email failed.');
      setBanner({ type: 'ok', text: data?.message || 'Test email queued.' });
    } catch (e: any) {
      setBanner({ type: 'err', text: e?.message || 'Failed to send test email.' });
    } finally {
      setTestingMail(false);
    }
  };

  const changeAdminEmail = async () => {
    const trimmed = newAdminEmail.trim().toLowerCase();
    if (!trimmed || !emailPassword) {
      setBanner({ type: 'err', text: 'New login email and current password are required.' });
      return;
    }
    setSavingEmail(true);
    try {
      const res = await fetch('/api/admin/settings/email', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(token),
        body: JSON.stringify({ newEmail: trimmed, currentPassword: emailPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Login email update failed.');
      setEmailPassword('');
      setNewAdminEmail(data?.email || trimmed);
      setBanner({ type: 'ok', text: data?.message || 'Admin login email updated.' });
    } catch (e: any) {
      setBanner({ type: 'err', text: e?.message || 'Could not update login email.' });
    } finally {
      setSavingEmail(false);
    }
  };

  const updatePassword = async () => {
    setBanner(null);
    if (!currentPassword || !newPassword) {
      setBanner({ type: 'err', text: 'Enter current and new password.' });
      return;
    }
    if (newPassword.length < 8) {
      setBanner({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setBanner({ type: 'err', text: 'Confirm password does not match new password.' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/password', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(token),
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Password update failed.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setBanner({ type: 'ok', text: data?.message || 'Password validation passed.' });
    } catch (e: any) {
      setBanner({ type: 'err', text: e?.message || 'Could not update password.' });
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ key: SettingsTabKey; label: string; icon: React.ReactNode }> = [
    { key: 'store', label: 'Store & Brand', icon: <Store className="h-4 w-4" /> },
    { key: 'delivery', label: 'Delivery & Shipping', icon: <Truck className="h-4 w-4" /> },
    { key: 'payments', label: 'Payments & COD', icon: <CreditCard className="h-4 w-4" /> },
    { key: 'notifications', label: 'Email & OTP', icon: <Mail className="h-4 w-4" /> },
    { key: 'security', label: 'Security', icon: <Shield className="h-4 w-4" /> },
    { key: 'maintenance', label: 'Maintenance', icon: <Sliders className="h-4 w-4" /> },
  ];

  const inputCls =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0A1F3A]';
  const labelCls = 'mb-1 block text-xs font-semibold text-slate-700';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-slate-400">
            Settings &gt; {tabs.find((t) => t.key === tab)?.label}
          </p>
          <h2 className="border-l-4 border-[#B9A05B] pl-3 text-xl font-bold text-[#0A1F3A]">
            {tabs.find((t) => t.key === tab)?.label}
          </h2>
        </div>

        {form.maintenance.updatedAt && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8F7F3] px-3 py-1.5 text-xs text-slate-600">
            <Clock className="h-3.5 w-3.5 text-[#B9A05B]" />
            Last Saved: {new Date(form.maintenance.updatedAt).toLocaleString()}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setBanner(null);
              setTab(t.key);
            }}
            className={
              tab === t.key
                ? 'inline-flex items-center gap-2 rounded-lg bg-[#0A1F3A] px-3.5 py-2 text-xs font-semibold text-white'
                : 'inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50'
            }
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {banner && (
        <div
          className={
            banner.type === 'ok'
              ? 'flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800'
              : 'flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800'
          }
        >
          <span className="flex items-center gap-2">
            {banner.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {banner.text}
          </span>
          <button type="button" onClick={() => setBanner(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {tab === 'store' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>Store Name *</label>
                  <input
                    className={inputCls}
                    value={form.store.name}
                    onChange={(e) =>
                      setForm({ ...form, store: { ...form.store, name: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Tagline *</label>
                  <input
                    className={inputCls}
                    value={form.store.tagline}
                    onChange={(e) =>
                      setForm({ ...form, store: { ...form.store, tagline: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Support Email *</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={form.store.supportEmail}
                    onChange={(e) =>
                      setForm({ ...form, store: { ...form.store, supportEmail: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>WhatsApp / Phone Number *</label>
                  <input
                    className={inputCls}
                    value={form.store.whatsappNumber}
                    onChange={(e) =>
                      setForm({ ...form, store: { ...form.store, whatsappNumber: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Warehouse / Pickup Address *</label>
                  <input
                    className={inputCls}
                    value={form.store.warehouseAddress}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        store: { ...form.store, warehouseAddress: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Return &amp; Exchange Policy URL</label>
                  <input
                    className={inputCls}
                    value={form.store.returnPolicyUrl}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        store: { ...form.store, returnPolicyUrl: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div className="md:col-span-2 rounded-lg border border-[#E5E0D6] bg-[#FAF8F5] p-4 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <label className={labelCls}>Top Announcement Bar Text</label>
                    <p className="text-[11px] text-[#0B1F3A]/60">Shown at the very top of the storefront above the header.</p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B1F3A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.store.announcementEnabled}
                      onChange={(e) =>
                        setForm({ ...form, store: { ...form.store, announcementEnabled: e.target.checked } })
                      }
                    />
                    Enabled
                  </label>
                </div>
                <input
                  className={inputCls}
                  placeholder="Free Delivery Across Pakistan on Orders Above Rs. 5,000"
                  value={form.store.announcementBar}
                  onChange={(e) =>
                    setForm({ ...form, store: { ...form.store, announcementBar: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Invoice Footer Note</label>
                <input
                  className={inputCls}
                  value={form.store.invoiceFooterNote}
                  onChange={(e) =>
                    setForm({ ...form, store: { ...form.store, invoiceFooterNote: e.target.value } })
                  }
                />
              </div>

              <div>
                <label className={labelCls}>Social Links</label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {(['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin'] as const).map((k) => (
                    <input
                      key={k}
                      placeholder={`${k[0].toUpperCase() + k.slice(1)} URL`}
                      className={inputCls}
                      value={form.store.socials[k]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          store: {
                            ...form.store,
                            socials: { ...form.store.socials, [k]: e.target.value },
                          },
                        })
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveSettings}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0A1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

          {tab === 'delivery' && (
            <div className="space-y-5">
              <label className="flex items-center justify-between gap-3 rounded-lg border p-3 cursor-pointer">
                <span className="text-sm font-medium">Free Delivery (All Orders)</span>
                <input
                  type="checkbox"
                  checked={Boolean(form.delivery.freeDeliveryEnabled)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      delivery: { ...form.delivery, freeDeliveryEnabled: e.target.checked },
                    })
                  }
                />
              </label>
              <div>
                <label className={labelCls}>Shipping Mode</label>
                <div className="flex flex-wrap gap-3">
                  {(
                    [
                      ['flat', 'Flat Rate'],
                      ['free_threshold', 'Free Above Threshold'],
                      ['zone', 'City/Zone Based'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <label
                      key={val}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium"
                    >
                      <input
                        type="radio"
                        name="shippingMode"
                        checked={form.delivery.mode === val}
                        onChange={() =>
                          setForm({ ...form, delivery: { ...form.delivery, mode: val } })
                        }
                      />
                      {lbl}
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className={labelCls}>Flat Shipping Fee (PKR) *</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.delivery.flatShippingFee}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        delivery: { ...form.delivery, flatShippingFee: Number(e.target.value) || 0 },
                      })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Free Shipping Threshold (PKR) *</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.delivery.freeShippingThreshold}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        delivery: {
                          ...form.delivery,
                          freeShippingThreshold: Number(e.target.value) || 0,
                        },
                      })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Estimated Delivery Days</label>
                  <select
                    className={inputCls}
                    value={form.delivery.estimatedDeliveryDays}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        delivery: { ...form.delivery, estimatedDeliveryDays: e.target.value },
                      })
                    }
                  >
                    <option value="1-2 Business Days">1-2 Business Days</option>
                    <option value="2-4 Business Days">2-4 Business Days</option>
                    <option value="3-5 Business Days">3-5 Business Days</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className={labelCls}>City-wise Shipping Rates</label>
                {form.delivery.zones.map((z, idx) => (
                  <div key={z.zone} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input className={inputCls} value={z.zone} readOnly />
                    <input
                      type="number"
                      className={inputCls}
                      value={z.fee}
                      onChange={(e) => {
                        const zones = [...form.delivery.zones];
                        zones[idx] = { ...z, fee: Number(e.target.value) || 0 };
                        setForm({ ...form, delivery: { ...form.delivery, zones } });
                      }}
                    />
                    <input
                      className={inputCls}
                      value={z.eta}
                      onChange={(e) => {
                        const zones = [...form.delivery.zones];
                        zones[idx] = { ...z, eta: e.target.value };
                        setForm({ ...form, delivery: { ...form.delivery, zones } });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div>
                  <div className="text-sm font-semibold text-slate-800">Packaging Fee</div>
                  <div className="text-xs text-slate-500">Add optional gift/fabric box charge</div>
                </div>
                <input
                  type="checkbox"
                  checked={form.delivery.packagingFeeEnabled}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      delivery: { ...form.delivery, packagingFeeEnabled: e.target.checked },
                    })
                  }
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveSettings}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0A1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Cash on Delivery (COD)</div>
                  <div className="text-xs text-slate-500">Allow customers to pay on delivery</div>
                </div>
                <input
                  type="checkbox"
                  checked={form.payments.codEnabled}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      payments: { ...form.payments, codEnabled: e.target.checked },
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>Min COD Order Amount (PKR)</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.payments.minCodAmount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: { ...form.payments, minCodAmount: Number(e.target.value) || 0 },
                      })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Max COD Order Amount (PKR)</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.payments.maxCodAmount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: { ...form.payments, maxCodAmount: Number(e.target.value) || 0 },
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Advance / Confirmation Rule
                  </div>
                  <div className="text-xs text-slate-500">
                    Require advance confirmation for high-value orders
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.payments.requireConfirmationForHighValue}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      payments: {
                        ...form.payments,
                        requireConfirmationForHighValue: e.target.checked,
                      },
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>Currency Display</label>
                  <select
                    className={inputCls}
                    value={form.payments.currencyDisplay}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: {
                          ...form.payments,
                          currencyDisplay: e.target.value as StoreSettingsPayload['payments']['currencyDisplay'],
                        },
                      })
                    }
                  >
                    <option value="PKR / Rs.">PKR / Rs.</option>
                    <option value="PKR">PKR</option>
                    <option value="Rs.">Rs.</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Checkout Note</label>
                  <input
                    className={inputCls}
                    value={form.payments.checkoutNote}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: { ...form.payments, checkoutNote: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveSettings}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0A1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">SMTP / Gmail Sender</div>
                  <div className="text-xs text-slate-600">{form.notifications.senderEmail}</div>
                </div>
                <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                  {form.notifications.smtpConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Email OTP Verification</div>
                  <div className="text-xs text-slate-500">Send OTP for user login &amp; signup</div>
                </div>
                <input
                  type="checkbox"
                  checked={form.notifications.emailOtpEnabled}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notifications: { ...form.notifications, emailOtpEnabled: e.target.checked },
                    })
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Order Confirmation Email</div>
                  <div className="text-xs text-slate-500">Send email after placing order</div>
                </div>
                <input
                  type="checkbox"
                  checked={form.notifications.orderConfirmationEnabled}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notifications: {
                        ...form.notifications,
                        orderConfirmationEnabled: e.target.checked,
                      },
                    })
                  }
                />
              </div>

              <div>
                <label className={labelCls}>Admin Order-Alert Recipients</label>
                <input
                  className={inputCls}
                  value={form.notifications.adminAlertRecipients}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notifications: {
                        ...form.notifications,
                        adminAlertRecipients: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={testingMail}
                  onClick={sendTestEmail}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0A1F3A] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> {testingMail ? 'Sending...' : 'Send Test Email'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveSettings}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#0A1F3A] px-5 py-2.5 text-sm font-semibold text-[#0A1F3A] hover:bg-slate-50 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

                    {tab === 'security' && (
            <div className="space-y-6">
              <div className="rounded-lg border border-slate-200 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#0A1F3A]">Change Admin Login Email</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className={labelCls}>New Login Email *</label>
                    <input
                      type="email"
                      className={inputCls}
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="admin@trstextiles.com"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Current Password *</label>
                    <input
                      type="password"
                      className={inputCls}
                      value={emailPassword}
                      onChange={(e) => setEmailPassword(e.target.value)}
                      placeholder="Enter current password"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingEmail}
                  onClick={changeAdminEmail}
                  className="rounded-lg bg-[#0A1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16325B] disabled:opacity-50"
                >
                  {savingEmail ? 'Updating Email...' : 'Update Login Email'}
                </button>
              </div>
              <div className="rounded-lg border border-slate-200 p-4 space-y-4">
                <h3 className="text-sm font-semibold text-[#0A1F3A]">Change Admin Password</h3>
              <div>
                <label className={labelCls}>Current Password *</label>
                <div className="relative">
                  <input
                    type={showPw.cur ? 'text' : 'password'}
                    className={inputCls}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw({ ...showPw, cur: !showPw.cur })}
                    className="absolute right-3 top-2.5 text-slate-400"
                  >
                    {showPw.cur ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>New Password *</label>
                  <div className="relative">
                    <input
                      type={showPw.next ? 'text' : 'password'}
                      className={inputCls}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw({ ...showPw, next: !showPw.next })}
                      className="absolute right-3 top-2.5 text-slate-400"
                    >
                      {showPw.next ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Confirm Password *</label>
                  <div className="relative">
                    <input
                      type={showPw.conf ? 'text' : 'password'}
                      className={inputCls}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw({ ...showPw, conf: !showPw.conf })}
                      className="absolute right-3 top-2.5 text-slate-400"
                    >
                      {showPw.conf ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-sm font-medium text-slate-800">
                  {adminEmail || 'm.ramzan.5808@gmail.com'}
                </div>
                <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  Administrator
                </span>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={updatePassword}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0A1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> {saving ? 'Updating...' : 'Save Changes'}
                </button>
              </div>              </div>
            </div>
          )}

          {tab === 'maintenance' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Checkout Maintenance Mode
                  </div>
                  <div className="text-xs text-slate-500">Temporarily disable checkout</div>
                </div>
                <input
                  type="checkbox"
                  checked={form.maintenance.checkoutMaintenanceMode}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      maintenance: {
                        ...form.maintenance,
                        checkoutMaintenanceMode: e.target.checked,
                      },
                    })
                  }
                />
              </div>

              <div>
                <label className={labelCls}>Default Review Moderation</label>
                <select
                  className={inputCls}
                  value={form.maintenance.defaultReviewModeration}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      maintenance: {
                        ...form.maintenance,
                        defaultReviewModeration: e.target.value as
                          | 'require_approval'
                          | 'auto_approve',
                      },
                    })
                  }
                >
                  <option value="require_approval">Require Admin Approval</option>
                  <option value="auto_approve">Auto Approve</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>Maintenance Notice Message</label>
                <input
                  className={inputCls}
                  value={form.maintenance.maintenanceMessage}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      maintenance: { ...form.maintenance, maintenanceMessage: e.target.value },
                    })
                  }
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveSettings}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0A1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
