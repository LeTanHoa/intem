import { useEffect } from 'react'
import Toolbar from './components/Toolbar/Toolbar'
import Designer from './components/Designer/Designer'
import PropertiesPanel from './components/PropertiesPanel/PropertiesPanel'
import { useLabelStore } from './store/useLabelStore'
import DataPanel from './components/DataPanel/DataPanel'
import LabelPreset from './components/LabelPreset'

export default function App() { const { error, setError, restoreDraft, saveDraft, template } = useLabelStore(); useEffect(() => restoreDraft(), [restoreDraft]); useEffect(() => { const timer = setTimeout(saveDraft, 350); return () => clearTimeout(timer) }, [template, saveDraft]); return <div className="flex h-screen flex-col"><Toolbar/>{error && <div className="flex items-center justify-between bg-amber-50 px-4 py-2 text-sm text-amber-800"><span>{error}</span><button className="font-medium hover:underline" onClick={() => setError('')}>Đóng</button></div>}<LabelPreset/><DataPanel/><div className="flex min-h-0 flex-1"><Designer/><PropertiesPanel/></div><footer className="shrink-0 border-t border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500">Nhập Excel · Dùng biến {'{MaHang}'} · Kéo thả để di chuyển · Delete để xóa</footer></div> }
