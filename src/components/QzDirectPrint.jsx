import { useEffect, useMemo, useState } from 'react'
import qz from 'qz-tray'
import { PrinterCheck, RefreshCw } from 'lucide-react'
import { useLabelStore } from '../store/useLabelStore'
import { createBarcodeSvg } from '../utils/barcode'
import { resolveBarcodeValue, resolveTextValue } from '../utils/variables'

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]))
const rowsOf = (data, count) => { const rows = [], pending = []; const flush = () => { if (pending.length) { rows.push([...pending]); pending.length = 0 } }; data.forEach(row => { if (row.__break) flush(); else { pending.push(row); if (pending.length === count) flush() } }); flush(); return rows }

function directHtml(template, rows, columns, gap, marginX, marginY) {
  const cells = rows.flatMap(row => [...row, ...Array(columns - row.length).fill(null)])
  const width = template.widthMm * columns + gap * (columns - 1) + marginX * 2
  const height = Math.max(template.heightMm + marginY * 2, rows.length * template.heightMm + Math.max(0, rows.length - 1) * gap + marginY * 2)
  const objectHtml = row => template.objects.map(o => {
    const base = `position:absolute;left:${o.x}mm;top:${o.y}mm;width:${o.width}mm;height:${o.height}mm;transform:rotate(${o.rotation}deg);transform-origin:top left;overflow:hidden;`
    if (o.type === 'text') return `<div style="${base}font-family:${o.fontFamily};font-size:${o.fontSize}pt;font-weight:${o.fontStyle.includes('bold')?'bold':'normal'};font-style:${o.fontStyle.includes('italic')?'italic':'normal'};text-align:${o.align};color:${o.fill};line-height:1;white-space:nowrap">${escape(resolveTextValue(o, row))}</div>`
    if (o.type === 'image') return `<img alt="" src="${o.src}" style="${base}object-fit:fill">`
    try { return `<div style="${base}">${createBarcodeSvg({ ...o, value: resolveBarcodeValue(o, row) })}</div>` } catch { return '' }
  }).join('')
  const labels = cells.map(row => `<div class="label">${row ? objectHtml(row) : ''}</div>`).join('')
  return { width, height, html: `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0}.strip{width:${width}mm;height:${height}mm;padding:${marginY}mm ${marginX}mm;display:grid;grid-template-columns:repeat(${columns},${template.widthMm}mm);grid-auto-rows:${template.heightMm}mm;gap:${gap}mm}.label{position:relative;width:${template.widthMm}mm;height:${template.heightMm}mm;overflow:hidden}</style></head><body><div class="strip">${labels}</div></body></html>` }
}

export default function QzDirectPrint() {
  const store = useLabelStore(); const [printers, setPrinters] = useState([]); const [printer, setPrinter] = useState(() => localStorage.getItem('qz-citizen-printer') || ''); const [status, setStatus] = useState('Chưa kết nối QZ Tray'); const [busy, setBusy] = useState(false)
  const connect = async () => { setBusy(true); try { if (!qz.websocket.isActive()) await qz.websocket.connect({ retries: 2, delay: 1 }); const list = await qz.printers.find(); setPrinters(Array.isArray(list) ? list : [list]); const citizen = (Array.isArray(list) ? list : [list]).find(name => /citizen|cl-e720/i.test(name)); if (!printer && citizen) { setPrinter(citizen); localStorage.setItem('qz-citizen-printer', citizen) } setStatus('Đã kết nối QZ Tray') } catch (error) { setStatus(`Không kết nối được QZ Tray: ${error.message || error}`) } finally { setBusy(false) } }
  const selectPrinter = value => { setPrinter(value); localStorage.setItem('qz-citizen-printer', value) }
  const print = async () => { if (!printer) return setStatus('Hãy kết nối QZ Tray và chọn máy in Citizen.'); setBusy(true); try { if (!qz.websocket.isActive()) await qz.websocket.connect({ retries: 2, delay: 1 }); const p = store.printSettings, count = Math.max(1, Math.floor(p.columns) || 1), mx = p.marginXmm ?? p.marginMm ?? 0, my = p.marginYmm ?? p.marginMm ?? 0; const rows = rowsOf(store.selectedRows.map(index => store.rows[index]), count); if (!rows.length) throw new Error('Chưa có dòng dữ liệu được chọn để in.'); const job = directHtml(store.template, rows, count, p.gapMm, mx, my); const config = qz.configs.create(printer, { units: 'mm', size: { width: job.width, height: job.height }, rasterize: true, jobName: 'Tem Citizen CL-E720' }); await qz.print(config, [{ type: 'pixel', format: 'html', flavor: 'plain', data: job.html }]); setStatus(`Đã gửi ${rows.length} hàng tem tới ${printer}.`) } catch (error) { setStatus(`In thất bại: ${error.message || error}`) } finally { setBusy(false) } }
  useEffect(() => () => { if (qz.websocket.isActive()) qz.websocket.disconnect().catch(() => {}) }, [])
  return <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 p-3"><div className="flex items-center justify-between"><b className="text-sm text-emerald-900">In thẳng Citizen qua QZ Tray</b><button disabled={busy} onClick={connect} className="rounded border border-emerald-600 bg-white p-1 text-emerald-700 disabled:opacity-50" title="Kết nối / làm mới máy in"><RefreshCw size={15}/></button></div><select className="property-input mt-2" value={printer} onChange={e => selectPrinter(e.target.value)}><option value="">-- Chọn máy in Windows --</option>{printers.map(name => <option key={name} value={name}>{name}</option>)}</select><p className="mt-2 text-xs text-emerald-800">{status}</p><button disabled={busy || !printer} onClick={print} className="mt-2 w-full rounded bg-emerald-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"><PrinterCheck className="mr-1 inline" size={16}/>{busy ? 'Đang gửi in…' : 'In thẳng Citizen CL-E720'}</button></div>
}
