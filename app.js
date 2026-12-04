'use strict';
const APP_VERSION = '1.1.3';
/* Música y Patrimonio · Gestión — aplicación autocontenida (sin servidor).
   Los datos se guardan en localStorage del dispositivo. */

/* ============ Utilidades ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hoy = () => ymd(new Date());
const fmtFecha = s => { if (!s) return ''; const [y, m, d] = String(s).split('-'); return d ? `${d}/${m}/${y}` : s; };
const eurFmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const eur = n => eurFmt.format(Math.round((+n || 0) * 100) / 100);
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : 0; const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const r2 = n => Math.round(n * 100) / 100;
const anioDe = s => (s && /^\d{4}/.test(s)) ? +s.slice(0, 4) : null;
const diasHasta = s => Math.round((new Date(s + 'T00:00:00') - new Date(hoy() + 'T00:00:00')) / 864e5);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const safeUrl = u => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const cmp = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'es', { sensitivity: 'base' });
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

const ICONS = {
  panel: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  socios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 3-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.8 0 4.5 1.8 4.5 4.5"/>',
  cuotas: '<circle cx="12" cy="12" r="9"/><path d="M15.2 9.2c-.8-1-1.9-1.4-3.1-1.4-1.9 0-3.1 1.5-3.1 4.2s1.2 4.2 3.1 4.2c1.2 0 2.3-.5 3.1-1.4M7.5 11h6M7.5 13.2h6"/>',
  actividades: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  contabilidad: '<path d="M5 3h14v18H5z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  subvenciones: '<path d="M3 10l9-6 9 6z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  junta: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  mas: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'
};
const ico = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

/* ============ Datos ============ */
const KEY = 'mp.v1';
const TIPOS_DEF = [
  { nombre: 'Numerario', cuota: '', exento: false },
  { nombre: 'Colaborador', cuota: '', exento: false },
  { nombre: 'Protector', cuota: '', exento: false },
  { nombre: 'Estudiante / joven', cuota: '', exento: false },
  { nombre: 'Honorario', cuota: '', exento: true }
];
const COL = ['socios', 'cuotas', 'actividades', 'movimientos', 'subvenciones', 'cargos', 'actas', 'documentos', 'plantillas', 'comunicaciones'];
const defaults = () => ({
  app: 'musica-patrimonio', version: 1,
  settings: {
    nombre: 'Música y Patrimonio', cif: '', direccion: '', email: '', telefono: '', web: '', pago: '',
    remitente: 'Música y Patrimonio', proveedor: 'gmail', firma: '',
    cuota: 0, anio: new Date().getFullYear(), logo: '', tipos: JSON.parse(JSON.stringify(TIPOS_DEF)), cuotaAuto: true
  },
  meta: { creado: new Date().toISOString(), ultimaCopia: '' },
  socios: [], cuotas: [], actividades: [], movimientos: [], subvenciones: [], cargos: [], actas: [], documentos: [], plantillas: [], comunicaciones: []
});
function migrate(o) {
  const d = defaults();
  const out = { ...d, ...o, settings: { ...d.settings, ...(o.settings || {}) }, meta: { ...d.meta, ...(o.meta || {}) } };
  COL.forEach(c => { out[c] = Array.isArray(o[c]) ? o[c] : []; });
  if (!Array.isArray(out.settings.tipos) || !out.settings.tipos.length) out.settings.tipos = d.settings.tipos;
  out.settings.anio = parseInt(out.settings.anio) || d.settings.anio;
  return out;
}
let db;
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) { db = defaults(); return; }
  try { db = migrate(JSON.parse(raw)); }
  catch (e) {
    try { localStorage.setItem(KEY + '.corrupto-' + Date.now(), raw); } catch {}
    db = defaults();
    setTimeout(() => toast('Los datos guardados estaban dañados; se conservó una copia aparte.', 'err'), 300);
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch (e) { toast('No se pudo guardar en este dispositivo (almacenamiento lleno o bloqueado). Exporta una copia.', 'err'); return false; }
}
const hasData = () => COL.some(c => db[c].length);
const byId = (col, id) => db[col].find(r => r.id === id);

function addRec(col, rec) { rec.id = rec.id || uid(); rec.creado = new Date().toISOString(); db[col].push(rec); save(); return rec; }
function updRec(col, id, patch) { const r = byId(col, id); if (r) { Object.assign(r, patch); r.modificado = new Date().toISOString(); save(); } return r; }
function delRec(col, id) {
  if (col === 'socios') db.cuotas.filter(c => c.socioId === id).forEach(c => db.movimientos.forEach(m => { if (m.cuotaId === c.id) m.cuotaId = ''; }));
  if (col === 'socios') db.cuotas = db.cuotas.filter(c => c.socioId !== id);
  if (col === 'actividades') { db.movimientos.forEach(m => { if (m.actividadId === id) m.actividadId = ''; }); db.subvenciones.forEach(s => { if (s.actividadId === id) s.actividadId = ''; }); }
  if (col === 'subvenciones') db.movimientos.forEach(m => { if (m.subvencionId === id) m.subvencionId = ''; });
  if (col === 'movimientos') db.cuotas.forEach(c => { if (c.movId === id) c.movId = ''; });
  db[col] = db[col].filter(r => r.id !== id);
  save();
}

/* ============ Toast / modales ============ */
function toast(msg, kind) {
  const d = document.createElement('div'); if (kind) d.className = kind; d.textContent = msg;
  $('#toast').appendChild(d); setTimeout(() => d.remove(), kind === 'err' ? 6000 : 2800);
}
let modalOnClose = null;
function openModal(html, opts = {}) {
  closeModal();
  const m = $('#modal');
  m.innerHTML = `<div class="overlay" data-ov><div class="modal ${opts.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(opts.label || 'Ventana')}">${html}</div></div>`;
  document.body.style.overflow = 'hidden';
  const first = $('input:not([type=hidden]):not([type=checkbox]),select,textarea', m);
  if (opts.focus !== false && first && !matchMedia('(pointer:coarse)').matches) first.focus();
  return $('.modal', m);
}
function closeModal() { $('#modal').innerHTML = ''; document.body.style.overflow = ''; modalOnClose = null; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').firstChild) closeModal(); });
function confirmar(msg, ok = 'Eliminar', danger = true) {
  return new Promise(res => {
    const m = openModal(`<h2>¿Seguro?</h2><p>${esc(msg)}</p><div class="actions"><button class="btn sec" id="c-no" type="button">Cancelar</button><button class="btn ${danger ? 'danger' : ''}" id="c-ok" type="button">${esc(ok)}</button></div>`, { cls: 'narrow', label: 'Confirmación', focus: false });
    $('#c-ok', m).onclick = () => { closeModal(); res(true); };
    $('#c-no', m).onclick = () => { closeModal(); res(false); };
    $('#c-no', m).focus();
  });
}

/* ============ Configuración de campos y módulos ============ */
const ESTADOS_SOCIO = ['Activo', 'Baja'];
const ESTADOS_ACT = ['Idea', 'Planificada', 'Confirmada', 'Realizada', 'Cancelada'];
const ESTADOS_SUB = ['Por solicitar', 'Solicitada', 'Concedida', 'Cobrada', 'Justificada', 'Denegada', 'Desistida'];
const CARGOS = ['Presidencia', 'Vicepresidencia', 'Secretaría', 'Tesorería', 'Vocal'];
const TIPOS_ACTA = ['Junta directiva', 'Asamblea general ordinaria', 'Asamblea general extraordinaria', 'Otra reunión'];
const TIPOS_DOC = ['Estatutos', 'Acta fundacional', 'Reglamento', 'Registro / inscripción', 'Seguro', 'Certificado', 'Contrato / convenio', 'Otro'];
const CAT_ING = ['Cuotas de socios', 'Subvenciones y ayudas', 'Entradas y taquilla', 'Donaciones y patrocinio', 'Otros ingresos'];
const CAT_GAS = ['Honorarios de intérpretes', 'Alquiler de espacios', 'Desplazamientos y alojamiento', 'Material y partituras', 'Comunicación y difusión', 'Seguros', 'Gestoría y administración', 'Otros gastos'];
const tiposNombres = () => db.settings.tipos.map(t => t.nombre);
const optsAct = () => db.actividades.slice().sort((a, b) => cmp(b.fecha, a.fecha)).map(a => ({ v: a.id, l: `${a.titulo}${a.fecha ? ' · ' + fmtFecha(a.fecha) : ''}` }));
const optsSub = () => db.subvenciones.map(s => ({ v: s.id, l: `${s.organismo} — ${s.convocatoria}` }));
const catsUsadas = tipo => [...new Set([...(tipo === 'Gasto' ? CAT_GAS : CAT_ING), ...db.movimientos.filter(m => m.tipo === tipo).map(m => m.categoria)])].filter(Boolean).sort(cmp);

const MOD = {
  socios: {
    singular: 'socio', nuevo: 'Nuevo socio', editar: 'Editar socio',
    fields: [
      { k: 'nombre', l: 'Nombre', t: 'text', req: true },
      { k: 'apellidos', l: 'Apellidos', t: 'text', req: true },
      { k: 'tipo', l: 'Tipo de socio', t: 'select', opts: tiposNombres, req: true },
      { k: 'estado', l: 'Estado', t: 'select', opts: ESTADOS_SOCIO, def: 'Activo' },
      { k: 'fechaAlta', l: 'Fecha de alta', t: 'date', def: hoy },
      { k: 'fechaBaja', l: 'Fecha de baja', t: 'date' },
      { k: 'email', l: 'Correo electrónico', t: 'email' },
      { k: 'telefono', l: 'Teléfono', t: 'tel' },
      { k: 'dni', l: 'DNI / NIF', t: 'text' },
      { k: 'municipio', l: 'Municipio', t: 'text' },
      { k: 'direccion', l: 'Dirección', t: 'text', full: true },
      { k: 'cp', l: 'Código postal', t: 'text' },
      { k: 'notas', l: 'Notas', t: 'textarea', full: true }
    ],
    validate: d => { if (d.estado === 'Baja' && !d.fechaBaja) d.fechaBaja = hoy(); if (d.estado === 'Activo') d.fechaBaja = ''; },
    label: r => `${r.apellidos}, ${r.nombre}`
  },
  actividades: {
    singular: 'actividad', nuevo: 'Nueva actividad', editar: 'Editar actividad',
    fields: [
      { k: 'titulo', l: 'Título', t: 'text', req: true, full: true },
      { k: 'fecha', l: 'Fecha', t: 'date', req: true },
      { k: 'hora', l: 'Hora', t: 'time' },
      { k: 'municipio', l: 'Municipio', t: 'text' },
      { k: 'lugar', l: 'Lugar (iglesia, sala…)', t: 'text' },
      { k: 'estado', l: 'Estado', t: 'select', opts: ESTADOS_ACT, def: 'Planificada' },
      { k: 'presupuesto', l: 'Presupuesto (€)', t: 'money' },
      { k: 'programa', l: 'Programa', t: 'textarea', full: true, rows: 4 },
      { k: 'interpretes', l: 'Intérpretes', t: 'textarea', full: true },
      { k: 'enlace', l: 'Enlace (cartel, web…)', t: 'url', full: true },
      { k: 'notas', l: 'Notas', t: 'textarea', full: true }
    ],
    label: r => r.titulo
  },
  movimientos: {
    singular: 'movimiento', nuevo: 'Nuevo movimiento', editar: 'Editar movimiento',
    fields: [
      { k: 'tipo', l: 'Tipo', t: 'select', opts: ['Ingreso', 'Gasto'], req: true, def: 'Gasto' },
      { k: 'fecha', l: 'Fecha', t: 'date', req: true, def: hoy },
      { k: 'concepto', l: 'Concepto', t: 'text', req: true, full: true },
      { k: 'categoria', l: 'Categoría', t: 'combo', req: true, list: d => catsUsadas(d.tipo) },
      { k: 'importe', l: 'Importe (€)', t: 'money', req: true, min: 0.01 },
      { k: 'actividadId', l: 'Actividad vinculada', t: 'select', opts: optsAct, blank: '— ninguna —' },
      { k: 'subvencionId', l: 'Subvención vinculada', t: 'select', opts: optsSub, blank: '— ninguna —' },
      { k: 'notas', l: 'Notas / nº de factura', t: 'textarea', full: true }
    ],
    label: r => r.concepto
  },
  subvenciones: {
    singular: 'subvención', nuevo: 'Nueva subvención', editar: 'Editar subvención',
    fields: [
      { k: 'organismo', l: 'Organismo', t: 'text', req: true },
      { k: 'convocatoria', l: 'Convocatoria / línea', t: 'text', req: true },
      { k: 'estado', l: 'Estado', t: 'select', opts: ESTADOS_SUB, def: 'Por solicitar' },
      { k: 'actividadId', l: 'Actividad asociada', t: 'select', opts: optsAct, blank: '— ninguna —' },
      { k: 'importeSolicitado', l: 'Importe solicitado (€)', t: 'money' },
      { k: 'importeConcedido', l: 'Importe concedido (€)', t: 'money' },
      { k: 'plazoSolicitud', l: 'Plazo de solicitud', t: 'date' },
      { k: 'plazoJustificacion', l: 'Plazo de justificación', t: 'date' },
      { k: 'enlace', l: 'Enlace a bases / expediente', t: 'url', full: true },
      { k: 'notas', l: 'Notas', t: 'textarea', full: true }
    ],
    label: r => `${r.organismo} — ${r.convocatoria}`
  },
  cargos: {
    singular: 'cargo', nuevo: 'Nuevo cargo', editar: 'Editar cargo',
    fields: [
      { k: 'cargo', l: 'Cargo', t: 'combo', req: true, list: () => CARGOS },
      { k: 'nombre', l: 'Nombre y apellidos', t: 'text', req: true },
      { k: 'desde', l: 'Desde', t: 'date' },
      { k: 'hasta', l: 'Hasta', t: 'date' },
      { k: 'email', l: 'Correo electrónico', t: 'email' },
      { k: 'telefono', l: 'Teléfono', t: 'tel' },
      { k: 'notas', l: 'Notas', t: 'textarea', full: true }
    ],
    label: r => `${r.cargo}: ${r.nombre}`
  },
  actas: {
    singular: 'acta', nuevo: 'Nueva acta', editar: 'Editar acta',
    fields: [
      { k: 'fecha', l: 'Fecha de la reunión', t: 'date', req: true, def: hoy },
      { k: 'tipo', l: 'Tipo de reunión', t: 'select', opts: TIPOS_ACTA, def: 'Junta directiva' },
      { k: 'lugar', l: 'Lugar', t: 'text', full: true },
      { k: 'asistentes', l: 'Asistentes', t: 'textarea', full: true },
      { k: 'ordenDia', l: 'Orden del día', t: 'textarea', full: true, rows: 3 },
      { k: 'acuerdos', l: 'Acuerdos', t: 'textarea', full: true, rows: 5 },
      { k: 'enlace', l: 'Enlace al acta firmada (opcional)', t: 'url', full: true },
      { k: 'notas', l: 'Notas', t: 'textarea', full: true }
    ],
    label: r => `Acta ${fmtFecha(r.fecha)}`
  },
  comunicaciones: {
    singular: 'comunicación', nuevo: 'Nueva comunicación', editar: 'Editar comunicación',
    fields: [
      { k: 'fecha', l: 'Fecha', t: 'date', req: true, def: hoy },
      { k: 'destinatarios', l: 'Nº de destinatarios', t: 'number' },
      { k: 'asunto', l: 'Asunto', t: 'text', req: true, full: true },
      { k: 'grupo', l: 'Destinatarios (grupo)', t: 'text', full: true },
      { k: 'cuerpo', l: 'Mensaje', t: 'textarea', full: true, rows: 7 }
    ],
    label: r => r.asunto
  },
  plantillas: {
    singular: 'plantilla', nuevo: 'Nueva plantilla', editar: 'Editar plantilla',
    fields: [
      { k: 'nombre', l: 'Nombre de la plantilla', t: 'text', req: true, full: true },
      { k: 'asunto', l: 'Asunto', t: 'text', req: true, full: true },
      { k: 'cuerpo', l: 'Mensaje (puedes usar {{nombre}}, {{asociacion}}, {{anio}}, {{cuota}}, {{actividad}}, {{fecha}}, {{lugar}}, {{firma}})', t: 'textarea', req: true, full: true, rows: 9 }
    ],
    label: r => r.nombre
  },
  documentos: {
    singular: 'documento', nuevo: 'Nuevo documento', editar: 'Editar documento',
    fields: [
      { k: 'nombre', l: 'Nombre del documento', t: 'text', req: true, full: true },
      { k: 'tipo', l: 'Tipo', t: 'select', opts: TIPOS_DOC, def: 'Otro' },
      { k: 'fecha', l: 'Fecha', t: 'date' },
      { k: 'enlace', l: 'Enlace (Drive, web, nube…)', t: 'url', full: true },
      { k: 'notas', l: 'Notas', t: 'textarea', full: true }
    ],
    label: r => r.nombre
  }
};

/* ---- Campos y formularios ---- */
function fieldHTML(f, val, data) {
  const id = 'f_' + f.k, req = f.req ? ' required' : '';
  const v = val ?? '';
  let ctl;
  if (f.t === 'textarea') ctl = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}"${req}>${esc(v)}</textarea>`;
  else if (f.t === 'select') {
    const opts = (typeof f.opts === 'function' ? f.opts() : f.opts).map(o => typeof o === 'string' ? { v: o, l: o } : o);
    ctl = `<select id="${id}" name="${f.k}"${req}>${f.blank ? `<option value="">${esc(f.blank)}</option>` : ''}${opts.map(o => `<option value="${esc(o.v)}"${o.v === v ? ' selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`;
  } else if (f.t === 'money') ctl = `<input id="${id}" name="${f.k}" type="number" step="0.01" min="${f.min ?? 0}" inputmode="decimal" value="${v === null || v === '' ? '' : esc(v)}"${req}>`;
  else if (f.t === 'number') ctl = `<input id="${id}" name="${f.k}" type="number" step="1" inputmode="numeric" value="${esc(v)}"${req}>`;
  else if (f.t === 'combo') ctl = `<input id="${id}" name="${f.k}" type="text" list="dl_${f.k}" autocomplete="off" value="${esc(v)}"${req}><datalist id="dl_${f.k}">${f.list(data || {}).map(o => `<option value="${esc(o)}">`).join('')}</datalist>`;
  else if (f.t === 'checkbox') return `<label class="fld chk${f.full ? ' full' : ''}"><input id="${id}" name="${f.k}" type="checkbox"${v ? ' checked' : ''}><span>${esc(f.l)}</span></label>`;
  else ctl = `<input id="${id}" name="${f.k}" type="${f.t || 'text'}" value="${esc(v)}"${req}${f.t === 'email' ? ' autocapitalize="off"' : ''}>`;
  return `<label class="fld${f.full ? ' full' : ''}"><span>${esc(f.l)}${f.req ? ' *' : ''}</span>${ctl}</label>`;
}
function readFields(form, fields) {
  const d = {};
  fields.forEach(f => {
    const e = form.elements[f.k]; if (!e) return;
    if (f.t === 'checkbox') d[f.k] = e.checked;
    else if (f.t === 'money') d[f.k] = e.value === '' ? null : r2(num(e.value));
    else if (f.t === 'number') d[f.k] = e.value === '' ? null : parseInt(e.value, 10);
    else d[f.k] = e.value.trim();
  });
  return d;
}
function defaultsFor(m) { const d = {}; m.fields.forEach(f => { d[f.k] = typeof f.def === 'function' ? f.def() : (f.def ?? (f.t === 'money' ? null : '')); }); return d; }

function openForm(col, id, preset) {
  const m = MOD[col]; const rec = id ? byId(col, id) : null;
  const data = rec ? { ...rec } : { ...defaultsFor(m), ...(preset || {}) };
  const html = `<h2>${esc(rec ? m.editar : m.nuevo)}${rec && rec.demo ? ' <span class="pill demo">DEMO</span>' : ''}</h2>
    <form class="form" id="form" autocomplete="off">
      ${m.fields.map(f => fieldHTML(f, data[f.k], data)).join('')}
      <div class="err" id="f-err" hidden></div>
      <div class="actions">
        ${rec ? '<button type="button" class="btn danger sec" id="f-del">Eliminar</button><span class="sp"></span>' : ''}
        <button type="button" class="btn sec" id="f-cancel">Cancelar</button>
        <button type="submit" class="btn" id="f-save">Guardar</button>
      </div>
    </form>`;
  const modal = openModal(html, { label: rec ? m.editar : m.nuevo });
  const form = $('#form', modal);
  if (col === 'movimientos') {
    form.elements.tipo.addEventListener('change', () => {
      const tipo = form.elements.tipo.value;
      $('#dl_categoria').innerHTML = catsUsadas(tipo).map(o => `<option value="${esc(o)}">`).join('');
    });
  }
  if (col === 'socios') {
    form.elements.estado.addEventListener('change', () => { if (form.elements.estado.value === 'Baja' && !form.elements.fechaBaja.value) form.elements.fechaBaja.value = hoy(); });
  }
  $('#f-cancel', modal).onclick = closeModal;
  if (rec) $('#f-del', modal).onclick = async () => { if (await doDelete(col, id)) render(); };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = readFields(form, m.fields);
    for (const f of m.fields) if (f.req && (d[f.k] === '' || d[f.k] == null)) return showErr(`Falta: ${f.l}`);
    if (col === 'movimientos' && !(d.importe > 0)) return showErr('El importe debe ser mayor que 0');
    if (col === 'cargos' && d.desde && d.hasta && d.hasta < d.desde) return showErr('La fecha "Hasta" es anterior a "Desde"');
    if (m.validate) { const msg = m.validate(d); if (msg) return showErr(msg); }
    if (rec) {
      updRec(col, id, d);
      if (col === 'movimientos') sincronizarCuotaDeMov(id);
    } else addRec(col, d);
    closeModal(); toast(rec ? 'Cambios guardados' : 'Creado correctamente'); render();
  });
  function showErr(t) { const e = $('#f-err', modal); e.textContent = t; e.hidden = false; }
}
function sincronizarCuotaDeMov() { /* los movimientos enlazados a cuotas se pueden editar libremente */ }

async function doDelete(col, id) {
  const r = byId(col, id); if (!r) return false;
  const m = MOD[col];
  let extra = '';
  if (col === 'socios') extra = ' Se eliminarán también sus cuotas registradas (los movimientos de contabilidad ya creados se conservan).';
  if (col === 'actividades' || col === 'subvenciones') extra = ' Los movimientos vinculados se conservarán sin vínculo.';
  const ok = await confirmar(`Se eliminará ${m.singular === 'acta' || m.singular === 'actividad' || m.singular === 'subvención' ? 'la' : 'el'} ${m.singular} «${m.label(r)}». Esta acción no se puede deshacer.${extra}`);
  if (!ok) return false;
  delRec(col, id); closeModal(); toast('Eliminado'); return true;
}

/* ============ Lógica de cuotas ============ */
const tipoDe = s => db.settings.tipos.find(t => t.nombre === s.tipo);
const exento = s => !!(tipoDe(s) && tipoDe(s).exento);
function cuotaDe(s) {
  const t = tipoDe(s);
  if (t && t.exento) return 0;
  if (t && t.cuota !== '' && t.cuota != null) return num(t.cuota);
  return num(db.settings.cuota);
}
const cuotaRec = (socioId, y) => db.cuotas.find(c => c.socioId === socioId && c.anio === y);
function obligado(s, y) {
  if (exento(s)) return false;
  const a = anioDe(s.fechaAlta); if (a && a > y) return false;
  if (s.estado === 'Activo') return true;
  const b = anioDe(s.fechaBaja); return !!(b && b > y);
}
function cuotasAnio(y) {
  return db.socios.map(s => ({ s, rec: cuotaRec(s.id, y), importe: cuotaDe(s) }))
    .filter(x => x.rec || obligado(x.s, y))
    .sort((a, b) => cmp(a.s.apellidos + a.s.nombre, b.s.apellidos + b.s.nombre));
}
function resumenCuotas(y) {
  const rows = cuotasAnio(y);
  const pag = rows.filter(r => r.rec), pen = rows.filter(r => !r.rec);
  return { rows, pag, pen, totPag: r2(pag.reduce((t, r) => t + num(r.rec.importe), 0)), totPen: r2(pen.reduce((t, r) => t + r.importe, 0)) };
}
function aniosConDatos() {
  const set = new Set([db.settings.anio]);
  db.movimientos.forEach(m => { const a = anioDe(m.fecha); if (a) set.add(a); });
  db.cuotas.forEach(c => set.add(c.anio));
  db.socios.forEach(s => { const a = anioDe(s.fechaAlta); if (a) set.add(a); });
  return [...set].sort((a, b) => b - a);
}

function abrirCobro(socioId, y) {
  const s = byId('socios', socioId); const rec = cuotaRec(socioId, y);
  const imp = rec ? rec.importe : cuotaDe(s);
  const html = `<h2>${rec ? 'Editar cobro' : 'Registrar cobro'} de cuota ${y}</h2>
   <p class="muted">${esc(MOD.socios.label(s))}</p>
   <form class="form" id="form">
     <label class="fld"><span>Fecha de pago *</span><input name="fecha" type="date" required value="${esc(rec ? rec.fecha : hoy())}"></label>
     <label class="fld"><span>Importe (€) *</span><input name="importe" type="number" step="0.01" min="0" inputmode="decimal" required value="${esc(imp)}"></label>
     <label class="fld full"><span>Forma de pago</span><select name="forma">${['Transferencia', 'Efectivo', 'Bizum', 'Domiciliación', 'Otra'].map(o => `<option${rec && rec.forma === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
     <label class="fld chk full"><input type="checkbox" name="conta" ${(rec ? !!rec.movId : db.settings.cuotaAuto) ? 'checked' : ''}><span>Anotar como ingreso en Contabilidad</span></label>
     <div class="actions"><button type="button" class="btn sec" id="f-cancel">Cancelar</button><button class="btn" id="f-save">Guardar cobro</button></div>
   </form>`;
  const modal = openModal(html, { cls: 'narrow', label: 'Registrar cobro' });
  $('#f-cancel', modal).onclick = closeModal;
  $('#form', modal).addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target.elements;
    const d = { socioId, anio: y, fecha: f.fecha.value, importe: r2(num(f.importe.value)), forma: f.forma.value };
    const conta = f.conta.checked;
    const concepto = `Cuota ${y} · ${MOD.socios.label(s)}`;
    let r = rec;
    if (r) { Object.assign(r, d); r.modificado = new Date().toISOString(); } else { r = { id: uid(), creado: new Date().toISOString(), ...d, movId: '' }; db.cuotas.push(r); if (s.demo) r.demo = true; }
    const mv = r.movId && byId('movimientos', r.movId);
    if (conta) {
      const patch = { tipo: 'Ingreso', fecha: d.fecha, concepto, categoria: 'Cuotas de socios', importe: d.importe, cuotaId: r.id };
      if (mv) Object.assign(mv, patch); else { const n = { id: uid(), creado: new Date().toISOString(), actividadId: '', subvencionId: '', notas: 'Anotado automáticamente al registrar el cobro de la cuota.', ...patch }; if (s.demo) n.demo = true; db.movimientos.push(n); r.movId = n.id; }
    } else if (mv) { db.movimientos = db.movimientos.filter(m => m.id !== mv.id); r.movId = ''; }
    save(); closeModal(); toast('Cobro registrado'); render();
  });
}
async function desmarcarCobro(socioId, y) {
  const rec = cuotaRec(socioId, y); if (!rec) return;
  const s = byId('socios', socioId);
  const ok = await confirmar(`Se marcará como pendiente la cuota ${y} de ${MOD.socios.label(s)}${rec.movId ? ' y se eliminará el ingreso anotado en Contabilidad' : ''}.`, 'Marcar pendiente', false);
  if (!ok) return;
  if (rec.movId) db.movimientos = db.movimientos.filter(m => m.id !== rec.movId);
  db.cuotas = db.cuotas.filter(c => c.id !== rec.id); save(); toast('Cuota marcada como pendiente'); render();
}
function textoRecordatorio(y, importe, nombre) {
  const a = db.settings.nombre;
  return `${nombre ? 'Hola ' + nombre + ',' : 'Hola,'}\n\nTe recordamos que la cuota anual ${y} de ${a}${importe ? ' (' + eur(importe) + ')' : ''} figura como pendiente de pago.\n${db.settings.pago ? '\nPuedes abonarla así: ' + db.settings.pago + '\n' : ''}\nSi ya la has abonado, por favor ignora este mensaje. ¡Gracias por tu apoyo a la música y al patrimonio de La Rioja!\n\nUn saludo,\n${a}${db.settings.email ? '\n' + db.settings.email : ''}`;
}
function abrirRecordatorio(y, socioId) {
  const { pen } = resumenCuotas(y);
  const lista = socioId ? pen.filter(x => x.s.id === socioId) : pen;
  const conMail = lista.filter(x => x.s.email);
  const texto = textoRecordatorio(y, socioId ? lista[0] && lista[0].importe : 0, socioId && lista[0] ? lista[0].s.nombre : '');
  const subject = `Cuota ${y} · ${db.settings.nombre}`;
  const html = `<h2>Recordatorio de cuotas pendientes ${y}</h2>
   <p class="small muted">${plural(lista.length, 'socio pendiente', 'socios pendientes')}. ${plural(conMail.length, 'tiene', 'tienen')} correo electrónico registrado.</p>
   ${lista.length ? `<ul class="simple">${lista.map(x => `<li><span><span class="t">${esc(MOD.socios.label(x.s))}</span><br><span class="m">${esc(x.s.email || x.s.telefono || 'sin datos de contacto')}</span></span><span class="amount">${eur(x.importe)}</span></li>`).join('')}</ul>` : '<p>No hay pendientes.</p>'}
   <label class="fld mt"><span>Texto del mensaje (editable)</span><textarea class="mono" id="rec-txt">${esc(texto)}</textarea></label>
   <div class="actions"><button class="btn sec" type="button" id="f-cancel">Cerrar</button>
   <button class="btn sec" type="button" id="rec-copy">Copiar texto</button>
   <button class="btn" type="button" id="rec-mail" ${conMail.length ? '' : 'disabled'}>Abrir correo (copia oculta)</button></div>
   <p class="small muted">Se abre tu aplicación de correo con los destinatarios en copia oculta (CCO). El correo no se envía hasta que lo envíes tú.</p>`;
  const modal = openModal(html, { label: 'Recordatorio de cuotas' });
  $('#f-cancel', modal).onclick = closeModal;
  $('#rec-copy', modal).onclick = async () => {
    const t = $('#rec-txt', modal); try { await navigator.clipboard.writeText(t.value); toast('Texto copiado'); } catch { t.select(); document.execCommand && document.execCommand('copy'); toast('Texto seleccionado: cópialo'); }
  };
  $('#rec-mail', modal).onclick = () => {
    const bcc = conMail.map(x => x.s.email).join(',');
    location.href = `mailto:${db.settings.email ? encodeURIComponent(db.settings.email) : ''}?bcc=${encodeURIComponent(bcc)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent($('#rec-txt', modal).value)}`;
  };
}

/* ============ Exportar / importar ============ */
const esIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* En la app nativa (Android/iOS, Capacitor) no hay descargas del navegador: se guarda el archivo y se abre «Compartir». */
const esAppNativa = () => !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
async function guardarArchivoNativo(nombre, texto) {
  const P = window.Capacitor.Plugins || {};
  if (!P.Filesystem || !P.Share) return null;
  const r = await P.Filesystem.writeFile({ path: nombre, data: texto, directory: 'CACHE', encoding: 'utf8' });
  try { await P.Share.share({ title: nombre, files: [r.uri], dialogTitle: 'Guardar o enviar ' + nombre }); }
  catch (e) { if (/cancel/i.test(String(e && (e.message || e)))) return false; throw e; }
  return true;
}
async function guardarArchivo(nombre, texto, mime) {
  if (esAppNativa()) {
    try { const r = await guardarArchivoNativo(nombre, texto); if (r !== null) return r; }
    catch (e) { toast('No se pudo guardar el archivo: ' + (e && e.message || e), 'err'); return false; }
  }
  const blob = new Blob([texto], { type: mime });
  if (esIOS() && navigator.canShare) {
    try {
      const file = new File([blob], nombre, { type: mime });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: nombre }); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
}
async function exportarJSON() {
  db.meta.ultimaCopia = new Date().toISOString();
  save();
  const ok = await guardarArchivo(`musica-patrimonio-copia-${hoy()}.json`, JSON.stringify(db, null, 2), 'application/json');
  if (ok) toast('Copia exportada'); render();
}
function leerArchivoTexto(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsText(file); }); }
async function importarJSON(file) {
  let obj;
  try { obj = JSON.parse(await leerArchivoTexto(file)); } catch { return toast('El archivo no es una copia válida (JSON ilegible).', 'err'); }
  if (!obj || typeof obj !== 'object' || obj.app !== 'musica-patrimonio') return toast('Ese archivo no es una copia de Música y Patrimonio.', 'err');
  const n = migrate(obj);
  const resumen = `${n.socios.length} socios, ${n.actividades.length} actividades, ${n.movimientos.length} movimientos, ${n.subvenciones.length} subvenciones`;
  const ok = await confirmar(`La copia contiene: ${resumen}. Se REEMPLAZARÁN todos los datos actuales de este dispositivo por los de la copia. ¿Continuar?`, 'Importar y reemplazar');
  if (!ok) return;
  try { localStorage.setItem(KEY + '.antes-de-importar', JSON.stringify(db)); } catch {}
  db = n; save(); toast('Copia importada correctamente'); render();
}
const csvCell = v => {
  if (typeof v === 'number') return String(r2(v)).replace('.', ',');
  v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
  return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
};
const toCSV = rows => '\ufeff' + rows.map(r => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
function csvSocios() {
  const y = db.settings.anio;
  const rows = [['Apellidos', 'Nombre', 'Tipo', 'Estado', 'Fecha alta', 'Fecha baja', 'Correo', 'Teléfono', 'DNI/NIF', 'Dirección', 'CP', 'Municipio', `Cuota ${y}`, `Cuota ${y} pagada`, 'Notas']];
  db.socios.slice().sort((a, b) => cmp(a.apellidos + a.nombre, b.apellidos + b.nombre)).forEach(s => {
    const rec = cuotaRec(s.id, y);
    rows.push([s.apellidos, s.nombre, s.tipo, s.estado, fmtFecha(s.fechaAlta), fmtFecha(s.fechaBaja), s.email, s.telefono, s.dni, s.direccion, s.cp, s.municipio, cuotaDe(s), exento(s) ? 'Exento' : rec ? 'Sí' : 'No', s.notas]);
  });
  return toCSV(rows);
}
function csvMovs() {
  const rows = [['Fecha', 'Tipo', 'Categoría', 'Concepto', 'Importe', 'Importe con signo', 'Actividad', 'Subvención', 'Notas']];
  db.movimientos.slice().sort((a, b) => cmp(a.fecha, b.fecha)).forEach(m => {
    const a = byId('actividades', m.actividadId), s = byId('subvenciones', m.subvencionId);
    rows.push([fmtFecha(m.fecha), m.tipo, m.categoria, m.concepto, num(m.importe), m.tipo === 'Gasto' ? -num(m.importe) : num(m.importe), a ? a.titulo : '', s ? MOD.subvenciones.label(s) : '', m.notas]);
  });
  return toCSV(rows);
}

/* ============ Datos de demostración (ficticios) ============ */
function cargarDemo() {
  const y = db.settings.anio, d = (off) => { const x = new Date(); x.setDate(x.getDate() + off); return ymd(x); };
  const mk = (col, rec) => { rec.demo = true; return addRec(col, rec); };
  const s1 = mk('socios', { nombre: 'Socio', apellidos: 'Demo Uno', tipo: 'Numerario', estado: 'Activo', fechaAlta: `${y}-01-15`, email: 'demo1@ejemplo.invalid', telefono: '', municipio: 'Ciudad de ejemplo', notas: 'Dato ficticio de demostración' });
  mk('socios', { nombre: 'Socia', apellidos: 'Demo Dos', tipo: 'Colaborador', estado: 'Activo', fechaAlta: `${y}-02-01`, email: 'demo2@ejemplo.invalid', notas: 'Dato ficticio de demostración' });
  mk('socios', { nombre: 'Socio', apellidos: 'Demo Tres', tipo: 'Numerario', estado: 'Baja', fechaAlta: `${y - 1}-03-10`, fechaBaja: d(-20), notas: 'Dato ficticio de demostración' });
  const a1 = mk('actividades', { titulo: 'Concierto de demostración 1', fecha: d(12), hora: '20:00', municipio: 'Municipio ejemplo', lugar: 'Iglesia de ejemplo', estado: 'Confirmada', presupuesto: 600, programa: 'Programa ficticio', interpretes: 'Intérpretes ficticios', notas: 'Dato ficticio de demostración' });
  mk('actividades', { titulo: 'Concierto de demostración 2', fecha: d(40), hora: '19:30', municipio: 'Otro municipio ejemplo', lugar: 'Sala de ejemplo', estado: 'Planificada', presupuesto: 450 });
  const sb = mk('subvenciones', { organismo: 'Organismo de ejemplo', convocatoria: 'Convocatoria ficticia de demostración', estado: 'Por solicitar', importeSolicitado: 3000, plazoSolicitud: d(9), actividadId: a1.id });
  mk('subvenciones', { organismo: 'Otro organismo de ejemplo', convocatoria: 'Línea ficticia de justificación', estado: 'Concedida', importeSolicitado: 2000, importeConcedido: 1500, plazoJustificacion: d(25) });
  mk('movimientos', { tipo: 'Gasto', fecha: d(-5), concepto: 'Alquiler de sala (demo)', categoria: 'Alquiler de espacios', importe: 120, actividadId: a1.id, subvencionId: '' });
  mk('movimientos', { tipo: 'Ingreso', fecha: d(-3), concepto: 'Donación ficticia (demo)', categoria: 'Donaciones y patrocinio', importe: 250, actividadId: '', subvencionId: '' });
  mk('cargos', { cargo: 'Presidencia', nombre: 'Persona de ejemplo (demo)', desde: `${y}-01-01` });
  mk('actas', { fecha: d(-30), tipo: 'Junta directiva', lugar: 'Lugar de ejemplo', asistentes: 'Asistentes ficticios', ordenDia: '1. Punto de ejemplo', acuerdos: 'Acuerdo ficticio de demostración' });
  mk('documentos', { nombre: 'Documento de ejemplo (demo)', tipo: 'Otro', fecha: d(-60), enlace: '' });
  // cuota cobrada de ejemplo con su ingreso
  const mv = mk('movimientos', { tipo: 'Ingreso', fecha: d(-10), concepto: `Cuota ${y} · Demo Uno, Socio`, categoria: 'Cuotas de socios', importe: 30, actividadId: '', subvencionId: '' });
  const c = { id: uid(), demo: true, socioId: s1.id, anio: y, fecha: d(-10), importe: 30, forma: 'Transferencia', movId: mv.id }; db.cuotas.push(c); mv.cuotaId = c.id;
  save(); toast('Datos de demostración cargados (ficticios)'); render();
}
async function quitarDemo() {
  const ok = await confirmar('Se eliminarán únicamente los registros marcados como DEMO. Tus datos reales no se tocan.', 'Quitar datos de demostración');
  if (!ok) return;
  COL.forEach(c => { db[c] = db[c].filter(r => !r.demo); });
  save(); toast('Datos de demostración eliminados'); render();
}
const hayDemo = () => COL.some(c => db[c].some(r => r.demo));

/* ============ Correo (cuenta genérica ahora, dominio propio después) ============ */
const PLANTILLAS_BASE = [
  { id: 'b-cuota', nombre: 'Recordatorio de cuota', asunto: 'Cuota {{anio}} · {{asociacion}}',
    cuerpo: 'Hola {{nombre}},\n\nTe recordamos que la cuota anual {{anio}} de {{asociacion}} {{cuota}} figura como pendiente de pago.\n\nSi ya la has abonado, por favor ignora este mensaje. ¡Gracias por tu apoyo!\n\n{{firma}}' },
  { id: 'b-concierto', nombre: 'Anuncio de concierto', asunto: '{{actividad}} · {{fecha}} · {{lugar}}',
    cuerpo: 'Hola {{nombre}},\n\nTe invitamos a «{{actividad}}», el {{fecha}} en {{lugar}}.\n\nProgramación: [añade aquí el programa o el enlace al cartel]\n\nSerá un placer contar contigo.\n\n{{firma}}' },
  { id: 'b-junta', nombre: 'Convocatoria de reunión', asunto: 'Convocatoria de reunión · {{asociacion}}',
    cuerpo: 'Estimado/a {{nombre}}:\n\nSe convoca reunión de {{asociacion}}:\n\nFecha y hora: [indica fecha y hora]\nLugar: [indica lugar]\n\nOrden del día:\n1. Lectura y aprobación del acta anterior\n2. [Punto]\n3. Ruegos y preguntas\n\n{{firma}}' },
  { id: 'b-gracias', nombre: 'Agradecimiento tras un concierto', asunto: 'Gracias por acompañarnos · {{actividad}}',
    cuerpo: 'Hola {{nombre}},\n\nGracias por acompañarnos en «{{actividad}}». Vuestro apoyo hace posible que la música antigua y el patrimonio de La Rioja sigan sonando.\n\n{{firma}}' },
  { id: 'b-libre', nombre: 'Mensaje en blanco', asunto: '', cuerpo: 'Hola {{nombre}},\n\n\n\n{{firma}}' }
];
const todasPlantillas = () => [...PLANTILLAS_BASE, ...db.plantillas.map(p => ({ ...p, propia: true }))];
const firmaTexto = () => db.settings.firma.trim() || `${db.settings.remitente || db.settings.nombre}${db.settings.email ? '\n' + db.settings.email : ''}${db.settings.telefono ? '\n' + db.settings.telefono : ''}`;
function rellenar(t, ctx) {
  return String(t).replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (k in ctx ? ctx[k] : m));
}
function ctxCorreo(nombre) {
  const a = byId('actividades', ui.correo.actividadId);
  const c = num(db.settings.cuota);
  return {
    nombre: nombre || 'socio/a', asociacion: db.settings.nombre, anio: db.settings.anio,
    cuota: c ? `(${eur(c)})` : '', firma: firmaTexto(),
    actividad: a ? a.titulo : '[actividad]', fecha: a && a.fecha ? fmtFecha(a.fecha) + (a.hora ? ' a las ' + a.hora : '') : '[fecha]',
    lugar: a ? [a.lugar, a.municipio].filter(Boolean).join(', ') || '[lugar]' : '[lugar]'
  };
}
function destinatarios(grupo) {
  const y = db.settings.anio;
  let lista = [], sinCorreo = 0;
  const push = (n, e) => { if (e && /@/.test(e)) lista.push({ nombre: n, email: e.trim() }); else sinCorreo++; };
  if (grupo === 'activos') db.socios.filter(s => s.estado === 'Activo').forEach(s => push(s.nombre, s.email));
  else if (grupo === 'pendientes') resumenCuotas(y).pen.forEach(x => push(x.s.nombre, x.s.email));
  else if (grupo === 'junta') db.cargos.filter(c => !c.hasta || c.hasta >= hoy()).forEach(c => push(c.nombre.split(' ')[0], c.email));
  else if (grupo === 'manual') (ui.correo.manual || '').split(/[\s,;]+/).filter(Boolean).forEach(e => push('', e));
  const vistos = new Set(); lista = lista.filter(x => { const k = x.email.toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; });
  return { lista, sinCorreo };
}
const GRUPOS = [['activos', 'Socios activos'], ['pendientes', 'Socios con cuota pendiente (año en curso)'], ['junta', 'Junta directiva (cargos vigentes)'], ['manual', 'Direcciones manuales']];
function urlCorreo(prov, { to = '', bcc = '', subject = '', body = '' }) {
  const q = encodeURIComponent, cuenta = db.settings.email;
  if (prov === 'gmail') return `https://mail.google.com/mail/?view=cm&fs=1${cuenta ? '&authuser=' + q(cuenta) : ''}&to=${q(to)}&bcc=${q(bcc)}&su=${q(subject)}&body=${q(body)}`;
  if (prov === 'outlook') return `https://outlook.live.com/mail/0/deeplink/compose?to=${q(to)}&bcc=${q(bcc)}&subject=${q(subject)}&body=${q(body)}`;
  return `mailto:${to.split(',').map(q).join(',')}?${bcc ? 'bcc=' + q(bcc) + '&' : ''}subject=${q(subject)}&body=${q(body)}`;
}
function abrirCorreo(prov, datos) {
  const url = urlCorreo(prov, datos);
  window.__ultimoCorreo = url;
  if (prov !== 'mailto' && url.length > 7000) toast('Mensaje muy largo para abrirlo por enlace: usa «Copiar» y pégalo en tu correo.', 'err');
  if (prov === 'mailto') location.href = url; else window.open(url, '_blank', 'noopener');
}
const PROV = { gmail: 'Gmail', outlook: 'Outlook / Hotmail', mailto: 'App de correo del dispositivo' };

/* ============ Interfaz: navegación y vistas ============ */
const NAV = [['panel', 'Panel'], ['socios', 'Socios'], ['cuotas', 'Cuotas'], ['actividades', 'Actividades y conciertos'], ['contabilidad', 'Contabilidad'],
  ['subvenciones', 'Subvenciones y ayudas'], ['correo', 'Correo'], ['junta', 'Junta y documentos'], ['ajustes', 'Ajustes']];
const NAV_CORTO = { actividades: 'Actividades', subvenciones: 'Subvenciones', junta: 'Junta' };
const TAB_PRINCIPAL = ['panel', 'socios', 'cuotas', 'contabilidad'];
const ui = { sociosQ: '', sociosEstado: 'Activo', cuotasAnio: null, cuotasF: 'todas', actF: 'todas', movAnio: 'todos', movTipo: '', movQ: '', subF: '', juntaTab: 'cargos', correoTab: 'redactar',
  correo: { grupo: 'activos', plantilla: 'b-cuota', asunto: null, cuerpo: null, actividadId: '', manual: '' } };
const estadoCls = { Activo: 'ok', Baja: '', Idea: '', Planificada: 'warn', Confirmada: 'ok', Realizada: '', Cancelada: 'bad', 'Por solicitar': 'warn', Solicitada: 'warn', Concedida: 'ok', Cobrada: 'ok', Justificada: 'ok', Denegada: 'bad', Desistida: '' };
const pill = (t, c) => `<span class="pill ${c ?? estadoCls[t] ?? ''}">${esc(t)}</span>`;
const demoPill = r => r.demo ? '<span class="pill demo">DEMO</span>' : '';
const route = () => { const h = location.hash.replace(/^#\/?/, '') || 'panel'; return NAV.some(n => n[0] === h) ? h : 'panel'; };
const main = () => $('#main');
function topAction(r) {
  if (r === 'socios') return { col: 'socios', l: '+ Nuevo socio' };
  if (r === 'actividades') return { col: 'actividades', l: '+ Nueva' };
  if (r === 'contabilidad') return { col: 'movimientos', l: '+ Movimiento' };
  if (r === 'subvenciones') return { col: 'subvenciones', l: '+ Nueva' };
  if (r === 'junta') return { col: ui.juntaTab, l: '+ Nuevo' };
  return null;
}
function chrome(r) {
  const logo = db.settings.logo ? `<img src="${esc(db.settings.logo)}" alt="Logotipo de ${esc(db.settings.nombre)}">` : `<img src="brand/logo-violon.png" alt="Logotipo de ${esc(db.settings.nombre)}">`;
  $('#side').innerHTML = `<div class="brand">${logo}<div><b>${esc(db.settings.nombre)}</b><small>Gestión de la asociación</small></div></div>` +
    NAV.map(([k, l]) => `<a href="#/${k}" class="${k === r ? 'on' : ''}" ${k === r ? 'aria-current="page"' : ''}>${ico(k)}<span>${esc(l)}</span></a>`).join('') +
    `<div class="foot">Los datos se guardan solo en este dispositivo. Haz copias de seguridad desde Ajustes.</div>`;
  const nombre = NAV.find(n => n[0] === r)[1], act = topAction(r);
  $('#top').innerHTML = `<img class="logo" src="${db.settings.logo ? esc(db.settings.logo) : 'brand/logo-violon.png'}" alt=""><h1>${esc(nombre)}<span class="sub">${esc(db.settings.nombre)}</span></h1>${act ? `<button class="btn sm" id="btn-new" data-act="new" data-col="${act.col}">${act.l}</button>` : ''}`;
  const enPrincipal = TAB_PRINCIPAL.includes(r);
  $('#tabbar').innerHTML = TAB_PRINCIPAL.map(k => `<a href="#/${k}" class="${k === r ? 'on' : ''}">${ico(k)}<span>${esc(NAV_CORTO[k] || NAV.find(n => n[0] === k)[1])}</span></a>`).join('') +
    `<button type="button" data-act="mas" class="${enPrincipal ? '' : 'on'}" id="tab-mas">${ico('mas')}<span>Más</span></button>`;
  document.title = `${nombre} · ${db.settings.nombre}`;
}
function render() {
  const r = route(); chrome(r);
  const st = window.scrollY; views[r](); if (render.keep) window.scrollTo(0, st);
}
window.addEventListener('hashchange', () => { render.keep = false; render(); window.scrollTo(0, 0); });

function itemHTML(col, r, { title, meta, side }) {
  const lbl = MOD[col].label(r);
  return `<li class="item" data-col="${col}" data-id="${r.id}"><div class="item-main" role="button" tabindex="0" data-act="edit"><div class="item-txt"><div class="item-title">${title}</div><div class="item-meta">${meta}</div></div><div class="item-side">${side || ''}</div></div>
  <button type="button" class="x" data-act="del" aria-label="Eliminar ${esc(lbl)}" title="Eliminar">${ico('del')}</button></li>`;
}
const emptyHTML = (t, d, col, btn) => `<div class="empty"><b>${t}</b>${d}${col ? `<br><button class="btn" data-act="new" data-col="${col}">${btn}</button>` : ''}</div>`;
const metaJoin = a => a.filter(Boolean).map(esc).join(' · ');
const sumMov = (filtro, tipo) => r2(db.movimientos.filter(m => m.tipo === tipo && filtro(m)).reduce((t, m) => t + num(m.importe), 0));
const saldoTotal = () => r2(sumMov(() => true, 'Ingreso') - sumMov(() => true, 'Gasto'));

const views = {};

/* ---- Panel ---- */
function plazosProximos() {
  const out = [];
  db.subvenciones.forEach(s => {
    if (s.plazoSolicitud && s.estado === 'Por solicitar') out.push({ s, tipo: 'Solicitud', fecha: s.plazoSolicitud });
    if (s.plazoJustificacion && ['Solicitada', 'Concedida', 'Cobrada'].includes(s.estado)) out.push({ s, tipo: 'Justificación', fecha: s.plazoJustificacion });
  });
  return out.filter(p => diasHasta(p.fecha) <= 90).sort((a, b) => cmp(a.fecha, b.fecha));
}
const proximasActs = () => db.actividades.filter(a => a.fecha >= hoy() && !['Cancelada', 'Realizada'].includes(a.estado)).sort((a, b) => cmp(a.fecha + (a.hora || ''), b.fecha + (b.hora || '')));
const diasTxt = d => d < 0 ? `vencido hace ${plural(-d, 'día', 'días')}` : d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`;
views.panel = () => {
  const y = db.settings.anio, rc = resumenCuotas(y), act = proximasActs(), pl = plazosProximos();
  const activos = db.socios.filter(s => s.estado === 'Activo').length, saldo = saldoTotal();
  const ingY = sumMov(m => anioDe(m.fecha) === y, 'Ingreso'), gasY = sumMov(m => anioDe(m.fecha) === y, 'Gasto');
  const dias = db.meta.ultimaCopia ? Math.floor((Date.now() - new Date(db.meta.ultimaCopia)) / 864e5) : null;
  let avisos = '';
  if (!hasData()) avisos += `<div class="note"><b>Bienvenido/a.</b> La aplicación está vacía. Empieza completando los <a href="#/ajustes">Ajustes</a> (nombre, CIF, cuota) y dando de alta a los primeros <a href="#/socios">socios</a>. Si solo quieres ver cómo funciona, puedes cargar <a href="#/ajustes">datos de demostración ficticios</a> desde Ajustes.</div>`;
  else if (dias === null || dias > 30) avisos += `<div class="note warn"><b>Copia de seguridad:</b> ${dias === null ? 'todavía no has exportado ninguna copia' : `la última copia fue hace ${dias} días`}. Los datos viven solo en este dispositivo.<br><button class="btn sm" data-act="export">Exportar copia ahora</button></div>`;
  if (hayDemo()) avisos += `<div class="note">Hay <b>datos de demostración (ficticios)</b> cargados. Puedes quitarlos desde <a href="#/ajustes">Ajustes</a>.</div>`;
  if (!num(db.settings.cuota) && db.socios.length) avisos += `<div class="note warn">La cuota anual está a 0 €. Defínela en <a href="#/ajustes">Ajustes</a>.</div>`;
  main().innerHTML = `${avisos}
  <div class="grid stats">
    <div class="card stat"><a href="#/socios"><div class="n" id="st-socios">${activos}</div><div class="l">Socios activos</div></a></div>
    <div class="card stat ${rc.pen.length ? 'neg' : ''}"><a href="#/cuotas"><div class="n" id="st-pend">${rc.pen.length}</div><div class="l">Cuotas ${y} pendientes · ${eur(rc.totPen)}</div></a></div>
    <div class="card stat ${saldo < 0 ? 'neg' : 'pos'}"><a href="#/contabilidad"><div class="n" id="st-saldo">${eur(saldo)}</div><div class="l">Saldo total</div></a></div>
    <div class="card stat"><a href="#/actividades"><div class="n" id="st-acts">${act.length}</div><div class="l">Próximas actividades</div></a></div>
  </div>
  <div class="grid cols2 mt">
    <section class="card"><h2>Próximas actividades</h2>${act.length ? `<ul class="simple">${act.slice(0, 5).map(a => `<li><span><span class="t">${esc(a.titulo)}</span><br><span class="m">${esc(metaJoin([fmtFecha(a.fecha) + (a.hora ? ' ' + a.hora : ''), a.municipio, a.lugar]))}</span></span>${pill(a.estado)}</li>`).join('')}</ul>` : '<p class="muted">No hay actividades próximas. <a href="#/actividades">Añadir una</a>.</p>'}</section>
    <section class="card"><h2>Plazos de subvenciones <small>próximos 90 días</small></h2>${pl.length ? `<ul class="simple">${pl.slice(0, 6).map(p => { const d = diasHasta(p.fecha); return `<li><span><span class="t">${esc(p.s.organismo)}</span><br><span class="m">${esc(p.s.convocatoria)} · ${p.tipo} · ${fmtFecha(p.fecha)}</span></span>${pill(diasTxt(d), d < 0 ? 'bad' : d <= 15 ? 'warn' : '')}</li>`; }).join('')}</ul>` : '<p class="muted">Sin plazos próximos.</p>'}</section>
    <section class="card"><h2>Cuotas pendientes ${y}</h2>${rc.pen.length ? `<ul class="simple">${rc.pen.slice(0, 5).map(x => `<li><span class="t">${esc(MOD.socios.label(x.s))}</span><span class="amount">${eur(x.importe)}</span></li>`).join('')}</ul>${rc.pen.length > 5 ? `<p class="small muted">y ${rc.pen.length - 5} más…</p>` : ''}<a class="btn sm sec" href="#/cuotas">Ver y gestionar</a>` : `<p class="muted">${rc.rows.length ? 'Todas las cuotas están al día.' : 'Aún no hay socios con cuota.'}</p>`}</section>
    <section class="card"><h2>Resumen ${y}</h2><table class="tbl"><tr><td>Ingresos</td><td class="r">${eur(ingY)}</td></tr><tr><td>Gastos</td><td class="r">${eur(gasY)}</td></tr><tr><td><b>Resultado</b></td><td class="r"><b>${eur(ingY - gasY)}</b></td></tr></table></section>
  </div>`;
};

/* ---- Socios ---- */
function listaSocios() {
  const q = ui.sociosQ.toLowerCase(), y = db.settings.anio;
  let L = db.socios.filter(s => (!ui.sociosEstado || s.estado === ui.sociosEstado) && (!q || [s.nombre, s.apellidos, s.email, s.telefono, s.municipio, s.dni].join(' ').toLowerCase().includes(q)));
  L.sort((a, b) => cmp(a.apellidos + a.nombre, b.apellidos + b.nombre));
  $('#count').textContent = plural(L.length, 'socio', 'socios');
  $('#list').innerHTML = L.length ? L.map(s => {
    const rec = cuotaRec(s.id, y);
    const cu = exento(s) ? pill('Exento', '') : rec ? pill(`Cuota ${y} pagada`, 'ok') : (s.estado === 'Activo' ? pill(`Cuota ${y} pendiente`, 'warn') : '');
    return itemHTML('socios', s, { title: esc(MOD.socios.label(s)) + ' ' + demoPill(s), meta: metaJoin([s.tipo, 'alta ' + fmtFecha(s.fechaAlta), s.email, s.telefono, s.municipio]), side: pill(s.estado) + cu });
  }).join('') : (db.socios.length ? '<div class="empty">Ningún socio coincide con el filtro.</div>' : emptyHTML('Aún no hay socios', 'Da de alta a tu primer socio o socia.', 'socios', 'Añadir socio'));
}
views.socios = () => {
  main().innerHTML = `<div class="toolbar"><input class="grow" id="q" type="search" placeholder="Buscar por nombre, correo, teléfono…" value="${esc(ui.sociosQ)}" aria-label="Buscar socios">
    <select id="fe" aria-label="Filtrar por estado"><option value="">Todos</option><option${ui.sociosEstado === 'Activo' ? ' selected' : ''}>Activo</option><option${ui.sociosEstado === 'Baja' ? ' selected' : ''}>Baja</option></select>
    <button class="btn sec sm" data-act="csv-socios">Exportar CSV</button></div><p class="small muted" id="count"></p><ul class="list" id="list"></ul>`;
  $('#q').oninput = e => { ui.sociosQ = e.target.value; listaSocios(); };
  $('#fe').onchange = e => { ui.sociosEstado = e.target.value; listaSocios(); };
  listaSocios();
};

/* ---- Cuotas ---- */
views.cuotas = () => {
  const y = ui.cuotasAnio || db.settings.anio; ui.cuotasAnio = y;
  const rc = resumenCuotas(y);
  const anios = [...new Set([...aniosConDatos(), y])].sort((a, b) => b - a);
  const rows = rc.rows.filter(r => ui.cuotasF === 'todas' || (ui.cuotasF === 'pend' ? !r.rec : !!r.rec));
  main().innerHTML = `${!num(db.settings.cuota) ? '<div class="note warn">La cuota anual está a 0 €. Defínela en <a href="#/ajustes">Ajustes</a> para calcular los importes pendientes.</div>' : ''}
  <div class="toolbar"><label class="row small muted">Año <select id="ay" aria-label="Año">${anios.map(a => `<option${a === y ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
    <div class="seg" role="group">${[['todas', 'Todas'], ['pend', 'Pendientes'], ['pag', 'Pagadas']].map(([k, l]) => `<button type="button" data-f="${k}" class="${ui.cuotasF === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <span class="grow"></span><button class="btn sm" data-act="recordar" ${rc.pen.length ? '' : 'disabled'}>Recordatorio de pendientes</button></div>
  <div class="grid stats mb">
    <div class="card stat pos"><div class="n" id="cu-pag">${rc.pag.length}</div><div class="l">Cobradas · ${eur(rc.totPag)}</div></div>
    <div class="card stat ${rc.pen.length ? 'neg' : ''}"><div class="n" id="cu-pen">${rc.pen.length}</div><div class="l">Pendientes · ${eur(rc.totPen)}</div></div>
    <div class="card stat"><div class="n">${eur(num(db.settings.cuota))}</div><div class="l">Cuota anual general</div></div>
    <div class="card stat"><div class="n">${rc.rows.length ? Math.round(rc.pag.length / rc.rows.length * 100) : 0} %</div><div class="l">Al corriente</div></div></div>
  <ul class="list mt" id="list">${rows.length ? rows.map(({ s, rec, importe }) => `<li class="item" data-id="${s.id}"><div class="item-main" style="cursor:default"><div class="item-txt"><div class="item-title">${esc(MOD.socios.label(s))} ${demoPill(s)}</div><div class="item-meta">${metaJoin([s.tipo, s.estado === 'Baja' ? 'de baja' : '', rec ? `pagada el ${fmtFecha(rec.fecha)} · ${rec.forma || ''}` : s.email])}</div></div>
    <div class="item-side">${rec ? pill('Pagada', 'ok') : pill('Pendiente', 'warn')}<span class="amount ${rec ? 'pos' : ''}">${eur(rec ? rec.importe : importe)}</span></div></div>
    <div style="display:flex;flex-direction:column;border-left:1px solid var(--line)">${rec ? `<button class="btn sec sm" style="border:0;border-radius:0;flex:1" data-act="cobro-edit">Editar</button><button class="btn sec sm danger" style="border:0;border-radius:0;border-top:1px solid var(--line);flex:1" data-act="cobro-del">Pendiente</button>` : `<button class="btn sm" style="border-radius:0;flex:1" data-act="cobro">Marcar pagada</button>`}</div></li>`).join('') :
    (db.socios.length ? '<div class="empty">No hay cuotas que mostrar con este filtro.</div>' : emptyHTML('Sin socios', 'Las cuotas aparecen aquí cuando das de alta socios.', 'socios', 'Añadir socio'))}</ul>`;
  $('#ay').onchange = e => { ui.cuotasAnio = +e.target.value; render(); };
  $$('[data-f]').forEach(b => b.onclick = () => { ui.cuotasF = b.dataset.f; render(); });
};

/* ---- Actividades ---- */
views.actividades = () => {
  main().innerHTML = `<div class="toolbar"><div class="seg">${[['todas', 'Todas'], ['prox', 'Próximas'], ['pas', 'Pasadas']].map(([k, l]) => `<button type="button" data-f="${k}" class="${ui.actF === k ? 'on' : ''}">${l}</button>`).join('')}</div></div><ul class="list" id="list"></ul>`;
  $$('[data-f]').forEach(b => b.onclick = () => { ui.actF = b.dataset.f; render(); });
  const t = hoy();
  let L = db.actividades.filter(a => ui.actF === 'todas' || (ui.actF === 'prox' ? a.fecha >= t : a.fecha < t));
  const fut = L.filter(a => a.fecha >= t).sort((a, b) => cmp(a.fecha, b.fecha)), pas = L.filter(a => a.fecha < t).sort((a, b) => cmp(b.fecha, a.fecha));
  L = [...fut, ...pas];
  $('#list').innerHTML = L.length ? L.map(a => {
    const g = sumMov(m => m.actividadId === a.id, 'Gasto'), i = sumMov(m => m.actividadId === a.id, 'Ingreso');
    return itemHTML('actividades', a, { title: esc(a.titulo) + ' ' + demoPill(a), meta: metaJoin([fmtFecha(a.fecha) + (a.hora ? ' · ' + a.hora : ''), a.municipio, a.lugar, a.interpretes ? 'Intérpretes: ' + a.interpretes.split('\n')[0] : '', (g || i) ? `Real: ingresos ${eur(i)} · gastos ${eur(g)}` : '']),
      side: pill(a.estado) + (num(a.presupuesto) ? `<span class="amount">${eur(a.presupuesto)}</span><span class="small muted">presupuesto</span>` : '') });
  }).join('') : emptyHTML('Sin actividades', 'Registra conciertos, ensayos abiertos, talleres o charlas.', 'actividades', 'Añadir actividad');
};

/* ---- Contabilidad ---- */
views.contabilidad = () => {
  const anios = aniosConDatos();
  main().innerHTML = `<div class="toolbar"><label class="row small muted">Año <select id="ma"><option value="todos">Todos</option>${anios.map(a => `<option${String(a) === String(ui.movAnio) ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
    <select id="mt" aria-label="Tipo"><option value="">Ingresos y gastos</option><option${ui.movTipo === 'Ingreso' ? ' selected' : ''}>Ingreso</option><option${ui.movTipo === 'Gasto' ? ' selected' : ''}>Gasto</option></select>
    <input class="grow" id="q" type="search" placeholder="Buscar concepto o categoría…" value="${esc(ui.movQ)}" aria-label="Buscar movimientos">
    <button class="btn sec sm" data-act="csv-mov">Exportar CSV</button></div>
  <div id="resumen"></div><ul class="list mt" id="list"></ul>`;
  const f = () => {
    const q = ui.movQ.toLowerCase();
    const L = db.movimientos.filter(m => (ui.movAnio === 'todos' || String(anioDe(m.fecha)) === String(ui.movAnio)) && (!ui.movTipo || m.tipo === ui.movTipo) && (!q || (m.concepto + ' ' + m.categoria).toLowerCase().includes(q)))
      .sort((a, b) => cmp(b.fecha, a.fecha) || cmp(b.creado, a.creado));
    const ing = r2(L.filter(m => m.tipo === 'Ingreso').reduce((t, m) => t + num(m.importe), 0)), gas = r2(L.filter(m => m.tipo === 'Gasto').reduce((t, m) => t + num(m.importe), 0));
    const cats = {}; L.forEach(m => { const k = m.tipo + '|' + m.categoria; cats[k] = (cats[k] || 0) + num(m.importe); });
    const catRows = t => Object.entries(cats).filter(([k]) => k.startsWith(t + '|')).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ c: k.split('|').slice(1).join('|'), v: r2(v) }));
    const bars = (rows, tot, cls) => rows.length ? rows.map(r => `<tr><td>${esc(r.c)}<div class="bar ${cls}"><i style="width:${tot ? Math.round(r.v / tot * 100) : 0}%"></i></div></td><td class="r">${eur(r.v)}</td></tr>`).join('') : '<tr><td class="muted">—</td><td></td></tr>';
    const porAnio = {}; db.movimientos.forEach(m => { const a = anioDe(m.fecha) || '—'; porAnio[a] = porAnio[a] || { i: 0, g: 0 }; porAnio[a][m.tipo === 'Ingreso' ? 'i' : 'g'] += num(m.importe); });
    $('#resumen').innerHTML = L.length || db.movimientos.length ? `<div class="grid stats"><div class="card stat pos"><div class="n" id="mv-ing">${eur(ing)}</div><div class="l">Ingresos</div></div><div class="card stat neg"><div class="n" id="mv-gas">${eur(gas)}</div><div class="l">Gastos</div></div>
      <div class="card stat ${ing - gas < 0 ? 'neg' : 'pos'}"><div class="n" id="mv-saldo">${eur(ing - gas)}</div><div class="l">Saldo del filtro</div></div><div class="card stat"><div class="n">${eur(saldoTotal())}</div><div class="l">Saldo total acumulado</div></div></div>
      <details class="card mt"><summary style="cursor:pointer;font-weight:600">Resumen por categoría y por año</summary><div class="grid cols2 mt"><div><h2>Ingresos por categoría</h2><table class="tbl">${bars(catRows('Ingreso'), ing, '')}</table></div><div><h2>Gastos por categoría</h2><table class="tbl">${bars(catRows('Gasto'), gas, 'g')}</table></div></div>
      <h2 class="mt">Resumen por año</h2><div class="scroll-x"><table class="tbl"><tr><th>Año</th><th class="r">Ingresos</th><th class="r">Gastos</th><th class="r">Saldo</th></tr>${Object.keys(porAnio).sort().reverse().map(a => `<tr><td>${a}</td><td class="r">${eur(porAnio[a].i)}</td><td class="r">${eur(porAnio[a].g)}</td><td class="r">${eur(porAnio[a].i - porAnio[a].g)}</td></tr>`).join('')}</table></div></details>` : '';
    $('#list').innerHTML = L.length ? L.map(m => {
      const a = byId('actividades', m.actividadId), s = byId('subvenciones', m.subvencionId);
      return itemHTML('movimientos', m, { title: esc(m.concepto) + ' ' + demoPill(m), meta: metaJoin([fmtFecha(m.fecha), m.categoria, a ? 'Actividad: ' + a.titulo : '', s ? 'Subvención: ' + MOD.subvenciones.label(s) : '']), side: `<span class="amount ${m.tipo === 'Ingreso' ? 'pos' : 'neg'}">${m.tipo === 'Gasto' ? '−' : '+'}${eur(m.importe)}</span>` });
    }).join('') : (db.movimientos.length ? '<div class="empty">Ningún movimiento coincide con el filtro.</div>' : emptyHTML('Sin movimientos', 'Anota ingresos y gastos de la asociación.', 'movimientos', 'Añadir movimiento'));
  };
  $('#ma').onchange = e => { ui.movAnio = e.target.value; f(); };
  $('#mt').onchange = e => { ui.movTipo = e.target.value; f(); };
  $('#q').oninput = e => { ui.movQ = e.target.value; f(); };
  f();
};

/* ---- Subvenciones ---- */
views.subvenciones = () => {
  const tot = (k, est) => r2(db.subvenciones.filter(s => !est || est.includes(s.estado)).reduce((t, s) => t + num(s[k]), 0));
  main().innerHTML = `<div class="toolbar"><select id="sf" aria-label="Filtrar por estado"><option value="">Todos los estados</option>${ESTADOS_SUB.map(e => `<option${ui.subF === e ? ' selected' : ''}>${e}</option>`).join('')}</select></div>
  ${db.subvenciones.length ? `<div class="grid stats mb"><div class="card stat"><div class="n">${db.subvenciones.length}</div><div class="l">Convocatorias registradas</div></div><div class="card stat"><div class="n">${eur(tot('importeSolicitado', ['Solicitada', 'Concedida', 'Cobrada', 'Justificada']))}</div><div class="l">Solicitado</div></div><div class="card stat pos"><div class="n">${eur(tot('importeConcedido', ['Concedida', 'Cobrada', 'Justificada']))}</div><div class="l">Concedido</div></div><div class="card stat"><div class="n">${plazosProximos().length}</div><div class="l">Plazos próximos (90 d.)</div></div></div>` : ''}
  <ul class="list mt" id="list"></ul>`;
  $('#sf').onchange = e => { ui.subF = e.target.value; render(); };
  const L = db.subvenciones.filter(s => !ui.subF || s.estado === ui.subF).sort((a, b) => cmp(a.plazoSolicitud || a.plazoJustificacion || '9999', b.plazoSolicitud || b.plazoJustificacion || '9999'));
  $('#list').innerHTML = L.length ? L.map(s => {
    const cobr = sumMov(m => m.subvencionId === s.id, 'Ingreso'), gast = sumMov(m => m.subvencionId === s.id, 'Gasto');
    const url = safeUrl(s.enlace);
    return itemHTML('subvenciones', s, { title: esc(s.organismo) + ' — ' + esc(s.convocatoria) + ' ' + demoPill(s),
      meta: metaJoin([s.plazoSolicitud ? 'Solicitud hasta ' + fmtFecha(s.plazoSolicitud) : '', s.plazoJustificacion ? 'Justificar hasta ' + fmtFecha(s.plazoJustificacion) : '', s.importeSolicitado ? 'Solicitado ' + eur(s.importeSolicitado) : '', cobr ? 'Cobrado ' + eur(cobr) : '', gast ? 'Gastos vinculados ' + eur(gast) : '', url ? 'con enlace' : '']),
      side: pill(s.estado) + (num(s.importeConcedido) ? `<span class="amount pos">${eur(s.importeConcedido)}</span>` : '') });
  }).join('') : emptyHTML('Sin subvenciones', 'Registra convocatorias, plazos de solicitud y de justificación.', 'subvenciones', 'Añadir subvención');
};

/* ---- Junta y documentos ---- */
views.junta = () => {
  const tabs = [['cargos', 'Cargos'], ['actas', 'Actas'], ['documentos', 'Documentos']];
  main().innerHTML = `<div class="toolbar"><div class="seg">${tabs.map(([k, l]) => `<button type="button" data-t="${k}" class="${ui.juntaTab === k ? 'on' : ''}">${l}</button>`).join('')}</div></div><ul class="list" id="list"></ul>`;
  $$('[data-t]').forEach(b => b.onclick = () => { ui.juntaTab = b.dataset.t; render(); });
  const t = ui.juntaTab; let h = '';
  if (t === 'cargos') {
    const ord = c => { const i = CARGOS.indexOf(c.cargo); return i < 0 ? 99 : i; };
    const L = db.cargos.slice().sort((a, b) => ord(a) - ord(b) || cmp(a.nombre, b.nombre));
    h = L.length ? L.map(c => itemHTML('cargos', c, { title: `${esc(c.cargo)} — ${esc(c.nombre)} ${demoPill(c)}`, meta: metaJoin([c.desde ? 'desde ' + fmtFecha(c.desde) : '', c.hasta ? 'hasta ' + fmtFecha(c.hasta) : '', c.email, c.telefono]), side: c.hasta && c.hasta < hoy() ? pill('Cesado') : pill('Vigente', 'ok') })).join('') : emptyHTML('Sin cargos', 'Registra los cargos de la junta directiva.', 'cargos', 'Añadir cargo');
  } else if (t === 'actas') {
    const L = db.actas.slice().sort((a, b) => cmp(b.fecha, a.fecha));
    h = L.length ? L.map(a => itemHTML('actas', a, { title: `${esc(a.tipo)} · ${fmtFecha(a.fecha)} ${demoPill(a)}`, meta: metaJoin([a.lugar, a.acuerdos ? 'Acuerdos: ' + a.acuerdos.split('\n')[0].slice(0, 110) : '']), side: safeUrl(a.enlace) ? `<a class="pill" href="${esc(safeUrl(a.enlace))}" target="_blank" rel="noopener">Abrir enlace</a>` : '' })).join('') : emptyHTML('Sin actas', 'Guarda las actas de juntas y asambleas con asistentes y acuerdos.', 'actas', 'Añadir acta');
  } else {
    const L = db.documentos.slice().sort((a, b) => cmp(a.tipo, b.tipo) || cmp(a.nombre, b.nombre));
    h = L.length ? L.map(d => itemHTML('documentos', d, { title: esc(d.nombre) + ' ' + demoPill(d), meta: metaJoin([d.tipo, d.fecha ? fmtFecha(d.fecha) : '', d.notas]), side: safeUrl(d.enlace) ? `<a class="pill ok" href="${esc(safeUrl(d.enlace))}" target="_blank" rel="noopener">Abrir</a>` : '' })).join('') : emptyHTML('Sin documentos', 'Registra estatutos, certificados, seguros… con un enlace a donde los guardes.', 'documentos', 'Añadir documento');
  }
  $('#list').innerHTML = h;
};

/* ---- Correo ---- */
views.correo = () => {
  const tabs = [['redactar', 'Redactar'], ['plantillas', 'Plantillas'], ['registro', 'Registro de envíos']];
  const cuenta = db.settings.email;
  const aviso = cuenta ? `<p class="small muted">Cuenta de envío: <b>${esc(cuenta)}</b> (${PROV[db.settings.proveedor]}). Cámbiala cuando quieras en <a href="#/ajustes">Ajustes</a> (por ejemplo, al tener dominio propio).</p>`
    : `<div class="note warn">Indica el correo de la asociación (por ahora puede ser una cuenta genérica de Gmail u Outlook) en <a href="#/ajustes">Ajustes</a>.</div>`;
  main().innerHTML = `${aviso}<div class="toolbar"><div class="seg">${tabs.map(([k, l]) => `<button type="button" data-t="${k}" class="${ui.correoTab === k ? 'on' : ''}">${l}</button>`).join('')}</div></div><div id="cbody"></div>`;
  $$('[data-t]').forEach(b => b.onclick = () => { ui.correoTab = b.dataset.t; render(); });
  const body = $('#cbody');
  if (ui.correoTab === 'plantillas') {
    body.innerHTML = `<div class="row mb"><button class="btn" data-act="new" data-col="plantillas">+ Nueva plantilla</button></div>
      <h2 class="small muted">Tus plantillas</h2><ul class="list mb" id="list">${db.plantillas.length ? db.plantillas.map(p => itemHTML('plantillas', p, { title: esc(p.nombre), meta: esc(p.asunto), side: '' })).join('') : '<div class="empty">Aún no has creado plantillas propias.</div>'}</ul>
      <h2 class="small muted">Plantillas incluidas (se pueden usar y copiar)</h2><ul class="simple card">${PLANTILLAS_BASE.map(p => `<li><span><span class="t">${esc(p.nombre)}</span><br><span class="m">${esc(p.asunto)}</span></span><button class="btn sm sec" data-act="usar-plantilla" data-id="${p.id}">Usar</button></li>`).join('')}</ul>`;
    return;
  }
  if (ui.correoTab === 'registro') {
    const L = db.comunicaciones.slice().sort((a, b) => cmp(b.fecha, a.fecha) || cmp(b.creado, a.creado));
    body.innerHTML = `<p class="small muted">Registro manual de los mensajes que has enviado desde esta aplicación (la aplicación no puede comprobar el envío real; lo registras tú con «Registrar como enviado»).</p><ul class="list" id="list">${L.length ? L.map(c => itemHTML('comunicaciones', c, { title: esc(c.asunto) + ' ' + demoPill(c), meta: metaJoin([fmtFecha(c.fecha), c.grupo, c.destinatarios != null ? plural(c.destinatarios, 'destinatario', 'destinatarios') : '']), side: '' })).join('') : '<div class="empty">Todavía no hay envíos registrados.</div>'}</ul>`;
    return;
  }
  const c = ui.correo;
  const pl = todasPlantillas().find(p => p.id === c.plantilla) || PLANTILLAS_BASE[0];
  if (c.asunto === null) { c.asunto = pl.asunto; c.cuerpo = pl.cuerpo; }
  const dest = destinatarios(c.grupo);
  body.innerHTML = `<section class="card"><div class="form">
    <label class="fld"><span>Destinatarios</span><select id="c-grupo">${GRUPOS.map(([k, l]) => `<option value="${k}"${c.grupo === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="fld"><span>Plantilla</span><select id="c-pl">${todasPlantillas().map(p => `<option value="${p.id}"${c.plantilla === p.id ? ' selected' : ''}>${esc(p.nombre)}${p.propia ? ' (propia)' : ''}</option>`).join('')}</select></label>
    ${c.grupo === 'manual' ? `<label class="fld full"><span>Direcciones (separadas por comas, espacios o saltos de línea)</span><textarea id="c-manual" rows="2">${esc(c.manual)}</textarea></label>` : ''}
    <label class="fld full"><span>Actividad (para {{actividad}}, {{fecha}}, {{lugar}})</span><select id="c-act"><option value="">— ninguna —</option>${optsAct().map(o => `<option value="${o.v}"${c.actividadId === o.v ? ' selected' : ''}>${esc(o.l)}</option>`).join('')}</select></label>
    <p class="full small" id="c-dest" style="margin:0"><b>${plural(dest.lista.length, 'destinatario con correo', 'destinatarios con correo')}</b>${dest.sinCorreo ? ` · ${plural(dest.sinCorreo, 'sin correo registrado', 'sin correo registrado')}` : ''}</p>
    <label class="fld full"><span>Asunto</span><input id="c-asunto" value="${esc(c.asunto)}"></label>
    <label class="fld full"><span>Mensaje</span><textarea id="c-cuerpo" rows="11">${esc(c.cuerpo)}</textarea></label>
    <p class="full small muted" style="margin:0">Variables: {{nombre}} {{asociacion}} {{anio}} {{cuota}} {{actividad}} {{fecha}} {{lugar}} {{firma}}. En un envío masivo, {{nombre}} se sustituye por «socio/a»; para personalizarlo usa el envío individual.</p>
    <div class="actions" style="justify-content:flex-start">
      <button class="btn" data-act="mail-send" data-prov="${db.settings.proveedor}" id="c-open" ${dest.lista.length ? '' : 'disabled'}>Abrir en ${PROV[db.settings.proveedor]}</button>
      <button class="btn sec" data-act="mail-copy-dest" ${dest.lista.length ? '' : 'disabled'}>Copiar destinatarios</button>
      <button class="btn sec" data-act="mail-copy-msg">Copiar mensaje</button>
      <button class="btn oro" data-act="mail-log" ${dest.lista.length ? '' : 'disabled'}>Registrar como enviado</button></div>
    <details class="full"><summary style="cursor:pointer">Otras formas de abrir y envío individual</summary><div class="row mt">${Object.entries(PROV).map(([k, l]) => `<button class="btn sec sm" data-act="mail-send" data-prov="${k}" ${dest.lista.length ? '' : 'disabled'}>${l}</button>`).join('')}</div>
      ${dest.lista.length ? `<ul class="simple mt">${dest.lista.map((d, i) => `<li><span><span class="t">${esc(d.nombre || d.email)}</span><br><span class="m">${esc(d.email)}</span></span><button class="btn sm sec" data-act="mail-one" data-i="${i}">Enviar a esta persona</button></li>`).join('')}</ul>` : ''}</details>
  </div></section>`;
  const sync = () => { c.asunto = $('#c-asunto').value; c.cuerpo = $('#c-cuerpo').value; };
  $('#c-grupo').onchange = e => { sync(); c.grupo = e.target.value; render(); };
  $('#c-pl').onchange = e => { c.plantilla = e.target.value; const p = todasPlantillas().find(x => x.id === c.plantilla); c.asunto = p.asunto; c.cuerpo = p.cuerpo; render(); };
  $('#c-act').onchange = e => { sync(); c.actividadId = e.target.value; render(); };
  if ($('#c-manual')) $('#c-manual').oninput = e => { c.manual = e.target.value; const d = destinatarios('manual'); $('#c-dest').innerHTML = `<b>${plural(d.lista.length, 'destinatario con correo', 'destinatarios con correo')}</b>`; $$('#c-open,[data-act=mail-copy-dest],[data-act=mail-log]').forEach(b => b.disabled = !d.lista.length); };
  $('#c-asunto').oninput = sync; $('#c-cuerpo').oninput = sync;
};
function datosCorreo(individual) {
  const c = ui.correo; if ($('#c-asunto')) { c.asunto = $('#c-asunto').value; c.cuerpo = $('#c-cuerpo').value; }
  const dest = destinatarios(c.grupo).lista;
  const ctx = ctxCorreo(individual ? individual.nombre : '');
  const subject = rellenar(c.asunto, ctx), body = rellenar(c.cuerpo, ctx);
  return individual ? { to: individual.email, subject, body } : { to: db.settings.email || '', bcc: dest.map(d => d.email).join(','), subject, body };
}

/* ---- Ajustes ---- */
let promptInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; if (route() === 'ajustes') render(); });
async function reducirLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}
views.ajustes = () => {
  const S = db.settings, anios = [S.anio - 1, S.anio, S.anio + 1];
  const usados = new Set(db.socios.map(s => s.tipo));
  main().innerHTML = `<form class="card" id="set" autocomplete="off"><h2>Datos de la asociación</h2><div class="form">
    <label class="fld"><span>Nombre de la asociación *</span><input name="nombre" required value="${esc(S.nombre)}"></label>
    <label class="fld"><span>CIF</span><input name="cif" value="${esc(S.cif)}"></label>
    <label class="fld full"><span>Dirección</span><input name="direccion" value="${esc(S.direccion)}"></label>
    <label class="fld"><span>Teléfono</span><input name="telefono" type="tel" value="${esc(S.telefono)}"></label>
    <label class="fld"><span>Web</span><input name="web" type="url" value="${esc(S.web)}"></label>
    <label class="fld"><span>Cuota anual general (€)</span><input name="cuota" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(S.cuota)}"></label>
    <label class="fld"><span>Año en curso</span><input name="anio" type="number" step="1" min="2000" max="2100" value="${esc(S.anio)}"></label>
    <label class="fld full"><span>Instrucciones de pago (aparecen en los recordatorios: IBAN, Bizum…)</span><input name="pago" value="${esc(S.pago)}"></label>
    <label class="fld chk full"><input type="checkbox" name="cuotaAuto" ${S.cuotaAuto ? 'checked' : ''}><span>Al marcar una cuota como pagada, anotar el ingreso en Contabilidad por defecto</span></label></div>
  <h2 class="mt2">Correo de la asociación</h2><p class="small muted">Sirve para los envíos del módulo Correo. Ahora puede ser una cuenta genérica; cuando tengáis dominio propio solo hay que cambiar estos campos.</p><div class="form">
    <label class="fld"><span>Correo de la asociación / remitente</span><input name="email" type="email" autocapitalize="off" value="${esc(S.email)}" placeholder="tuasociacion@gmail.com"></label>
    <label class="fld"><span>Nombre del remitente</span><input name="remitente" value="${esc(S.remitente)}"></label>
    <label class="fld"><span>Proveedor de la cuenta</span><select name="proveedor">${Object.entries(PROV).map(([k, l]) => `<option value="${k}"${S.proveedor === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="fld full"><span>Firma (si se deja vacía se genera con el nombre y el correo)</span><textarea name="firma" rows="3">${esc(S.firma)}</textarea></label></div>
  <h2 class="mt2">Tipos de socio y cuotas</h2><p class="small muted">Deja la cuota vacía para usar la cuota general. «Exento» no genera cuota.</p>
  <div class="scroll-x"><table class="tbl tipos"><tr><th>Tipo</th><th>Cuota propia (€)</th><th>Exento</th><th></th></tr>${S.tipos.map((t, i) => `<tr><td>${esc(t.nombre)}</td><td><input type="number" step="0.01" min="0" name="tc${i}" value="${esc(t.cuota)}" aria-label="Cuota de ${esc(t.nombre)}"></td><td><input type="checkbox" name="te${i}" ${t.exento ? 'checked' : ''} aria-label="Exento ${esc(t.nombre)}"></td><td>${usados.has(t.nombre) ? '<span class="small muted">en uso</span>' : `<button type="button" class="btn sm sec danger" data-act="tipo-del" data-i="${i}">Quitar</button>`}</td></tr>`).join('')}</table></div>
  <div class="actions"><button type="button" class="btn sec" data-act="tipo-add">+ Añadir tipo de socio</button><span class="sp"></span><button class="btn" id="set-save">Guardar ajustes</button></div></form>

  <section class="card mt"><h2>Logotipo</h2><div class="row">${S.logo ? `<img class="logo-prev" src="${esc(S.logo)}" alt="Logotipo actual">` : '<img class="logo-prev" src="brand/logo-violon.png" alt="Logotipo oficial por defecto"> <span class="muted">Logotipo oficial (puedes sustituirlo)</span>'}
    <label class="btn sec sm" style="cursor:pointer">Elegir imagen<input type="file" id="logo-file" accept="image/*" hidden></label>${S.logo ? '<button class="btn sec sm danger" data-act="logo-del">Quitar</button>' : ''}</div></section>

  <section class="card mt"><h2>Copia de seguridad y datos</h2>
    <p class="small muted">Tus datos se guardan en este dispositivo. ${db.meta.ultimaCopia ? 'Última copia: ' + new Date(db.meta.ultimaCopia).toLocaleString('es-ES') + '.' : 'Aún no has exportado ninguna copia.'}</p>
    <div class="row"><button class="btn" data-act="export" id="btn-export">Exportar copia (JSON)</button>
    <label class="btn sec" style="cursor:pointer">Importar copia<input type="file" id="import-file" accept="application/json,.json" hidden></label>
    <button class="btn sec" data-act="csv-socios">CSV de socios</button><button class="btn sec" data-act="csv-mov">CSV de movimientos</button></div>
    <hr class="sep"><h2 style="font-size:1rem">Datos de demostración</h2>
    <p class="small muted">Rellena la aplicación con registros <b>ficticios</b> (marcados con «DEMO») solo para ver cómo funciona. Puedes quitarlos después sin afectar a tus datos reales.</p>
    <div class="row"><button class="btn sec" data-act="demo-load" id="btn-demo">Cargar datos de demostración (ficticios)</button>${hayDemo() ? '<button class="btn sec danger" data-act="demo-del" id="btn-demo-del">Quitar datos de demostración</button>' : ''}</div>
    <hr class="sep"><button class="btn danger sec" data-act="wipe" id="btn-wipe">Borrar todos los datos de este dispositivo…</button></section>

  <section class="card mt"><h2>Instalar en el dispositivo</h2>
    ${promptInstalar ? '<button class="btn mb" data-act="instalar">Instalar aplicación</button>' : ''}
    <p class="small"><b>iPhone / iPad:</b> abre esta página en <b>Safari</b> → botón Compartir → «Añadir a pantalla de inicio». <b>Ordenador (Chrome/Edge):</b> icono de instalar en la barra de direcciones.</p>
    <p class="small muted">Importante: en iPhone/iPad la app instalada tiene su <u>propio almacenamiento</u>, separado del de Safari. Instálala primero y usa los datos desde la app instalada, o pasa los datos con Exportar/Importar copia. Los datos no se sincronizan entre dispositivos: usa la copia JSON para llevarlos de uno a otro.</p></section>
  <p class="small muted" style="text-align:center;margin-top:1.2rem">Música y Patrimonio · Gestión ${APP_VERSION}</p>`;
  $('#set').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements;
    S.nombre = f.nombre.value.trim() || 'Música y Patrimonio'; S.cif = f.cif.value.trim(); S.direccion = f.direccion.value.trim(); S.telefono = f.telefono.value.trim(); S.web = f.web.value.trim();
    S.cuota = r2(num(f.cuota.value)); S.anio = parseInt(f.anio.value) || S.anio; S.pago = f.pago.value.trim(); S.cuotaAuto = f.cuotaAuto.checked;
    S.email = f.email.value.trim(); S.remitente = f.remitente.value.trim() || S.nombre; S.proveedor = f.proveedor.value; S.firma = f.firma.value.trim();
    S.tipos.forEach((t, i) => { t.cuota = f['tc' + i].value === '' ? '' : r2(num(f['tc' + i].value)); t.exento = f['te' + i].checked; });
    ui.cuotasAnio = null; save(); toast('Ajustes guardados'); render();
  });
  $('#logo-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { S.logo = await reducirLogo(f); save(); toast('Logotipo actualizado'); render(); } catch { toast('No se pudo leer la imagen', 'err'); } };
  $('#import-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importarJSON(f); };
};

/* ============ Acciones (delegación de eventos) ============ */
async function copiar(texto, ok) {
  try { await navigator.clipboard.writeText(texto); toast(ok); }
  catch { const t = document.createElement('textarea'); t.value = texto; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast(ok); } catch { toast('No se pudo copiar', 'err'); } t.remove(); }
}
function menuMas() {
  const r = route();
  openModal(`<h2>Más secciones</h2><div class="sheet-links">${NAV.filter(n => !TAB_PRINCIPAL.includes(n[0])).map(([k, l]) => `<a href="#/${k}" class="${k === r ? 'on' : ''}" data-close>${ico(k)}<span>${esc(l)}</span></a>`).join('')}</div>`, { label: 'Más secciones', cls: 'narrow', focus: false });
}
const actions = {
  new: t => openForm(t.dataset.col),
  edit: t => { const li = t.closest('[data-id]'); openForm(li.dataset.col, li.dataset.id); },
  del: async t => { const li = t.closest('[data-id]'); if (await doDelete(li.dataset.col, li.dataset.id)) render(); },
  mas: menuMas,
  export: exportarJSON,
  'csv-socios': async () => { if (await guardarArchivo(`socios-${hoy()}.csv`, csvSocios(), 'text/csv;charset=utf-8')) toast('CSV de socios exportado'); },
  'csv-mov': async () => { if (await guardarArchivo(`movimientos-${hoy()}.csv`, csvMovs(), 'text/csv;charset=utf-8')) toast('CSV de movimientos exportado'); },
  recordar: () => abrirRecordatorio(ui.cuotasAnio || db.settings.anio),
  cobro: t => abrirCobro(t.closest('[data-id]').dataset.id, ui.cuotasAnio),
  'cobro-edit': t => abrirCobro(t.closest('[data-id]').dataset.id, ui.cuotasAnio),
  'cobro-del': t => desmarcarCobro(t.closest('[data-id]').dataset.id, ui.cuotasAnio),
  'mail-send': t => { const d = datosCorreo(); if (!d.bcc) return toast('No hay destinatarios con correo', 'err'); abrirCorreo(t.dataset.prov, d); },
  'mail-one': t => { const x = destinatarios(ui.correo.grupo).lista[+t.dataset.i]; if (x) abrirCorreo(db.settings.proveedor, datosCorreo(x)); },
  'mail-copy-dest': () => copiar(destinatarios(ui.correo.grupo).lista.map(d => d.email).join(', '), 'Destinatarios copiados'),
  'mail-copy-msg': () => { const d = datosCorreo(); copiar(`Asunto: ${d.subject}\n\n${d.body}`, 'Mensaje copiado'); },
  'mail-log': () => {
    const d = datosCorreo(), g = GRUPOS.find(x => x[0] === ui.correo.grupo)[1];
    addRec('comunicaciones', { fecha: hoy(), asunto: d.subject, grupo: g, destinatarios: destinatarios(ui.correo.grupo).lista.length, cuerpo: d.body });
    toast('Envío registrado'); },
  'usar-plantilla': t => { const p = PLANTILLAS_BASE.find(x => x.id === t.dataset.id); ui.correo.plantilla = p.id; ui.correo.asunto = p.asunto; ui.correo.cuerpo = p.cuerpo; ui.correoTab = 'redactar'; render(); },
  'tipo-add': () => {
    const m = openModal(`<h2>Nuevo tipo de socio</h2><form class="form" id="form"><label class="fld full"><span>Nombre *</span><input name="n" required></label><label class="fld"><span>Cuota propia (€, opcional)</span><input name="c" type="number" step="0.01" min="0" inputmode="decimal"></label><label class="fld chk"><input type="checkbox" name="e"><span>Exento de cuota</span></label><div class="actions"><button type="button" class="btn sec" id="f-cancel">Cancelar</button><button class="btn">Añadir</button></div></form>`, { cls: 'narrow' });
    $('#f-cancel', m).onclick = closeModal;
    $('#form', m).onsubmit = e => { e.preventDefault(); const f = e.target.elements, n = f.n.value.trim(); if (!n) return;
      if (tiposNombres().some(x => x.toLowerCase() === n.toLowerCase())) return toast('Ya existe ese tipo', 'err');
      db.settings.tipos.push({ nombre: n, cuota: f.c.value === '' ? '' : r2(num(f.c.value)), exento: f.e.checked }); save(); closeModal(); render(); };
  },
  'tipo-del': async t => { const i = +t.dataset.i, tp = db.settings.tipos[i]; if (db.settings.tipos.length <= 1) return toast('Debe quedar al menos un tipo', 'err');
    if (await confirmar(`Se quitará el tipo de socio «${tp.nombre}».`, 'Quitar')) { db.settings.tipos.splice(i, 1); save(); render(); } },
  'logo-del': () => { db.settings.logo = ''; save(); render(); },
  'demo-load': async () => { if (hasData() && !await confirmar('Se añadirán registros ficticios (DEMO) a los datos actuales. Podrás quitarlos después.', 'Cargar demostración', false)) return; cargarDemo(); },
  'demo-del': quitarDemo,
  wipe: async () => {
    if (!await confirmar('Se borrarán TODOS los datos de este dispositivo (socios, cuotas, contabilidad, actas…) y los ajustes. Te recomendamos exportar antes una copia.', 'Borrar todo')) return;
    if (!await confirmar('Última confirmación: esta acción no se puede deshacer.', 'Sí, borrar todo')) return;
    db = defaults(); save(); toast('Todos los datos se han borrado'); location.hash = '#/panel'; render();
  },
  instalar: async () => { if (promptInstalar) { promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; render(); } }
};
document.addEventListener('click', e => {
  const ov = e.target.closest('[data-ov]');
  if (ov && e.target === ov) return closeModal();
  if (e.target.closest('[data-close]')) { setTimeout(closeModal, 0); return; }
  if (e.target.closest('a[href]')) return;
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const fn = actions[t.dataset.act]; if (fn) { render.keep = true; fn(t); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.item-main[role=button]')) { e.preventDefault(); e.target.click(); }
});

/* ============ Inicio ============ */
load();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !esAppNativa()) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {}));
}
