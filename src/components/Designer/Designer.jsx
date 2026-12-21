import { useEffect, useRef } from 'react'
import { Layer, Line, Stage } from 'react-konva'
import { useLabelStore } from '../../store/useLabelStore'
import LabelObject from './LabelObject'
import { mmToPx } from '../../utils/units'

export default function Designer() {
  const wrapper = useRef(); const { template, selectedId, select, updateObject, zoom, showGrid, snapToGrid, setError, removeSelected } = useLabelStore(); const width = mmToPx(template.widthMm, template.dpi), height = mmToPx(template.heightMm, template.dpi)
  useEffect(() => { const handler = (e) => { if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) || !selectedId) return; const step = e.shiftKey ? 1 : .2; const map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }; if (map[e.key]) { e.preventDefault(); const obj = template.objects.find(o => o.id === selectedId); updateObject(selectedId, { x: Math.max(0, obj.x + map[e.key][0]), y: Math.max(0, obj.y + map[e.key][1]) }) } if (e.key === 'Delete') removeSelected() }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [selectedId, template.objects, updateObject, removeSelected])
  const grid = []; if (showGrid) for (let mm = 0; mm <= Math.max(template.widthMm, template.heightMm); mm += 1) { const pos = mmToPx(mm, template.dpi); if (pos <= width) grid.push(<Line key={'v'+mm} points={[pos,0,pos,height]} stroke="#e2e8f0" strokeWidth={.5}/>); if (pos <= height) grid.push(<Line key={'h'+mm} points={[0,pos,width,pos]} stroke="#e2e8f0" strokeWidth={.5}/>) }
  const change = (object, patch) => { let next = patch; if (snapToGrid) next = { ...patch, ...(patch.x !== undefined ? { x: Math.round(patch.x) } : {}), ...(patch.y !== undefined ? { y: Math.round(patch.y) } : {}) }; updateObject(object.id, next) }
  return <main ref={wrapper} className="flex flex-1 items-center justify-center overflow-auto bg-slate-200 p-8" onMouseDown={(e) => { if (e.target === wrapper.current) select(null) }}><div className="origin-center bg-white shadow-xl" style={{ width: width * zoom, height: height * zoom }}><Stage width={width * zoom} height={height * zoom} scaleX={zoom} scaleY={zoom} onMouseDown={(e) => { if (e.target === e.target.getStage()) select(null) }}><Layer>{grid}{template.objects.map(o => <LabelObject key={o.id} object={o} dpi={template.dpi} selected={o.id === selectedId} onSelect={() => select(o.id)} onChange={(patch) => change(o, patch)} onError={(message) => message && setError(message)}/>)}</Layer></Stage></div></main>
}
