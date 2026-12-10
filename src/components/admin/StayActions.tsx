import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRightLeft, History, IndianRupee, KeyRound, X } from 'lucide-react'
import { changeResidentRent, getStayChanges, resetResidentPassword, transferResident } from '../../api/staff'
import { errMsg } from '../../api/ops'
import { useAuthStore } from '../../store/authStore'
import { useToastStore } from '../../store/toastStore'
import BedPicker from './BedPicker'
import CredentialsCard from './CredentialsCard'

const inputCls = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400'
const inr = (n: any) => '₹' + Number(n ?? 0).toLocaleString('en-IN')
const thisMonth = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7)
const MANAGERS = ['OWNER', 'ADMIN', 'MANAGER']

function Shell({ title, icon, onClose, children }: { title: string; icon: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">{icon}<h2 className="font-bold text-gray-900">{title}</h2></div>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Member page: move room, change rent, reset password, and the history of those changes. */
export default function StayActions({ member }: { member: any }) {
  const qc = useQueryClient()
  const { show } = useToastStore()
  const { activeHostelId, subRole } = useAuthStore()
  const canPrice = !subRole || MANAGERS.includes(subRole)
  const [open, setOpen] = useState<null | 'move' | 'rent' | 'reset'>(null)
  const bookingId: number | undefined = member.bookingId
  const active = !!bookingId && member.status === 'ACTIVE'

  const { data: history = [] } = useQuery({
    queryKey: ['stay-changes', bookingId],
    queryFn: () => getStayChanges(bookingId!),
    enabled: !!bookingId,
  })
  const refresh = () => ['member', 'members', 'dues-all', 'stay-changes', 'floors-availability', 'rooms-availability', 'beds', 'occupancy']
    .forEach((k) => qc.invalidateQueries({ queryKey: [k] }))

  // Move room
  const [bedId, setBedId] = useState<number | null>(null)
  const [moveRent, setMoveRent] = useState('')
  const [moveNote, setMoveNote] = useState('')
  const move = useMutation({
    mutationFn: () => transferResident(bookingId!, { bedId: bedId!, newRent: moveRent ? Number(moveRent) : undefined, note: moveNote || undefined }),
    onSuccess: () => { refresh(); setOpen(null); show('success', 'Moved', `${member.name} has been moved.`) },
    onError: (e) => show('error', 'Could not move', errMsg(e)),
  })

  // Change rent
  const [rent, setRent] = useState('')
  const [from, setFrom] = useState(thisMonth())
  const [rentNote, setRentNote] = useState('')
  const rentMut = useMutation({
    mutationFn: () => changeResidentRent(bookingId!, { newRent: Number(rent), fromMonth: from, note: rentNote || undefined }),
    onSuccess: (r) => {
      refresh(); setOpen(null)
      show('success', 'Rent updated', r.billsUpdated ? `${r.billsUpdated} unpaid bill(s) updated to the new rent.` : 'Applies to the next bills.')
    },
    onError: (e) => show('error', 'Could not change rent', errMsg(e)),
  })

  // Reset password
  const [creds, setCreds] = useState<{ loginId: string; tempPassword: string } | null>(null)
  const reset = useMutation({
    mutationFn: () => resetResidentPassword(member.id),
    onSuccess: (r) => setCreds(r),
    onError: (e) => show('error', 'Could not reset', errMsg(e)),
  })

  const btn = 'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50'

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="font-bold text-gray-800 text-sm">Stay</p>
        <div className="flex gap-2 flex-wrap">
          {active && <button className={btn} onClick={() => { setBedId(null); setMoveRent(''); setMoveNote(''); setOpen('move') }}><ArrowRightLeft size={14} /> Move room</button>}
          {active && canPrice && <button className={btn} onClick={() => { setRent(''); setFrom(thisMonth()); setRentNote(''); setOpen('rent') }}><IndianRupee size={14} /> Change rent</button>}
          <button className={btn} onClick={() => { setCreds(null); setOpen('reset') }}><KeyRound size={14} /> Reset password</button>
        </div>
      </div>

      {history.length > 0 ? (
        <ul className="space-y-1.5">
          {history.map((h: any) => (
            <li key={h.id} className="flex items-start gap-2 text-xs text-gray-600">
              <History size={13} className="mt-0.5 text-gray-400 shrink-0" />
              <span>
                <b className="text-gray-800">{new Date(h.effectiveDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</b>{' · '}
                {h.changeType === 'TRANSFER' ? <>Moved {h.fromLabel} → {h.toLabel}</> : <>Rent changed</>}
                {h.newRent != null && <> ({inr(h.oldRent)} → {inr(h.newRent)})</>}
                {h.note && <span className="text-gray-400"> — {h.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="text-xs text-gray-400">No room moves or rent changes yet.</p>}

      {open === 'move' && (
        <Shell title="Move to another bed" icon={<ArrowRightLeft size={18} className="text-brand-600" />} onClose={() => setOpen(null)}>
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (bedId) move.mutate() }} className="space-y-3">
            <p className="text-sm text-gray-600">Now in <b>{member.roomNumber ?? '—'}</b>. The stay, bills and history stay the same.</p>
            <BedPicker hostelId={activeHostelId!} onChange={(id) => setBedId(id)} />
            {canPrice && (
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">New rent ₹ (leave empty to keep {inr(member.monthlyRent)})</label>
                <input type="number" min={1} value={moveRent} onChange={(e) => setMoveRent(e.target.value)} className={inputCls} />
              </div>
            )}
            <input value={moveNote} onChange={(e) => setMoveNote(e.target.value)} placeholder="Reason (optional)" className={inputCls} />
            <button disabled={!bedId || move.isPending} className="w-full py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient disabled:opacity-60">
              {move.isPending ? 'Moving…' : 'Move resident'}
            </button>
          </form>
        </Shell>
      )}

      {open === 'rent' && (
        <Shell title="Change rent" icon={<IndianRupee size={18} className="text-brand-600" />} onClose={() => setOpen(null)}>
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (Number(rent) > 0) rentMut.mutate() }} className="space-y-3">
            <p className="text-sm text-gray-600">Current rent <b>{inr(member.monthlyRent)}</b>. Unpaid bills from the chosen month are updated; paid bills are not changed.</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">New rent ₹</label>
                <input type="number" min={1} required value={rent} onChange={(e) => setRent(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">From month</label>
                <input type="month" required value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
              </div>
            </div>
            <input value={rentNote} onChange={(e) => setRentNote(e.target.value)} placeholder="Reason (optional), e.g. yearly increase" className={inputCls} />
            <button disabled={rentMut.isPending} className="w-full py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient disabled:opacity-60">
              {rentMut.isPending ? 'Saving…' : 'Save new rent'}
            </button>
          </form>
        </Shell>
      )}

      {open === 'reset' && (
        <Shell title="Reset password" icon={<KeyRound size={18} className="text-brand-600" />} onClose={() => setOpen(null)}>
          {creds ? (
            <CredentialsCard name={member.name} loginId={creds.loginId} password={creds.tempPassword} />
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">{member.name} gets a new one-time password and is signed out everywhere. Share it with them on WhatsApp.</p>
              <button onClick={() => reset.mutate()} disabled={reset.isPending} className="w-full py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient disabled:opacity-60">
                {reset.isPending ? 'Resetting…' : 'Create new password'}
              </button>
            </div>
          )}
        </Shell>
      )}
    </div>
  )
}
