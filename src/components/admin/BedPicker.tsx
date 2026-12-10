import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getFloorsWithAvailability, getRoomsWithAvailability, getBedsByRoom } from '../../api/staff'

const selectCls = 'w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-300'

/** Floor → room → free bed. Calls onChange with the bed id (or null) and the room's rent, if it has one. */
export default function BedPicker({ hostelId, onChange, excludeBedId }: {
  hostelId: number
  onChange: (bedId: number | null, roomRent?: number | null) => void
  excludeBedId?: number | null
}) {
  const [floorId, setFloorId] = useState<number | null>(null)
  const [roomId, setRoomId] = useState<number | null>(null)
  const [bedId, setBedId] = useState<number | null>(null)

  const { data: floors = [] } = useQuery({ queryKey: ['floors-availability', hostelId], queryFn: () => getFloorsWithAvailability(hostelId) })
  const { data: rooms = [] } = useQuery({ queryKey: ['rooms-availability', floorId], queryFn: () => getRoomsWithAvailability(floorId!), enabled: !!floorId })
  const { data: beds = [] } = useQuery({ queryKey: ['beds', roomId], queryFn: () => getBedsByRoom(roomId!), enabled: !!roomId })

  const freeFloors = (floors as any[]).filter((f) => (f.availableBeds ?? 0) > 0)
  const freeRooms = (rooms as any[]).filter((r) => (r.availableBeds ?? 0) > 0)
  const freeBeds = (beds as any[]).filter((b) => b.status === 'AVAILABLE' && b.id !== excludeBedId)
  const room = (rooms as any[]).find((r) => r.id === roomId)

  return (
    <div className="grid grid-cols-3 gap-2">
      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1">Floor</label>
        <select value={floorId ?? ''} className={selectCls}
          onChange={(e) => { setFloorId(e.target.value ? Number(e.target.value) : null); setRoomId(null); setBedId(null); onChange(null) }}>
          <option value="">Select</option>
          {freeFloors.map((f) => <option key={f.id} value={f.id}>{f.floorName ?? f.name}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1">Room</label>
        <select value={roomId ?? ''} disabled={!floorId} className={selectCls}
          onChange={(e) => { setRoomId(e.target.value ? Number(e.target.value) : null); setBedId(null); onChange(null) }}>
          <option value="">Select</option>
          {freeRooms.map((r) => <option key={r.id} value={r.id}>{r.roomName ?? r.roomNumber}{r.roomType ? ` · ${String(r.roomType).toLowerCase()}` : ''}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1">Bed</label>
        <select value={bedId ?? ''} disabled={!roomId} className={selectCls}
          onChange={(e) => {
            const id = e.target.value ? Number(e.target.value) : null
            setBedId(id)
            const rent = room?.rentAmount != null ? Number(room.rentAmount) : null
            onChange(id, rent && rent > 0 ? rent : null)
          }}>
          <option value="">Select</option>
          {freeBeds.map((b) => <option key={b.id} value={b.id}>{b.bedName ?? b.bedNumber}</option>)}
        </select>
      </div>
      {floors && freeFloors.length === 0 && (
        <p className="col-span-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-2.5 py-1.5">No free beds in this hostel right now.</p>
      )}
    </div>
  )
}
