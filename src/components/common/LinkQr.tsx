import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download } from 'lucide-react'

/** A scannable QR for a link, with a download button so owners can print it for the notice board. */
export default function LinkQr({ url, fileName = 'hostlify-qr.png' }: { url: string; fileName?: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let live = true
    QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: 'M' })
      .then((d) => { if (live) setSrc(d) })
      .catch(() => { if (live) setSrc('') })
    return () => { live = false }
  }, [url])

  return (
    <div className="flex flex-col items-center gap-2">
      {src
        ? <img src={src} alt="QR code" className="w-44 h-44 rounded-2xl border border-gray-100" />
        : <div className="w-44 h-44 rounded-2xl bg-gray-50 animate-pulse" />}
      {src && (
        <a href={src} download={fileName}
          className="flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline">
          <Download size={13} /> Download for printing
        </a>
      )}
    </div>
  )
}
