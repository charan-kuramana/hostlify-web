import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { KeyRound, X } from 'lucide-react'
import { apiClient } from '../../api/client'
import { useToastStore } from '../../store/toastStore'

const inputCls = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400'

/** Any signed-in user: change their own password. Other devices are signed out; this one keeps working. */
export default function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { show } = useToastStore()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const mut = useMutation({
    mutationFn: () => apiClient.post('/account/change-password', { currentPassword: current, newPassword: next }).then((r) => r.data),
    onSuccess: (res) => {
      const t = res?.data
      if (t?.accessToken) {
        localStorage.setItem('hostlify-access-token', t.accessToken)
        if (t.refreshToken) localStorage.setItem('hostlify-refresh-token', t.refreshToken)
      }
      show('success', 'Password changed', 'Use the new password next time you log in.')
      onClose()
    },
    onError: (e: any) => setErr(e?.response?.data?.message ?? 'Could not change the password.'),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (next.length < 8) return setErr('New password must be at least 8 characters')
    if (next !== confirm) return setErr('The new passwords do not match')
    mut.mutate()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-brand-600" />
            <h2 className="font-bold text-gray-900">Change password</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>
        <div>
          <label htmlFor="pw-current" className="block text-xs font-semibold text-gray-500 mb-1">Current password</label>
          <input id="pw-current" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="pw-new" className="block text-xs font-semibold text-gray-500 mb-1">New password (8+ characters)</label>
          <input id="pw-new" type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="pw-confirm" className="block text-xs font-semibold text-gray-500 mb-1">Repeat new password</label>
          <input id="pw-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
        </div>
        {err && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">{err}</p>}
        <button type="submit" disabled={mut.isPending} className="w-full py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient disabled:opacity-60">
          {mut.isPending ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </div>
  )
}
