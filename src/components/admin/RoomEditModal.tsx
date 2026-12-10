import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import { deleteBed, deleteRoom, getBedsByRoom, renameBed, updateRoom } from '../../api/staff'
import { errMsg } from '../../api/ops'
import { useToastStore } from '../../store/toastStore'

const inputCls = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400'
const TYPES = ['SINGLE', 'DOUBLE', 'TRIPLE', 'FOUR', 'DORMITORY']

/** Owner/manager: fix a room's name, sharing type, rent and bed names; remove empty beds or the room. */
export default function RoomEditModal({ room, onClose }: { room: { id: number; name: string; type?: string; rent?: number | null }; onClose: () => void }) {
  const qc = useQueryClient()
  const { show } = useToastStore()
  const [name, setName] = useState(room.name)
  const [type, setType] = useState((room.type ?? 'SINGLE').toUpperCase())
  const [rent, setRent] = useState(room.rent ? String(room.rent) : '')
  const [editingBed, setEditingBed] = useState<{ id: number; name: string } | null>(null)

  const { data: beds = [] } = useQuery({ queryKey: ['beds', room.id], queryFn: () => getBedsByRoom(room.id) })
  const refresh = () => ['structure', 'beds', 'floors-availability', 'rooms-availability', 'occupancy'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }))
  const fail = (title: string) => (e: unknown) => show('error', title, errMsg(e))

  const save = useMutation({
    mutationFn: () => updateRoom(room.id, { roomName: name, roomType: type, rentAmount: rent === '' ? undefined : rent }),
    onSuccess: () => { refresh(); show('success', 'Room saved', `${name} updated.`); onClose() },
    onError: fail('Could not save room'),
  })
  const rename = useMutation({
    mutationFn: (b: { id: number; name: string }) => renameBed(b.id, b.name),
    onSuccess: () => { refresh(); setEditingBed(null) },
    onError: fail('Could not rename bed'),
  })
  const removeBed = useMutation({
    mutationFn: (id: number) => deleteBed(id),
    onSuccess: () => { refresh(); show('success', 'Bed removed', '') },
    onError: fail('Could not remove bed'),
  })
  const removeRoom = useMutation({
    mutationFn: () => deleteRoom(room.id),
    onSuccess: () => { refresh(); show('success', 'Room removed', `${room.name} and its beds were removed.`); onClose() },
    onError: fail('Could not remove room'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Edit room {room.name}</h2>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Sharing</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls + ' bg-white'}>
              {[...new Set([...TYPES, type])].map((t) => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Rent ₹ / bed</label>
            <input type="number" min={0} value={rent} onChange={(e) => setRent(e.target.value)} placeholder="Hostel rate" className={inputCls} />
          </div>
        </div>
        <p className="text-[11px] text-gray-400 -mt-2">Rent here applies to new residents of this room. To change a current resident's rent, use <b>Change rent</b> on their profile.</p>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1.5">Beds</p>
          <ul className="divide-y divide-gray-50 border border-gray-100 rounded-xl">
            {(beds as any[]).map((b) => {
              const busy = b.status === 'OCCUPIED' || b.status === 'RESERVED'
              return (
                <li key={b.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  {editingBed && editingBed.id === b.id ? (
                    <>
                      <input autoFocus value={editingBed.name} onChange={(e) => setEditingBed({ id: b.id, name: e.target.value })}
                        className="flex-1 px-2 py-1 rounded-lg border border-gray-200 text-sm" />
                      <button aria-label="Save bed name" onClick={() => editingBed && rename.mutate(editingBed)} className="p-1.5 rounded-lg bg-brand-50 text-brand-700"><Check size={14} /></button>
                      <button aria-label="Cancel" onClick={() => setEditingBed(null)} className="p-1.5 rounded-lg bg-gray-100 text-gray-500"><X size={14} /></button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 font-medium text-gray-800">{b.bedName}</span>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full ${busy ? 'bg-brand-50 text-brand-700' : 'bg-gray-100 text-gray-500'}`}>{String(b.status).toLowerCase()}</span>
                      <button aria-label={`Rename ${b.bedName}`} onClick={() => setEditingBed({ id: b.id, name: b.bedName })} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"><Pencil size={13} /></button>
                      <button aria-label={`Remove ${b.bedName}`} disabled={busy || removeBed.isPending}
                        onClick={() => { if (confirm(`Remove ${b.bedName}?`)) removeBed.mutate(b.id) }}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-30"><Trash2 size={13} /></button>
                    </>
                  )}
                </li>
              )
            })}
            {(beds as any[]).length === 0 && <li className="px-3 py-2 text-xs text-gray-400">No beds.</li>}
          </ul>
        </div>

        <div className="flex gap-2">
          <button onClick={() => { if (confirm(`Remove room ${room.name} and all its beds? Only possible when nobody lives there.`)) removeRoom.mutate() }}
            disabled={removeRoom.isPending}
            className="px-3 py-2.5 rounded-xl border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 disabled:opacity-60">
            Delete room
          </button>
          <button onClick={() => save.mutate()} disabled={save.isPending || !name.trim()}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient disabled:opacity-60">
            {save.isPending ? 'Saving…' : 'Save room'}
          </button>
        </div>
      </div>
    </div>
  )
}
