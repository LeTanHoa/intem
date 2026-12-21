import { create } from 'zustand'

const draftKey = 'barcode-label-studio-draft-v1'
const id = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`
export const makeText = () => ({ id: id(), type: 'text', x: 4, y: 4, width: 35, height: 7, rotation: 0, text: 'Văn bản mới', textMode: 'literal', textField: '', fontFamily: 'Arial', fontSize: 12, fontStyle: 'normal', align: 'left', fill: '#111827' })
export const makeBarcode = () => ({ id: id(), type: 'barcode', x: 4, y: 14, width: 42, height: 12, rotation: 0, symbology: 'code128', value: '1234567890', valueMode: 'literal', valueField: '', showText: true, barWidth: 2 })
export const makeImage = (src) => ({ id: id(), type: 'image', x: 4, y: 4, width: 15, height: 10, rotation: 0, src })
// Mặc định theo cuộn decal 35 x 22 mm, 3 tem ngang (LABEL MATRIX: Across 3).
const initialTemplate = { widthMm: 35, heightMm: 22, dpi: 203, objects: [] }

export const useLabelStore = create((set, get) => ({
  template: initialTemplate, selectedId: null, zoom: 2, showGrid: true, snapToGrid: true, error: '',
  columns: [], rows: [], selectedRows: [], previewIndex: 0,
  printSettings: { columns: 3, gapMm: 0, marginXmm: 2.5, marginYmm: 0, orientation: 'landscape' },
  labelPreset: 'decal-35x22x3',
  setTemplate: (template) => set({ template, selectedId: null }),
  patchTemplate: (patch) => set((s) => ({ template: { ...s.template, ...patch } })),
  addObject: (object) => set((s) => ({ template: { ...s.template, objects: [...s.template.objects, object] }, selectedId: object.id })),
  updateObject: (objectId, patch) => set((s) => ({ template: { ...s.template, objects: s.template.objects.map((o) => o.id === objectId ? { ...o, ...patch } : o) } })),
  select: (selectedId) => set({ selectedId }),
  removeSelected: () => set((s) => ({ template: { ...s.template, objects: s.template.objects.filter((o) => o.id !== s.selectedId) }, selectedId: null })),
  duplicateSelected: () => set((s) => { const item = s.template.objects.find((o) => o.id === s.selectedId); if (!item) return {}; const copy = { ...item, id: id(), x: item.x + 2, y: item.y + 2 }; return { template: { ...s.template, objects: [...s.template.objects, copy] }, selectedId: copy.id } }),
  setZoom: (zoom) => set({ zoom: Math.max(.5, Math.min(5, zoom)) }), setShowGrid: (showGrid) => set({ showGrid }), setSnapToGrid: (snapToGrid) => set({ snapToGrid }), setError: (error) => set({ error }),
  setData: (columns, rows) => set({ columns, rows, selectedRows: rows.map((_, index) => index), previewIndex: 0 }),
  toggleRow: (index) => set((s) => ({ selectedRows: s.selectedRows.includes(index) ? s.selectedRows.filter(x => x !== index) : [...s.selectedRows, index] })),
  toggleAllRows: () => set((s) => ({ selectedRows: s.selectedRows.length === s.rows.length ? [] : s.rows.map((_, index) => index) })),
  setPreviewIndex: (previewIndex) => set({ previewIndex }),
  patchPrintSettings: (patch) => set(s => ({ printSettings: { ...s.printSettings, ...patch } })),
  setLabelPreset: (labelPreset) => set({ labelPreset }),
  saveDraft: () => { try { localStorage.setItem(draftKey, JSON.stringify(get().template)); set({ error: '' }) } catch { set({ error: 'Không thể lưu bản nháp trên trình duyệt này.' }) } },
  restoreDraft: () => { try { const raw = localStorage.getItem(draftKey); if (raw) set({ template: { ...initialTemplate, ...JSON.parse(raw) } }) } catch { set({ error: 'Bản nháp đã lưu không hợp lệ.' }) } }
}))
