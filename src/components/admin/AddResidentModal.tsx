import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPlus, X } from 'lucide-react'
import { addResident, type AddResidentResult } from '../../api/staff'
import { errMsg } from '../../api/ops'
import BedPicker from './BedPicker'
import CredentialsCard from './CredentialsCard'

const inputCls = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400'
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

const BILLING = [
  { key: 'MOVE_IN', title: 'New resident', hint: 'Bill the first month from the check-in date' },
  { key: 'THIS_MONTH', title: 'Already living here', hint: 'Bill this month; no bill for earlier months' },
  { key: 'NEXT_MONTH', title: 'Already paid this month', hint: 'First bill comes next month' },
] as const

/**
 * Staff: add someone who has no app account (walk-in, or moving the existing residents over from a register
 * or Excel). Creates their login and gives them a bed in one go; shows a one-time password to share.
 */
export default function AddResidentModal({ hostelId, onClose }: { hostelId: number; onClose: () => void }) {
  const qc = useQueryClient()
  const [f, setF] = useState({ firstName: '', lastName: '', mobile: '', email: '', gender: '', checkInDate: today(), monthlyRent: '', advanceAmount: '', advancePaymentMode: 'CASH' })
  const [billing, setBilling] = useState<string>('MOVE_IN')
  const [bedId, setBedId] = useState<number | null>(null)
  const [roomRent, setRoomRent] = useState<number | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState<AddResidentResult | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))

  const mut = useMutation({
    mutationFn: () => addResident({ ...f, bedId, billingStart: billing, monthlyRent: f.monthlyRent || undefined, advanceAmount: f.advanceAmount || 0 }),
    onSuccess: (r) => {
      setDone(r)
      ;['pending-allocations', 'hostellers', 'members', 'floors-availability', 'rooms-availability', 'beds', 'occupancy'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }))
    },
    onError: (e) => setErr(errMsg(e)),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (!/^[6-9]\d{9}$/.test(f.mobile.replace(/\D/g, '').slice(-10))) return setErr('Enter a valid 10-digit mobile number')
    if (!bedId) return setErr('Choose a free bed')
    mut.mutate()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <UserPlus size={18} className="text-brand-600" />
            <h2 className="font-bold text-gray-900">{done ? 'Resident added' : 'Add resident'}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>

        {done ? (
          <div className="space-y-4">
            <CredentialsCard name={`${f.firstName} ${f.lastName}`.trim()} loginId={done.loginId} password={done.tempPassword} />
            {!done.hasEmail && <p className="text-xs text-gray-500">No email was given, so they can't reset the password themselves. If they forget it, use <b>Reset password</b> on their profile.</p>}
            <div className="flex gap-2">
              <button onClick={() => { setDone(null); setBedId(null); setF((s) => ({ ...s, firstName: '', lastName: '', mobile: '', email: '', monthlyRent: '', advanceAmount: '' })) }}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700">Add another</button>
              <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient">Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">First name *</label>
                <input required value={f.firstName} onChange={set('firstName')} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Last name</label>
                <input value={f.lastName} onChange={set('lastName')} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Mobile *</label>
                <input required inputMode="numeric" value={f.mobile} onChange={set('mobile')} placeholder="98xxxxxx10" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Email (optional)</label>
                <input type="email" value={f.email} onChange={set('email')} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Gender</label>
                <select value={f.gender} onChange={set('gender')} className={inputCls + ' bg-white'}>
                  <option value="">—</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Check-in date</label>
                <input type="date" required value={f.checkInDate} max={today()} onChange={set('checkInDate')} className={inputCls} />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1">Bed</p>
              <BedPicker hostelId={hostelId} onChange={(id, rent) => { setBedId(id); setRoomRent(rent ?? null) }} />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Monthly rent ₹</label>
                <input type="number" min={1} value={f.monthlyRent} onChange={set('monthlyRent')} placeholder={roomRent ? String(roomRent) : 'Room rate'} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Deposit held ₹</label>
                <input type="number" min={0} value={f.advanceAmount} onChange={set('advanceAmount')} placeholder="0" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Paid by</label>
                <select value={f.advancePaymentMode} onChange={set('advancePaymentMode')} className={inputCls + ' bg-white'}>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank</option>
                </select>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1.5">Billing</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {BILLING.map((b) => (
                  <button type="button" key={b.key} onClick={() => setBilling(b.key)} aria-pressed={billing === b.key}
                    className={`text-left rounded-xl border px-3 py-2 ${billing === b.key ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-brand-200'}`}>
                    <p className="text-sm font-semibold text-gray-800">{b.title}</p>
                    <p className="text-[11px] text-gray-500 leading-snug">{b.hint}</p>
                  </button>
                ))}
              </div>
            </div>

            {err && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">{err}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600">Cancel</button>
              <button type="submit" disabled={mut.isPending} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient disabled:opacity-60">
                {mut.isPending ? 'Adding…' : 'Add resident'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
