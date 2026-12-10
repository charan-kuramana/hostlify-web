import { useState } from 'react'
import { Download, FileSpreadsheet } from 'lucide-react'
import { getAllDues, getPaymentRecords } from '../../api/staff'
import { useToastStore } from '../../store/toastStore'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const OPEN = ['UNPAID', 'PARTIAL', 'OVERDUE']
const num = (n: unknown) => Math.round(Number(n ?? 0) * 100) / 100
const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

/** CSV that opens cleanly in Excel / Google Sheets (BOM keeps ₹ and non-English names intact). */
function download(name: string, rows: (string | number | null | undefined)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

/** Owner reports: who owes what (with days overdue), and a month's collections by payment mode. */
export default function ReportsExport({ hostelId }: { hostelId: number }) {
  const { show } = useToastStore()
  const [month, setMonth] = useState(todayIST().slice(0, 7))
  const [busy, setBusy] = useState<string | null>(null)

  const outstanding = async () => {
    setBusy('dues')
    try {
      const dues: any[] = await getAllDues(hostelId)
      const today = new Date(todayIST())
      const open = dues.filter((d) => OPEN.includes(d.status)).map((d) => {
        const balance = num(d.amount) - num(d.paidAmount)
        const late = d.dueDate ? Math.max(0, Math.floor((today.getTime() - new Date(d.dueDate).getTime()) / 86400000)) : 0
        return { d, balance, late }
      }).filter((x) => x.balance > 0).sort((a, b) => b.late - a.late)
      if (!open.length) { show('success', 'Nothing outstanding', 'Every bill is paid.'); return }
      const total = open.reduce((s, x) => s + x.balance, 0)
      download(`outstanding-dues-${todayIST()}.csv`, [
        ['Resident', 'Mobile', 'Room', 'For', 'Type', 'Due date', 'Bill ₹', 'Paid ₹', 'Balance ₹', 'Days overdue'],
        ...open.map(({ d, balance, late }) => [
          d.hostellerName, d.hostellerMobile, d.roomNumber,
          d.periodMonth ? `${MONTHS[d.periodMonth - 1]} ${d.periodYear}` : '', d.dueType ?? 'RENT', d.dueDate,
          num(d.amount), num(d.paidAmount), num(balance), late,
        ]),
        [],
        ['Total outstanding', '', '', '', '', '', '', '', num(total), `${open.length} bill(s)`],
      ])
    } catch {
      show('error', 'Could not export', 'Please try again.')
    } finally { setBusy(null) }
  }

  const collections = async () => {
    setBusy('col')
    try {
      const records: any[] = await getPaymentRecords(hostelId)
      const rows = records.filter((r) => String(r.paymentDate ?? r.createdAt ?? '').slice(0, 7) === month)
        .sort((a, b) => String(a.paymentDate ?? a.createdAt).localeCompare(String(b.paymentDate ?? b.createdAt)))
      if (!rows.length) { show('info', 'No payments', `Nothing was collected in ${month}.`); return }
      const byMode = new Map<string, number>()
      rows.forEach((r) => byMode.set(r.paymentMethod ?? 'OTHER', (byMode.get(r.paymentMethod ?? 'OTHER') ?? 0) + num(r.amount)))
      const total = rows.reduce((s, r) => s + num(r.amount), 0)
      download(`collections-${month}.csv`, [
        ['Date', 'Receipt no', 'Resident', 'Mobile', 'For', 'Type', 'Mode', 'Reference', 'Amount ₹'],
        ...rows.map((r) => [
          String(r.paymentDate ?? r.createdAt ?? '').slice(0, 10), r.receiptNo, r.hostellerName, r.hostellerMobile,
          r.periodMonth ? `${MONTHS[r.periodMonth - 1]} ${r.periodYear}` : r.period, r.dueType, r.paymentMethod, r.transactionRef, num(r.amount),
        ]),
        [],
        ['Summary by mode'],
        ...[...byMode.entries()].map(([m, v]) => [m, '', '', '', '', '', '', '', num(v)]),
        ['TOTAL', '', '', '', '', '', '', '', num(total)],
      ])
    } catch {
      show('error', 'Could not export', 'Please try again.')
    } finally { setBusy(null) }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 mr-auto">
        <FileSpreadsheet size={18} className="text-emerald-600" />
        <div>
          <p className="text-sm font-bold text-gray-800">Reports</p>
          <p className="text-[11px] text-gray-400">Download for Excel or Google Sheets</p>
        </div>
      </div>
      <button onClick={outstanding} disabled={!!busy}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
        <Download size={14} /> {busy === 'dues' ? 'Preparing…' : 'Outstanding dues'}
      </button>
      <div className="flex items-center gap-1.5">
        <input type="month" value={month} max={todayIST().slice(0, 7)} onChange={(e) => setMonth(e.target.value)}
          aria-label="Collections month" className="px-2 py-1.5 rounded-lg border border-gray-200 text-xs" />
        <button onClick={collections} disabled={!!busy}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
          <Download size={14} /> {busy === 'col' ? 'Preparing…' : 'Collections'}
        </button>
      </div>
    </div>
  )
}
