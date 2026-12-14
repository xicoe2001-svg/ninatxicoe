// ===== CLOUDINARY =====
const CLOUDINARY_CLOUD = 'denmnzuyh';
const CLOUDINARY_PRESET = 'ninatxicoe';

async function uploadFoto(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_PRESET);
  formData.append('folder', 'ninatxicoe');

  const resp = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, {
    method: 'POST',
    body: formData
  });
  const data = await resp.json();
  if (data.secure_url) return data.secure_url;
  throw new Error('Upload failed');
}

// ===== HELPERS =====
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

// Visor de foto a pantalla completa
function abrirFoto(url) {
  const old = document.getElementById('foto-viewer');
  if (old) old.remove();
  const v = document.createElement('div');
  v.id = 'foto-viewer';
  v.innerHTML = `<button class="foto-viewer-close">✕</button><img src="${url}" alt="foto">`;
  v.addEventListener('click', () => v.remove());
  document.body.appendChild(v);
}

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  document.body.style.overflow = '';
}

function handleModalOverlayClick(e, id) {
  if (e.target === e.currentTarget) closeModal(id);
}

// ===== TABS =====
let currentTab = 'mapa';

function switchTab(tab) {
  document.querySelector(`#tab-${currentTab}`)?.classList.remove('active');
  document.querySelector(`.nav-item[data-tab="${currentTab}"]`)?.classList.remove('active');
  currentTab = tab;
  document.querySelector(`#tab-${tab}`)?.classList.add('active');
  document.querySelector(`.nav-item[data-tab="${tab}"]`)?.classList.add('active');
  if (tab === 'mapa') invalidateMapSize();
}

// ===== THEME =====
function loadTheme() {
  const saved = localStorage.getItem('ninatxicoe_theme') || 'clara';
  const accent = localStorage.getItem('ninatxicoe_accent');
  applyTheme(saved);
  if (accent) applyCSSAccent(accent);
  document.querySelectorAll('.theme-swatch').forEach(s => {
    s.classList.toggle('active', s.dataset.theme === saved);
  });
}

function setTheme(name) {
  applyTheme(name);
  localStorage.setItem('ninatxicoe_theme', name);
  localStorage.removeItem('ninatxicoe_accent');
  document.documentElement.style.removeProperty('--accent');
  document.documentElement.style.removeProperty('--accent-rgb');
  document.querySelectorAll('.theme-swatch').forEach(s => {
    s.classList.toggle('active', s.dataset.theme === name);
  });
}

function applyTheme(name) {
  if (name === 'clara') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', name);
}

// ===== STARS BACKGROUND (canvas — muchas estrellas, cero tirones) =====
const STAR_IMG_SRCS = [
  'assets/st_a.webp',
  'assets/st_b.webp',
  'assets/st_c.webp',
  'assets/st_sparkle.webp',
  'assets/st_sparkle_lila.webp'
];

function initStarsBg() {
  const host = document.getElementById('stars-bg');
  if (!host) return;

  // Crear canvas dentro del contenedor
  let canvas = document.getElementById('stars-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'stars-canvas';
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    host.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d');

  // Cargar imágenes
  const imgs = STAR_IMG_SRCS.map(src => { const i = new Image(); i.src = src; return i; });

  let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  // Cantidad según pantalla
  const isPhone = W < 600;
  const COUNT = isPhone ? 90 : 140;

  // Crear partículas con tamaños/velocidades/opacidades muy irregulares
  const stars = [];
  for (let i = 0; i < COUNT; i++) {
    // distribución de tamaño sesgada: muchas pequeñas, pocas grandes
    const r = Math.random();
    let size;
    if (r < 0.55) size = 6 + Math.random() * 8;        // pequeñas
    else if (r < 0.85) size = 14 + Math.random() * 12;  // medianas
    else size = 26 + Math.random() * 20;                // grandes
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      size,
      img: (Math.random() * imgs.length) | 0,
      // deriva suave independiente en x e y
      vx: (Math.random() - 0.5) * 0.12,
      vy: -(0.08 + Math.random() * 0.22),  // suben despacio
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.004,
      baseOp: 0.25 + Math.random() * 0.6,
      twk: Math.random() * Math.PI * 2,        // fase de parpadeo
      twkSpeed: 0.006 + Math.random() * 0.016, // velocidad de parpadeo
      sway: Math.random() * Math.PI * 2,       // balanceo horizontal
      swaySpeed: 0.004 + Math.random() * 0.01,
      swayAmp: 0.1 + Math.random() * 0.3
    });
  }

  let running = true;
  let lastT = performance.now();

  function frame(now) {
    if (!running) return;
    const dt = Math.min(now - lastT, 50) / 16.67; // normalizado a 60fps
    lastT = now;
    ctx.clearRect(0, 0, W, H);

    for (const s of stars) {
      s.twk += s.twkSpeed * dt;
      s.sway += s.swaySpeed * dt;
      s.rot += s.vrot * dt;
      s.x += (s.vx + Math.sin(s.sway) * s.swayAmp) * dt;
      s.y += s.vy * dt;

      // reaparecer por abajo cuando salen por arriba
      if (s.y < -s.size) { s.y = H + s.size; s.x = Math.random() * W; }
      if (s.x < -s.size) s.x = W + s.size;
      if (s.x > W + s.size) s.x = -s.size;

      const op = s.baseOp * (0.55 + 0.45 * Math.sin(s.twk));
      const img = imgs[s.img];
      if (!img.complete || img.naturalWidth === 0) continue;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, op));
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.drawImage(img, -s.size / 2, -s.size / 2, s.size, s.size);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Pausar cuando la pestaña no está visible (ahorra batería)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; }
    else if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); }
  });

  // Redimensionar
  let rzT;
  window.addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(resize, 200);
  });
}

function setCustomAccent(val) {
  applyCSSAccent(val);
  document.getElementById('custom-accent-hex').textContent = val;
  localStorage.setItem('ninatxicoe_accent', val);
}

function applyCSSAccent(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return;
  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--accent-rgb', `${rgb.r},${rgb.g},${rgb.b}`);
}

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? { r: parseInt(r[1],16), g: parseInt(r[2],16), b: parseInt(r[3],16) } : null;
}

function openThemePanel() {
  document.getElementById('theme-panel').classList.remove('hidden');
  document.getElementById('panel-overlay').classList.remove('hidden');
}
function closeThemePanel() {
  document.getElementById('theme-panel').classList.add('hidden');
  document.getElementById('panel-overlay').classList.add('hidden');
}

// ===== LUGARES =====
let lugaresData = {};

const TIPO_CONFIG = {
  ruta:        { emoji: '🏔️', label: 'Ruta',        listId: 'rutas-list' },
  restaurante: { emoji: '🍴', label: 'Restaurante', listId: 'restaurantes-list' },
  plan:        { emoji: '🎯', label: 'Plan',         listId: 'planes-list' }
};

function listenLugares() {
  db.collection('lugares').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    lugaresData = {};
    snapshot.forEach(doc => { lugaresData[doc.id] = { id: doc.id, ...doc.data() }; });
    renderAllLugares();
  }, err => console.warn('Lugares error:', err));
}

function renderAllLugares() {
  ['ruta','restaurante','plan'].forEach(tipo => {
    const items = Object.values(lugaresData).filter(l => l.tipo === tipo);
    renderLugarList(tipo, items);
  });
}

function renderLugarList(tipo, items) {
  const cfg = TIPO_CONFIG[tipo];
  const el = document.getElementById(cfg.listId);
  if (!el) return;

  if (!items.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">${cfg.emoji}</div><p>Todavía no hay ${cfg.label.toLowerCase()}s</p></div>`;
    return;
  }

  // Pendientes primero, completados al fondo
  items.sort((a, b) => (a.completado ? 1 : 0) - (b.completado ? 1 : 0));

  el.innerHTML = items.map(l => {
    const completadoCls = l.completado ? 'completado' : '';
    const nombreCls = l.completado ? 'item-nombre tachado' : 'item-nombre';
    const checkCls = l.completado ? 'btn-check checked' : 'btn-check';
    const mapsLink = l.maps_url
      ? `<a class="maps-link" href="${escHtml(l.maps_url)}" target="_blank">📍 Abrir en Maps</a>`
      : '';
    const resenaBtn = l.completado
      ? `<button class="icon-btn ${l.resena || l.foto_url ? 'active' : ''}" title="Reseña" onclick="openResenaModal('${l.id}')"><img src="assets/resena.webp" alt="reseña"></button>`
      : '';
    const resenaPreview = l.resena
      ? `<div class="item-resena-preview">"${escHtml(l.resena.substring(0,120))}${l.resena.length > 120 ? '…' : ''}"</div>`
      : '';
    const fotoPreview = l.foto_url
      ? `<div class="item-foto-preview"><img src="${escHtml(l.foto_url)}" loading="lazy" alt="foto"></div>`
      : '';

    const tallCls = l.foto_url ? 'tall' : '';
    return `
      <div class="item-card ${completadoCls} ${tallCls}">
        <div class="item-card-top">
          <div class="item-card-info">
            <div class="${nombreCls}">${escHtml(l.nombre)}</div>
            ${l.ubicacion ? `<div class="item-sub">${escHtml(l.ubicacion)}</div>` : ''}
            ${mapsLink}
          </div>
          <div class="item-actions">
            <button class="${checkCls}" title="${l.completado ? 'Marcar pendiente' : 'Marcar completado'}" onclick="toggleCompletado('${l.id}',${!l.completado})"><img src="assets/check.webp" alt="✓"></button>
            ${resenaBtn}
            <button class="icon-btn" title="Editar" onclick="editLugar('${l.id}')"><img src="assets/edit.webp" alt="editar"></button>
            <button class="icon-btn danger" title="Eliminar" onclick="deleteLugar('${l.id}')"><img src="assets/delete.webp" alt="eliminar"></button>
          </div>
        </div>
        ${resenaPreview}
        ${fotoPreview}
      </div>
    `;
  }).join('');
}

function openLugarModal(tipo) {
  document.getElementById('lugar-tipo-input').value = tipo;
  document.getElementById('lugar-edit-id').value = '';
  document.getElementById('lugar-modal-title').textContent = `Añadir ${TIPO_CONFIG[tipo].label}`;
  document.getElementById('lugar-nombre').value = '';
  document.getElementById('lugar-ubicacion').value = '';
  document.getElementById('lugar-maps-url').value = '';
  document.getElementById('lugar-notas').value = '';
  openModal('lugar-modal');
}

async function editLugar(id) {
  const l = lugaresData[id];
  if (!l) return;
  document.getElementById('lugar-tipo-input').value = l.tipo;
  document.getElementById('lugar-edit-id').value = id;
  document.getElementById('lugar-modal-title').textContent = `Editar ${TIPO_CONFIG[l.tipo].label}`;
  document.getElementById('lugar-nombre').value = l.nombre || '';
  document.getElementById('lugar-ubicacion').value = l.ubicacion || '';
  document.getElementById('lugar-maps-url').value = l.maps_url || '';
  document.getElementById('lugar-notas').value = l.notas || '';
  openModal('lugar-modal');
}

async function saveLugar() {
  const nombre    = document.getElementById('lugar-nombre').value.trim();
  const ubicacion = document.getElementById('lugar-ubicacion').value.trim();
  if (!nombre)    { alert('El nombre es obligatorio'); return; }
  if (!ubicacion) { alert('La ubicación es obligatoria'); return; }

  const tipo   = document.getElementById('lugar-tipo-input').value;
  const editId = document.getElementById('lugar-edit-id').value;

  const data = {
    nombre, tipo, ubicacion,
    maps_url: document.getElementById('lugar-maps-url').value.trim(),
    notas:    document.getElementById('lugar-notas').value.trim(),
    lat: null, lng: null,
  };

  let docRef;
  if (editId) {
    await db.collection('lugares').doc(editId).update(data);
    docRef = db.collection('lugares').doc(editId);
  } else {
    data.completado = false;
    data.resena     = '';
    data.foto_url   = '';
    data.createdAt  = firebase.firestore.FieldValue.serverTimestamp();
    docRef = await db.collection('lugares').add(data);
  }

  closeModal('lugar-modal');
  geocode(ubicacion).then(coords => {
    if (coords) docRef.update({ lat: coords.lat, lng: coords.lng });
  });
}

async function toggleCompletado(id, value) {
  await db.collection('lugares').doc(id).update({ completado: value });
  if (value) {
    const lugar = lugaresData[id];
    if (lugar) {
      const tipo = lugar.tipo;
      const celebType = tipo === 'restaurante' ? 'restaurante' : tipo === 'ruta' ? 'ruta' : 'plan';
      showCelebration(celebType, lugar.nombre);
    }
  }
}

async function deleteLugar(id) {
  if (!confirm('¿Eliminar este lugar?')) return;
  await db.collection('lugares').doc(id).delete();
}

// Reseña con foto real
function openResenaModal(id) {
  const l = lugaresData[id];
  if (!l) return;
  document.getElementById('resena-lugar-id').value = id;
  document.getElementById('resena-texto').value = l.resena || '';
  document.getElementById('resena-foto-preview-img').src = l.foto_url || '';
  document.getElementById('resena-foto-preview').style.display = l.foto_url ? 'block' : 'none';
  document.getElementById('resena-foto-input').value = '';
  openModal('resena-modal');
}

async function saveResena() {
  const id      = document.getElementById('resena-lugar-id').value;
  const texto   = document.getElementById('resena-texto').value.trim();
  const fileInput = document.getElementById('resena-foto-input');
  const btn     = document.querySelector('#resena-modal .btn-primary');

  btn.disabled = true; btn.textContent = 'Guardando…';

  let foto_url = lugaresData[id]?.foto_url || '';

  if (fileInput.files && fileInput.files[0]) {
    try {
      btn.textContent = 'Subiendo foto…';
      foto_url = await uploadFoto(fileInput.files[0]);
    } catch(e) {
      alert('Error subiendo la foto, inténtalo de nuevo');
      btn.disabled = false; btn.textContent = 'Guardar';
      return;
    }
  }

  await db.collection('lugares').doc(id).update({ resena: texto, foto_url });
  closeModal('resena-modal');
  btn.disabled = false; btn.textContent = 'Guardar';
}

// ===== PELÍCULAS =====
let pelisData = {};

function listenPelis() {
  db.collection('pelis').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    pelisData = {};
    snapshot.forEach(doc => { pelisData[doc.id] = { id: doc.id, ...doc.data() }; });
    renderPelis();
  }, err => console.warn('Pelis error:', err));
}

function renderPelis() {
  const vistas     = Object.values(pelisData).filter(p => p.vista);
  const pendientes = Object.values(pelisData).filter(p => !p.vista);
  renderPelisList('pelis-pendientes-list', pendientes, false);
  renderPelisList('pelis-vistas-list', vistas, true);
  document.getElementById('pelis-pendientes').style.display = pendientes.length ? '' : 'none';
  document.getElementById('pelis-vistas').style.display = vistas.length ? '' : 'none';
}

function renderPelisList(containerId, pelis, vistas) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!pelis.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">🎬</div><p>${vistas ? 'Nada visto aún' : 'Lista vacía'}</p></div>`;
    return;
  }
  el.innerHTML = pelis.map(p => {
    const stars = p.puntuacion
      ? `<div class="peli-card-puntuacion"><div class="stars-display">${starsHtml(p.puntuacion)}</div></div>`
      : '';
    const resena = p.resena
      ? `<div class="item-resena-preview">"${escHtml(p.resena.substring(0,120))}${p.resena.length > 120 ? '…' : ''}"</div>`
      : '';
    return `
      <div class="item-card ${p.vista ? 'completado' : ''}">
        <div class="item-card-top">
          <div class="item-card-info">
            <div class="item-nombre ${p.vista ? 'tachado' : ''}">${escHtml(p.titulo)}</div>
            ${stars}
          </div>
          <div class="item-actions">
            <button class="btn-check ${p.vista ? 'checked' : ''}" title="${p.vista ? 'Marcar por ver' : 'Marcar como vista'}" onclick="togglePeliVistaDB('${p.id}',${!p.vista})"><img src="assets/${p.vista ? 'undo' : 'check'}.webp" alt=""></button>
            <button class="icon-btn ${p.resena ? 'active' : ''}" title="Editar" onclick="editPeli('${p.id}')"><img src="assets/edit.webp" alt="editar"></button>
            <button class="icon-btn danger" title="Eliminar" onclick="deletePeli('${p.id}')"><img src="assets/delete.webp" alt="eliminar"></button>
          </div>
        </div>
        ${resena}
      </div>
    `;
  }).join('');
}

function starsHtml(n) {
  let h = '';
  for (let i = 1; i <= 5; i++) h += `<img class="star-rate" src="assets/star_${i <= n ? 'full' : 'empty'}.webp" alt="">`;
  return h;
}

function openPeliModal() {
  document.getElementById('peli-edit-id').value = '';
  document.getElementById('peli-modal-title').textContent = 'Añadir Película';
  document.getElementById('peli-titulo').value = '';
  document.getElementById('peli-vista-toggle').checked = false;
  document.getElementById('peli-puntuacion').value = '0';
  document.getElementById('peli-resena').value = '';
  document.getElementById('peli-vista-fields').classList.add('hidden');
  resetStars();
  openModal('peli-modal');
}

async function editPeli(id) {
  const p = pelisData[id];
  if (!p) return;
  document.getElementById('peli-edit-id').value = id;
  document.getElementById('peli-modal-title').textContent = 'Editar Película';
  document.getElementById('peli-titulo').value = p.titulo || '';
  document.getElementById('peli-vista-toggle').checked = !!p.vista;
  document.getElementById('peli-puntuacion').value = p.puntuacion || 0;
  document.getElementById('peli-resena').value = p.resena || '';
  document.getElementById('peli-vista-fields').classList.toggle('hidden', !p.vista);
  setStars(p.puntuacion || 0);
  openModal('peli-modal');
}

function togglePeliVistaModal() {
  const checked = document.getElementById('peli-vista-toggle').checked;
  document.getElementById('peli-vista-fields').classList.toggle('hidden', !checked);
}

async function togglePeliVistaDB(id, value) {
  await db.collection('pelis').doc(id).update({ vista: value });
  if (value) {
    const peli = pelisData[id];
    showCelebration('peli', peli ? peli.titulo : '');
  }
}

async function savePeli() {
  const titulo = document.getElementById('peli-titulo').value.trim();
  if (!titulo) { alert('El título es obligatorio'); return; }
  const editId = document.getElementById('peli-edit-id').value;
  const vista  = document.getElementById('peli-vista-toggle').checked;
  const punt   = parseInt(document.getElementById('peli-puntuacion').value) || 0;
  const resena = document.getElementById('peli-resena').value.trim();
  const btn    = document.querySelector('#peli-modal .btn-primary');
  btn.disabled = true; btn.textContent = 'Guardando…';
  const data = { titulo, vista, puntuacion: punt, resena };
  if (editId) {
    await db.collection('pelis').doc(editId).update(data);
  } else {
    data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
    await db.collection('pelis').add(data);
  }
  closeModal('peli-modal');
  btn.disabled = false; btn.textContent = 'Guardar';
}

async function deletePeli(id) {
  if (!confirm('¿Eliminar esta película?')) return;
  await db.collection('pelis').doc(id).delete();
}

function initStars() {
  const stars = document.querySelectorAll('#stars-input .star');
  stars.forEach(star => {
    star.addEventListener('click', () => {
      const val = parseInt(star.dataset.val);
      document.getElementById('peli-puntuacion').value = val;
      setStars(val);
    });
    star.addEventListener('mouseenter', () => hoverStars(parseInt(star.dataset.val)));
    star.addEventListener('mouseleave', () => setStars(parseInt(document.getElementById('peli-puntuacion').value)));
  });
}

function setStars(n) {
  document.querySelectorAll('#stars-input .star').forEach(s => {
    const on = parseInt(s.dataset.val) <= n;
    s.classList.toggle('active', on);
    const img = s.querySelector('img');
    if (img) img.src = on ? 'assets/star_full.webp' : 'assets/star_empty.webp';
  });
}
function hoverStars(n) { setStars(n); }
function resetStars() { setStars(0); }

// ===== HIDE LOADING =====
function hideLoading() {
  const ls = document.getElementById('loading-screen');
  if (!ls || ls.style.display === 'none') return;
  ls.classList.add('fade-out');
  setTimeout(() => { ls.style.display = 'none'; }, 700);
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(hideLoading, 3000);
  try { loadTheme(); } catch(e) { console.warn(e); }
  try { initStarsBg(); } catch(e) { console.warn(e); }

  // Delay map init — iOS needs layout to be painted first
  setTimeout(() => {
    try { initMap(); } catch(e) { console.warn(e); }
  }, 200);

  try { listenLugares(); }  catch(e) { console.warn(e); }
  try { listenPelis(); }    catch(e) { console.warn(e); }
  try { listenViajes(); }   catch(e) { console.warn(e); }
  try { initStars(); }      catch(e) { console.warn(e); }
  try { document.getElementById('peli-vista-toggle').addEventListener('change', togglePeliVistaModal); } catch(e) {}

  // Preview foto en reseña
  try {
    document.getElementById('resena-foto-input').addEventListener('change', function() {
      const file = this.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => {
        document.getElementById('resena-foto-preview-img').src = e.target.result;
        document.getElementById('resena-foto-preview').style.display = 'block';
      };
      reader.readAsDataURL(file);
    });
  } catch(e) {}

  // Fotos del diario — subida múltiple instantánea
  try {
    document.getElementById('dia-foto-input').addEventListener('change', function() {
      onDiaFotosSeleccionadas(this.files);
    });
  } catch(e) {}

  setTimeout(hideLoading, 1400);
});
