import bwipjs from 'bwip-js'

const bcidMap = { code128: 'code128', code39: 'code39', ean13: 'ean13', ean8: 'ean8', upca: 'upca', itf: 'interleaved2of5', qrcode: 'qrcode', datamatrix: 'datamatrix', pdf417: 'pdf417' }

export function createBarcodeSvg({ symbology, value, showText = true, barWidth = 2 }) {
  if (!value) throw new Error('Nội dung barcode không được để trống.')
  try {
    const svg = bwipjs.toSVG({ bcid: bcidMap[symbology] || 'code128', text: String(value), scale: Math.max(1, Number(barWidth) || 2), includetext: showText, textxalign: 'center', paddingwidth: 0, paddingheight: 0, barcolor: '000000', textcolor: '000000', backgroundcolor: 'FFFFFF' })
    return svg.replace('<svg ', '<svg shape-rendering="crispEdges" ')
  } catch (error) {
    throw new Error(error?.message?.replace(/^Error: /, '') || 'Không thể tạo barcode với dữ liệu này.')
  }
}
