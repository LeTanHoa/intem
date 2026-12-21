import { useLabelStore } from '../store/useLabelStore'

export default function LabelPreset() {
  const { labelPreset, setLabelPreset, template, patchTemplate, patchPrintSettings } = useLabelStore()
  const enabled = labelPreset === 'decal-35x22x3'
  const toggle = (checked) => {
    if (checked) {
      // Co cùng tỉ lệ để toàn bộ thiết kế hiện có nằm gọn trong tem 35 x 22 mm.
      const objects = template.objects
      const minX = Math.min(...objects.map(o => o.x), 0)
      const minY = Math.min(...objects.map(o => o.y), 0)
      const maxX = Math.max(...objects.map(o => o.x + o.width), 1)
      const maxY = Math.max(...objects.map(o => o.y + o.height), 1)
      const scale = Math.min(1, 34 / (maxX - minX), 21 / (maxY - minY))
      const fitted = objects.map(o => ({
        ...o,
        x: 0.5 + (o.x - minX) * scale,
        y: 0.5 + (o.y - minY) * scale,
        width: o.width * scale,
        height: o.height * scale,
        ...(o.type === 'text' ? { fontSize: Math.max(4, o.fontSize * scale) } : {})
      }))
      patchTemplate({ widthMm: 35, heightMm: 22, objects: fitted })
      // LABEL MATRIX: Across 3, Down 1, Left/Right 0.098 in ≈ 2.5 mm.
      patchPrintSettings({ columns: 3, gapMm: 0, marginXmm: 2.5, marginYmm: 0, orientation: 'landscape' })
      setLabelPreset('decal-35x22x3')
    } else setLabelPreset(null)
  }
  return <div className="border-b border-sky-200 bg-sky-50 px-4 py-2"><label className="flex cursor-pointer items-center gap-2 text-sm text-sky-950"><input type="checkbox" checked={enabled} onChange={e => toggle(e.target.checked)}/><span><b>Decal mã vạch 35 × 22 mm × 3 tem ngang</b><span className="ml-2 text-xs text-sky-700">LABEL MATRIX: Across 3, Down 1, trang 110 × 22 mm, lề trái/phải 2.5 mm.</span></span></label></div>
}
