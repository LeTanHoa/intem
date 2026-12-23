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

const loadImage = source => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = source })
const zplOrientation = rotation => ({ 0: 'N', 90: 'R', 180: 'I', 270: 'B' })[(((Number(rotation) % 360) + 360) % 360)] || null
// ^FH keeps control characters in Code 128 data from being interpreted as ZPL.
const zplValue = value => String(value ?? '').replace(/\\/g, '\\5C').replace(/\^/g, '\\5E').replace(/~/g, '\\7E')
const linearModules = (symbology, value) => symbology === 'code39' ? 16 * String(value).length + 35 : (symbology === 'ean13' || symbology === 'upca' ? 95 : symbology === 'ean8' ? 67 : 11 * String(value).length + 35)
function nativeZplBarcode(object, value, x, y, width, height) {
  const orientation = zplOrientation(object.rotation), text = zplValue(value), symbology = object.symbology || 'code128'
  if (!orientation || !text) return ''
  if (symbology === 'qrcode') { const modules = Math.max(21, 17 + 4 * Math.ceil(Math.sqrt(text.length / 2))), magnification = Math.max(1, Math.min(10, Math.floor(Math.min(width, height) / modules))); return `^FO${x},${y}^BQN,2,${magnification}^FH\\^FDQA,${text}^FS` }
  if (!['code128', 'code39', 'ean13', 'ean8', 'upca'].includes(symbology)) return ''
  const readable = object.showText ? 'Y' : 'N', barHeight = Math.max(1, height - (object.showText ? 16 : 0)), prefix = `^FO${x},${y}^BY${Math.max(1, Math.min(10, Math.floor(width / linearModules(symbology, text))))},2,${barHeight}`
  if (symbology === 'code39') return `${prefix}^B3${orientation},${barHeight},${readable},N^FH\\^FD${text}^FS`
  if (symbology === 'ean13') return `${prefix}^BE${orientation},${barHeight},${readable}^FH\\^FD${text}^FS`
  if (symbology === 'ean8') return `${prefix}^B8${orientation},${barHeight},${readable}^FH\\^FD${text}^FS`
  if (symbology === 'upca') return `${prefix}^BU${orientation},${barHeight},${readable}^FH\\^FD${text}^FS`
  return `${prefix}^BC${orientation},${barHeight},${readable},N,N,A^FH\\^FD${text}^FS`
}
async function zplBitmap(template, rows, columns, gap, marginX, marginY) {
  const cells = rows.flatMap(row => [...row, ...Array(columns - row.length).fill(null)])
  const dpi = Number(template.dpi) || 203, dotsPerMm = dpi / 25.4
  const widthMm = template.widthMm * columns + gap * (columns - 1) + marginX * 2
  const heightMm = Math.max(template.heightMm + marginY * 2, rows.length * template.heightMm + Math.max(0, rows.length - 1) * gap + marginY * 2)
  const width = Math.ceil(widthMm * dotsPerMm), height = Math.ceil(heightMm * dotsPerMm)
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height)
  let nativeBarcodes = ''
  for (let i = 0; i < cells.length; i++) { const row = cells[i]; if (!row) continue; const cellX = marginX + (i % columns) * (template.widthMm + gap); const cellY = marginY + Math.floor(i / columns) * (template.heightMm + gap)
    for (const object of template.objects) { const x = (cellX + object.x) * dotsPerMm, y = (cellY + object.y) * dotsPerMm, w = object.width * dotsPerMm, h = object.height * dotsPerMm; ctx.save(); ctx.translate(x, y); ctx.rotate(object.rotation * Math.PI / 180)
      if (object.type === 'text') { ctx.fillStyle = object.fill || '#000'; ctx.font = `${object.fontStyle || 'normal'} ${object.fontSize}pt ${object.fontFamily || 'Arial'}`; ctx.textAlign = object.align === 'center' ? 'center' : object.align === 'right' ? 'right' : 'left'; ctx.textBaseline = 'top'; const tx = object.align === 'center' ? w / 2 : object.align === 'right' ? w : 0; ctx.fillText(resolveTextValue(object, row), tx, 0, w) }
      else if (object.type === 'barcode') { const command = nativeZplBarcode(object, resolveBarcodeValue(object, row), Math.round(x), Math.round(y), Math.round(w), Math.round(h)); if (command) nativeBarcodes += command; else { try { const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(createBarcodeSvg({ ...object, value: resolveBarcodeValue(object, row) }))}`); ctx.drawImage(image, 0, 0, w, h) } catch {} } }
      else { try { const image = await loadImage(object.src); ctx.drawImage(image, 0, 0, w, h) } catch {} }
      ctx.restore()
    }
  }
  const pixels = ctx.getImageData(0, 0, width, height).data, bytesPerRow = Math.ceil(width / 8); let hex = ''
  for (let y = 0; y < height; y++) for (let byte = 0; byte < bytesPerRow; byte++) { let value = 0; for (let bit = 0; bit < 8; bit++) { const x = byte * 8 + bit; if (x < width) { const offset = (y * width + x) * 4, luminance = pixels[offset] * .299 + pixels[offset + 1] * .587 + pixels[offset + 2] * .114; if (pixels[offset + 3] > 20 && luminance < 160) value |= 128 >> bit } } hex += value.toString(16).padStart(2, '0').toUpperCase() }
  const total = bytesPerRow * height
  return `^XA^CI28^PW${width}^LL${height}^FO0,0^GFA,${total},${total},${bytesPerRow},${hex}^FS${nativeBarcodes}^XZ`
}

export default function QzDirectPrint() {
  const store = useLabelStore(); const [printers, setPrinters] = useState([]); const [printer, setPrinter] = useState(() => localStorage.getItem('qz-citizen-printer') || ''); const [status, setStatus] = useState('Chưa kết nối QZ Tray'); const [busy, setBusy] = useState(false)
  const connect = async () => { setBusy(true); try { if (!qz.websocket.isActive()) await qz.websocket.connect({ retries: 2, delay: 1 }); const list = await qz.printers.find(); setPrinters(Array.isArray(list) ? list : [list]); const citizen = (Array.isArray(list) ? list : [list]).find(name => /citizen|cl-e720/i.test(name)); if (!printer && citizen) { setPrinter(citizen); localStorage.setItem('qz-citizen-printer', citizen) } setStatus('Đã kết nối QZ Tray') } catch (error) { setStatus(`Không kết nối được QZ Tray: ${error.message || error}`) } finally { setBusy(false) } }
  const selectPrinter = value => { setPrinter(value); localStorage.setItem('qz-citizen-printer', value) }
  const [rawZpl, setRawZpl] = useState(true)
  const print = async () => { if (!printer) return setStatus('Hãy kết nối QZ Tray và chọn máy in Citizen.'); setBusy(true); try { if (!qz.websocket.isActive()) await qz.websocket.connect({ retries: 2, delay: 1 }); const p = store.printSettings, count = Math.max(1, Math.floor(p.columns) || 1), mx = p.marginXmm ?? p.marginMm ?? 0, my = p.marginYmm ?? p.marginMm ?? 0; const rows = rowsOf(store.selectedRows.map(index => store.rows[index]), count); if (!rows.length) throw new Error('Chưa có dòng dữ liệu được chọn để in.'); if (rawZpl) { const zpl = await zplBitmap(store.template, rows, count, p.gapMm, mx, my); const config = qz.configs.create(printer, { forceRaw: true, encoding: 'UTF-8', jobName: 'Citizen CL-E720 ZPL 203dpi' }); await qz.print(config, [{ type: 'raw', format: 'command', flavor: 'plain', data: zpl, options: { language: 'ZPL' } }]); setStatus(`Đã gửi ZPL bitmap 1-bit / 203 DPI (${rows.length} hàng).`) } else { const job = directHtml(store.template, rows, count, p.gapMm, mx, my); const config = qz.configs.create(printer, { units: 'in', size: { width: job.width / 25.4, height: job.height / 25.4 }, density: 203, colorType: 'blackwhite', interpolation: 'nearest-neighbor', scaleContent: false, rasterize: true, margins: 0, jobName: 'Tem Citizen CL-E720 203dpi' }); await qz.print(config, [{ type: 'pixel', format: 'html', flavor: 'plain', data: job.html }]); setStatus(`Đã gửi ${rows.length} hàng tem 1-bit / 203 DPI tới ${printer}.`) } } catch (error) { setStatus(`In thất bại: ${error.message || error}`) } finally { setBusy(false) } }
  useEffect(() => () => { if (qz.websocket.isActive()) qz.websocket.disconnect().catch(() => {}) }, [])
  return <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 p-3"><div className="flex items-center justify-between"><b className="text-sm text-emerald-900">In thẳng Citizen qua QZ Tray</b><button disabled={busy} onClick={connect} className="rounded border border-emerald-600 bg-white p-1 text-emerald-700 disabled:opacity-50" title="Kết nối / làm mới máy in"><RefreshCw size={15}/></button></div><select className="property-input mt-2" value={printer} onChange={e => selectPrinter(e.target.value)}><option value="">-- Chọn máy in Windows --</option>{printers.map(name => <option key={name} value={name}>{name}</option>)}</select><label className="mt-2 flex items-center gap-2 text-xs text-emerald-900"><input type="checkbox" checked={rawZpl} onChange={e => setRawZpl(e.target.checked)}/> ZPL bitmap 1-bit (nét/đậm nhất)</label><p className="mt-2 text-xs text-emerald-800">{status}</p><button disabled={busy || !printer} onClick={print} className="mt-2 w-full rounded bg-emerald-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"><PrinterCheck className="mr-1 inline" size={16}/>{busy ? 'Đang gửi in…' : 'In thẳng Citizen CL-E720'}</button></div>
}
