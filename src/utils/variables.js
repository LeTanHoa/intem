export function resolveVariables(value, row = {}) {
  const raw = String(value ?? '')
  if (/^\.[\wÀ-ỹ]+$/u.test(raw)) return String(row[raw.slice(1)] ?? '')
  return raw.replace(/\{([^{}]+)\}/g, (_, key) => key in row ? String(row[key] ?? '') : `{${key}}`)
}
export const resolveBarcodeValue = (object, row) => object.valueMode === 'field' ? String(row[object.valueField] ?? '') : resolveVariables(object.value, row)
export const resolveTextValue = (object, row) => object.textMode === 'field' ? String(row[object.textField] ?? '') : resolveVariables(object.text, row)
