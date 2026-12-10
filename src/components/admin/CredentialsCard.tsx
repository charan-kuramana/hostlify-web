import { Copy, KeyRound, MessageCircle } from 'lucide-react'
import { useToastStore } from '../../store/toastStore'

/** One-time login details, with copy and WhatsApp share (free, no SMS needed). */
export default function CredentialsCard({ name, loginId, password, loginLabel = 'Mobile', loginPath = '/auth/login', whatsappTo }: {
  name?: string
  loginId: string
  password: string
  loginLabel?: string
  loginPath?: string
  whatsappTo?: string | null
}) {
  const { show } = useToastStore()
  const appUrl = `${window.location.origin}${loginPath}`
  const greeting = name ? `Hi ${name.split(' ')[0]},` : 'Hi,'
  const text = [
    `${greeting} your Hostlify login is ready.`,
    '',
    `Open: ${appUrl}`,
    `${loginLabel}: ${loginId}`,
    `Password: ${password}`,
    '',
    'Please change the password after you log in (menu → Change password).',
  ].join('\n')
  const phone = (whatsappTo ?? loginId).replace(/\D/g, '').slice(-10)
  const wa = phone.length === 10
    ? `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`

  return (
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 space-y-2">
      <div className="flex items-center gap-2 text-emerald-800">
        <KeyRound size={16} />
        <p className="text-sm font-semibold">Login details (shown only once)</p>
      </div>
      <div className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-sm">
        <span className="text-gray-500">{loginLabel}</span><span className="font-mono font-semibold text-gray-900 break-all">{loginId}</span>
        <span className="text-gray-500">Password</span><span className="font-mono font-semibold text-gray-900">{password}</span>
      </div>
      <div className="flex gap-2 pt-1 flex-wrap">
        <a href={wa} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
          <MessageCircle size={14} /> Send on WhatsApp
        </a>
        <button type="button"
          onClick={() => navigator.clipboard?.writeText(text).then(() => show('success', 'Copied', 'Login details copied.')).catch(() => show('info', 'Login details', text))}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-white text-emerald-800 text-xs font-semibold">
          <Copy size={14} /> Copy
        </button>
      </div>
    </div>
  )
}
