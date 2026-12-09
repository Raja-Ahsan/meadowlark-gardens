import { useEffect, useState } from 'react'
import { useDragScroll } from '@/hooks/useDragScroll'
import { api } from '@/lib/api'
import SettingImageUpload from '@/components/admin/SettingImageUpload'

const inputClass = 'w-full px-3 py-2 rounded-xl border border-forest-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500/30'
const labelClass = 'block text-xs font-sans font-600 text-forest-700 mb-1'

type Tab = 'general' | 'contact' | 'payments' | 'ups' | 'smtp'

const CONTACT_KEYS = [
  'site_email', 'site_phone', 'contact_page_subtitle', 'contact_address',
  'contact_phone_note', 'contact_email_note', 'business_hours_weekday', 'business_hours_sunday',
  'footer_description', 'social_facebook', 'social_instagram', 'social_twitter', 'social_youtube', 'social_pinterest',
] as const

export default function AdminSettingsPage() {
  const tabsScrollRef = useDragScroll<HTMLDivElement>()
  const [tab, setTab] = useState<Tab>('general')
  const [settings, setSettings] = useState<Record<string, Record<string, string>>>({})
  const [saving, setSaving] = useState(false)
  const [testEmail, setTestEmail] = useState('')
  const [testingUps, setTestingUps] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    api.getSettings().then(r => {
      const incoming = r.settings || {}
      setSettings({
        ...incoming,
        smtp: {
          ...(incoming.smtp || {}),
          admin_notification_email: incoming.smtp?.admin_notification_email || 'webengineer009@gmail.com',
        },
      })
    }).catch(() => {})
  }, [])

  const get = (group: string, key: string) => settings[group]?.[key] || ''

  const set = (group: string, key: string, value: string) => {
    setSettings(s => ({ ...s, [group]: { ...s[group], [key]: value } }))
  }

  const save = async (group: string, keys?: readonly string[]) => {
    setSaving(true)
    setMessage('')
    try {
      const payload = keys
        ? Object.fromEntries(keys.map(k => [k, get(group, k)]))
        : (settings[group] || {})
      await api.updateSettings(payload, group)
      setMessage('Settings saved successfully.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleTestEmail = async () => {
    try {
      const res = await api.testEmail(testEmail)
      setMessage(res.message)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed')
    }
  }

  const handleTestUps = async () => {
    setTestingUps(true)
    setMessage('')
    try {
      const res = await api.testUpsConnection()
      setMessage(res.message)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'UPS test failed')
    } finally {
      setTestingUps(false)
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'contact', label: 'Contact & Footer' },
    { id: 'payments', label: 'Payment Gateways' },
    { id: 'ups', label: 'UPS Shipping' },
    { id: 'smtp', label: 'SMTP' },
  ]

  return (
    <div className="space-y-6">
      <div><h1 className="font-sans font-700 text-2xl text-forest-900">Settings</h1><p className="text-sage-600 text-sm mt-1">Configure store settings</p></div>

      <div ref={tabsScrollRef} className="flex gap-1 sm:gap-2 border-b border-forest-100 pb-0 overflow-x-auto scrollbar-hide">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`shrink-0 whitespace-nowrap px-3 sm:px-4 py-2.5 text-sm font-sans font-600 border-b-2 ${tab === t.id ? 'border-forest-700 text-forest-900' : 'border-transparent text-sage-500'}`}>{t.label}</button>
        ))}
      </div>

      {message && <div className="px-4 py-3 rounded-xl bg-forest-50 text-forest-800 text-sm">{message}</div>}

      <div className="bg-white rounded-2xl border border-forest-100 p-4 sm:p-6 shadow-sm max-w-2xl">
        {tab === 'general' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Website branding</h2>
              <div className="space-y-5">
                <SettingImageUpload
                  label="Header logo"
                  hint="Shown in the site navigation bar. Recommended: PNG or SVG with transparent background, max height ~48px."
                  value={get('general', 'header_logo')}
                  onChange={v => set('general', 'header_logo', v)}
                  previewClass="h-10 max-w-[180px] object-contain"
                />
                <SettingImageUpload
                  label="Footer logo"
                  hint="Shown in the site footer. Can be a lighter version for dark backgrounds."
                  value={get('general', 'footer_logo')}
                  onChange={v => set('general', 'footer_logo', v)}
                  previewClass="h-10 max-w-[180px] object-contain"
                />
                <SettingImageUpload
                  label="Favicon"
                  hint="Browser tab icon. Use a square image (32×32 or 64×64 PNG/ICO)."
                  value={get('general', 'favicon')}
                  onChange={v => set('general', 'favicon', v)}
                  accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/jpeg,image/webp,.ico"
                  previewClass="w-10 h-10 object-contain"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-forest-100">
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Store details</h2>
              <div className="space-y-4">
                {[
                  ['site_name', 'Site Name'],
                  ['tax_rate', 'Tax Rate (%)'], ['currency', 'Currency'],
                ].map(([key, label]) => (
                  <div key={key}><label className={labelClass}>{label}</label>
                    <input className={inputClass} value={get('general', key)} onChange={e => set('general', key, e.target.value)} />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-forest-100">
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Wholesale</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Minimum cart quantity</label>
                  <input
                    type="number"
                    min={1}
                    className={inputClass}
                    value={get('general', 'wholesale_min_cart_qty')}
                    onChange={e => set('general', 'wholesale_min_cart_qty', e.target.value)}
                  />
                  <p className="text-xs text-sage-500 mt-1">
                    Total units required in the wholesale cart before checkout (e.g. 25).
                  </p>
                </div>
                <div>
                  <label className="flex items-center justify-between p-3 rounded-xl border border-forest-100 cursor-pointer">
                    <span className="text-sm font-sans font-600 text-forest-800">Show disclaimer on wholesale shop</span>
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-forest-700"
                      checked={get('general', 'wholesale_disclaimer_enabled') !== 'false'}
                      onChange={e => set('general', 'wholesale_disclaimer_enabled', e.target.checked ? 'true' : 'false')}
                    />
                  </label>
                </div>
                <div>
                  <label className={labelClass}>Wholesale portal disclaimer</label>
                  <textarea
                    rows={4}
                    className={inputClass}
                    value={get('general', 'wholesale_disclaimer_text')}
                    onChange={e => set('general', 'wholesale_disclaimer_text', e.target.value)}
                    placeholder="Enter the yellow ticker disclaimer shown on the wholesale shop tab..."
                  />
                  <p className="text-xs text-sage-500 mt-1">
                    Shown as the scrolling yellow banner on the wholesale Shop tab. Leave blank to hide even when enabled.
                  </p>
                </div>
                <div>
                  <label className="flex items-center justify-between p-3 rounded-xl border border-forest-100 cursor-pointer">
                    <span className="text-sm font-sans font-600 text-forest-800">Show second disclaimer on wholesale shop</span>
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-forest-700"
                      checked={get('general', 'wholesale_banner_enabled') !== 'false'}
                      onChange={e => set('general', 'wholesale_banner_enabled', e.target.checked ? 'true' : 'false')}
                    />
                  </label>
                </div>
                <div>
                  <label className={labelClass}>Second wholesale portal disclaimer</label>
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={get('general', 'wholesale_banner_text')}
                    onChange={e => set('general', 'wholesale_banner_text', e.target.value)}
                    placeholder="Enter the green info banner shown under the yellow ticker..."
                  />
                  <p className="text-xs text-sage-500 mt-1">
                    Shown as the green info banner under the yellow ticker on the wholesale Shop tab. Leave blank to hide even when enabled.
                  </p>
                </div>
              </div>
            </div>

            <button onClick={() => save('general')} disabled={saving} className="px-6 py-2.5 bg-forest-700 text-white rounded-xl text-sm font-600">{saving ? 'Saving...' : 'Save General Settings'}</button>
          </div>
        )}

        {tab === 'contact' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Contact page</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Page subtitle</label>
                  <input className={inputClass} value={get('general', 'contact_page_subtitle')} onChange={e => set('general', 'contact_page_subtitle', e.target.value)} placeholder="We'd love to hear from you..." />
                </div>
                <div>
                  <label className={labelClass}>Address</label>
                  <textarea rows={3} className={inputClass} value={get('general', 'contact_address')} onChange={e => set('general', 'contact_address', e.target.value)} placeholder={'1247 Meadowlark Lane\nFranklin, TN 37064'} />
                  <p className="text-xs text-sage-500 mt-1">One line per address row (shown on Contact page and footer).</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Phone number</label>
                    <input className={inputClass} value={get('general', 'site_phone')} onChange={e => set('general', 'site_phone', e.target.value)} placeholder="(615) 555-0182" />
                  </div>
                  <div>
                    <label className={labelClass}>Phone note</label>
                    <input className={inputClass} value={get('general', 'contact_phone_note')} onChange={e => set('general', 'contact_phone_note', e.target.value)} placeholder="Mon–Sat 8am – 5pm" />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Email address</label>
                    <input type="email" className={inputClass} value={get('general', 'site_email')} onChange={e => set('general', 'site_email', e.target.value)} placeholder="hello@meadowlarkgardens.com" />
                  </div>
                  <div>
                    <label className={labelClass}>Email note</label>
                    <input className={inputClass} value={get('general', 'contact_email_note')} onChange={e => set('general', 'contact_email_note', e.target.value)} placeholder="We reply within 24 hours" />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Weekday hours</label>
                    <input className={inputClass} value={get('general', 'business_hours_weekday')} onChange={e => set('general', 'business_hours_weekday', e.target.value)} placeholder="Mon–Sat: 8:00am – 5:30pm" />
                  </div>
                  <div>
                    <label className={labelClass}>Sunday hours</label>
                    <input className={inputClass} value={get('general', 'business_hours_sunday')} onChange={e => set('general', 'business_hours_sunday', e.target.value)} placeholder="Sunday: 10:00am – 3:00pm" />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-forest-100">
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Footer</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Footer description</label>
                  <textarea rows={3} className={inputClass} value={get('general', 'footer_description')} onChange={e => set('general', 'footer_description', e.target.value)} placeholder="Short tagline about your business..." />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-forest-100">
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Social links</h2>
              <p className="text-xs text-sage-500 mb-4">Leave blank to hide an icon. Icons only appear when a URL is set.</p>
              <div className="space-y-4">
                {[
                  ['social_facebook', 'Facebook URL'],
                  ['social_instagram', 'Instagram URL'],
                  ['social_twitter', 'Twitter / X URL'],
                  ['social_youtube', 'YouTube URL'],
                  ['social_pinterest', 'Pinterest URL'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className={labelClass}>{label}</label>
                    <input type="url" className={inputClass} value={get('general', key)} onChange={e => set('general', key, e.target.value)} placeholder="https://" />
                  </div>
                ))}
              </div>
            </div>

            <button onClick={() => save('general', CONTACT_KEYS)} disabled={saving} className="px-6 py-2.5 bg-forest-700 text-white rounded-xl text-sm font-600">{saving ? 'Saving...' : 'Save Contact & Footer'}</button>
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            {[
              ['authorize_net_enabled', 'Authorize.net (Credit Card)'],
              ['stripe_enabled', 'Stripe'],
              ['paypal_enabled', 'PayPal'],
              ['bank_transfer_enabled', 'Bank Transfer'],
              ['cod_enabled', 'Cash on Delivery'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between p-3 rounded-xl border border-forest-100">
                <span className="font-600 text-sm">{label}</span>
                <input type="checkbox" checked={get('general', key) === 'true'} onChange={e => set('general', key, e.target.checked ? 'true' : 'false')} />
              </label>
            ))}
            <p className="text-xs text-sage-500">
              Authorize.net API Login ID, Transaction Key, and Client Key are read from the server <code className="font-mono">.env</code> file
              (<code className="font-mono">AUTHORIZE_NET_*</code> or legacy <code className="font-mono">AUTHORIZE_*</code>). Enable the toggle above to show Credit Card at checkout.
            </p>
            <div><label className={labelClass}>Stripe Publishable Key</label><input className={inputClass} value={get('general', 'stripe_key')} onChange={e => set('general', 'stripe_key', e.target.value)} placeholder="pk_live_..." /></div>
            <div><label className={labelClass}>Stripe Secret Key</label><input type="password" className={inputClass} value={get('general', 'stripe_secret')} onChange={e => set('general', 'stripe_secret', e.target.value)} /></div>
            <button onClick={() => save('general')} disabled={saving} className="px-6 py-2.5 bg-forest-700 text-white rounded-xl text-sm font-600">{saving ? 'Saving...' : 'Save Payment Settings'}</button>
          </div>
        )}

        {tab === 'ups' && (
          <div className="space-y-6">
            <p className="text-sm text-sage-600">
              Prefer credentials in server <code className="font-mono text-xs">.env</code> (
              <code className="font-mono text-xs">UPS_CLIENT_ID</code>,{' '}
              <code className="font-mono text-xs">UPS_CLIENT_SECRET</code>,{' '}
              <code className="font-mono text-xs">UPS_ENVIRONMENT</code>).
              Values below are used only when env credentials are empty. Get keys at{' '}
              <a href="https://developer.ups.com" target="_blank" rel="noreferrer" className="text-forest-700 underline">developer.ups.com</a>.
            </p>

            <label className="flex items-center justify-between p-3 rounded-xl border border-forest-100">
              <span className="font-600 text-sm">Enable UPS shipping</span>
              <input type="checkbox" checked={get('general', 'ups_enabled') === 'true'} onChange={e => set('general', 'ups_enabled', e.target.checked ? 'true' : 'false')} />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-forest-100">
              <span className="font-600 text-sm">Use sandbox (testing)</span>
              <input type="checkbox" checked={get('general', 'ups_sandbox') === 'true'} onChange={e => set('general', 'ups_sandbox', e.target.checked ? 'true' : 'false')} />
            </label>

            <div className="space-y-4">
              <div><label className={labelClass}>Client ID</label><input className={inputClass} value={get('general', 'ups_client_id')} onChange={e => set('general', 'ups_client_id', e.target.value)} /></div>
              <div><label className={labelClass}>Client Secret</label><input type="password" className={inputClass} value={get('general', 'ups_client_secret')} onChange={e => set('general', 'ups_client_secret', e.target.value)} /></div>
              <div><label className={labelClass}>UPS Account Number</label><input className={inputClass} value={get('general', 'ups_account_number')} onChange={e => set('general', 'ups_account_number', e.target.value)} placeholder="Shipper account #" /></div>
            </div>

            <div className="pt-4 border-t border-forest-100">
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Ship-from address</h2>
              <div className="space-y-4">
                {[
                  ['ups_shipper_name', 'Business name'],
                  ['ups_shipper_address_line', 'Street address'],
                  ['ups_shipper_city', 'City'],
                  ['ups_shipper_state', 'State'],
                  ['ups_shipper_postal_code', 'ZIP code'],
                  ['ups_shipper_country', 'Country code'],
                ].map(([key, label]) => (
                  <div key={key}><label className={labelClass}>{label}</label><input className={inputClass} value={get('general', key)} onChange={e => set('general', key, e.target.value)} /></div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-forest-100">
              <h2 className="font-sans font-700 text-forest-900 text-sm mb-4">Promotions</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Free shipping threshold ($)</label>
                  <input className={inputClass} value={get('general', 'ups_free_shipping_threshold')} onChange={e => set('general', 'ups_free_shipping_threshold', e.target.value)} placeholder="75" />
                  <p className="text-xs text-sage-500 mt-1">Orders at or above this subtotal ship free. Checkout uses live UPS rates only — there is no flat-rate fallback.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button onClick={() => save('general')} disabled={saving} className="px-6 py-2.5 bg-forest-700 text-white rounded-xl text-sm font-600">{saving ? 'Saving...' : 'Save UPS Settings'}</button>
              <button type="button" onClick={handleTestUps} disabled={testingUps} className="px-6 py-2.5 border border-forest-200 rounded-xl text-sm font-600">{testingUps ? 'Testing...' : 'Test UPS Connection'}</button>
            </div>
          </div>
        )}

        {tab === 'smtp' && (
          <div className="space-y-4">
            <p className="text-sm text-sage-600">
              SMTP credentials and From Email are used only to send mail. Admin alerts (orders, wholesale applications, contact form, etc.) go to the Admin Notification Email below.
            </p>
            {[
              ['smtp_host', 'SMTP Host'], ['smtp_port', 'Port'], ['smtp_username', 'Username'],
              ['smtp_password', 'Password'], ['smtp_encryption', 'Encryption'], ['smtp_from_name', 'From Name'], ['smtp_from_email', 'From Email'],
            ].map(([key, label]) => (
              <div key={key}><label className={labelClass}>{label}</label>
                <input type={key.includes('password') ? 'password' : 'text'} className={inputClass} value={get('smtp', key)} onChange={e => set('smtp', key, e.target.value)} />
              </div>
            ))}
            <div>
              <label className={labelClass}>Admin Notification Email</label>
              <input
                type="email"
                className={inputClass}
                value={get('smtp', 'admin_notification_email')}
                onChange={e => set('smtp', 'admin_notification_email', e.target.value)}
                placeholder="webengineer009@gmail.com"
              />
              <p className="text-xs text-sage-500 mt-1">
                All administrative notifications are sent to this address. Customer emails (order confirmations, password resets, etc.) still go to the customer.
              </p>
            </div>
            <button
              onClick={() => save('smtp', [
                'smtp_host', 'smtp_port', 'smtp_username', 'smtp_password', 'smtp_encryption',
                'smtp_from_name', 'smtp_from_email', 'admin_notification_email',
              ] as const)}
              disabled={saving}
              className="px-6 py-2.5 bg-forest-700 text-white rounded-xl text-sm font-600"
            >{saving ? 'Saving...' : 'Save SMTP Settings'}</button>
            <div className="pt-4 border-t border-forest-100">
              <label className={labelClass}>Test Email Address</label>
              <div className="flex gap-2">
                <input className={inputClass} value={testEmail} onChange={e => setTestEmail(e.target.value)} placeholder="test@example.com" />
                <button onClick={handleTestEmail} className="px-4 py-2 border border-forest-200 rounded-xl text-sm font-600 whitespace-nowrap">Send Test</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
