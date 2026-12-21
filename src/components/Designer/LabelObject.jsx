import { useEffect, useRef, useState } from 'react'
import { Group, Image as KonvaImage, Rect, Text } from 'react-konva'
import { createBarcodeSvg } from '../../utils/barcode'
import { mmToPx } from '../../utils/units'

function BarcodeImage({ object, dpi, selected, onSelect, onChange, onError }) {
  const [image, setImage] = useState(null); const [error, setLocalError] = useState('')
  useEffect(() => { try { const svg = createBarcodeSvg(object); const next = new Image(); next.onload = () => { setImage(next); setLocalError(''); onError('') }; next.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` } catch (e) { setImage(null); setLocalError(e.message); onError(e.message) } }, [object.symbology, object.value, object.showText, object.barWidth])
  const x = mmToPx(object.x, dpi), y = mmToPx(object.y, dpi), width = mmToPx(object.width, dpi), height = mmToPx(object.height, dpi)
  return <Group x={x} y={y} width={width} height={height} rotation={object.rotation} draggable onClick={onSelect} onTap={onSelect} onDragEnd={(e) => onChange({ x: e.target.x() / dpi * 25.4, y: e.target.y() / dpi * 25.4 })}>
    {image ? <KonvaImage image={image} width={width} height={height}/> : <><Rect width={width} height={height} fill="#fef2f2" stroke="#ef4444"/><Text text={error || 'Đang tạo barcode…'} width={width} height={height} align="center" verticalAlign="middle" fontSize={11} fill="#b91c1c"/></>}
    {selected && <Rect width={width} height={height} stroke="#2563eb" dash={[4, 3]} listening={false}/>}</Group>
}
export default function LabelObject({ object, dpi, selected, onSelect, onChange, onError }) {
  if (object.type === 'barcode') return <BarcodeImage {...{ object, dpi, selected, onSelect, onChange, onError }}/>
  const x = mmToPx(object.x, dpi), y = mmToPx(object.y, dpi), width = mmToPx(object.width, dpi), height = mmToPx(object.height, dpi)
  const [image, setImage] = useState(null)
  useEffect(() => { if (object.type !== 'image') return; const asset = new Image(); asset.onload = () => setImage(asset); asset.src = object.src }, [object.type, object.src])
  return <Group x={x} y={y} width={width} height={height} rotation={object.rotation} draggable onClick={onSelect} onTap={onSelect} onDragEnd={(e) => onChange({ x: e.target.x() / dpi * 25.4, y: e.target.y() / dpi * 25.4 })}>
    {object.type === 'image' ? <KonvaImage image={image} width={width} height={height}/> : <Text text={object.text} width={width} height={height} fontFamily={object.fontFamily} fontSize={mmToPx(object.fontSize * .3528, dpi)} fontStyle={object.fontStyle} align={object.align} fill={object.fill} verticalAlign="middle"/>}
    {selected && <Rect width={width} height={height} stroke="#2563eb" dash={[4, 3]} listening={false}/>}</Group>
}
