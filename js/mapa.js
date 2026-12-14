// ===== MAPA =====
let map = null;
let mapMarkers = {};
let mapInitialized = false;

const TIPO_IMG = {
  ruta:        'assets/pin_rutas.webp',
  restaurante: 'assets/pin_restaurantes.webp',
  plan:        'assets/pin_planes.webp',
  viaje:       'assets/pin_viajes.webp'
};

function initMap() {
  if (mapInitialized) return;

  const mapEl = document.getElementById('map');
  if (!mapEl) return;

  // Height handled by CSS calc(), just ensure block display
  mapEl.style.display = 'block';

  map = L.map('map', {
    center: [40.4168, -3.7038],
    zoom: 5,
    zoomControl: false,
    tap: true,
    tapTolerance: 15,
    bounceAtZoomLimits: false
  });

  // Mapa base OSM con clase para aplicar filtro pastel/mate vía CSS
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
    maxZoom: 19,
    detectRetina: true,
    className: 'mapa-pastel'
  }).addTo(map);

  L.control.zoom({ position: 'topright' }).addTo(map);

  mapInitialized = true;
  listenMapPins();

  setTimeout(() => map.invalidateSize(), 100);
  setTimeout(() => map.invalidateSize(), 500);
  setTimeout(() => map.invalidateSize(), 1200);
}

function createPinIcon(tipo, completado) {
  const img = TIPO_IMG[tipo] || TIPO_IMG.plan;
  const cls = completado ? 'map-pin-img completado' : 'map-pin-img';
  return L.divIcon({
    html: `<div class="${cls}"><img src="${img}" alt=""></div>`,
    className: '',
    iconSize: [46, 46],
    iconAnchor: [23, 23],
    popupAnchor: [0, -26]
  });
}

function createViajeCompletadoIcon() {
  return L.divIcon({
    html: `<div class="map-pin-img completado"><img src="assets/pin_viajes.webp" alt=""></div>`,
    className: '',
    iconSize: [46, 46],
    iconAnchor: [23, 23],
    popupAnchor: [0, -26]
  });
}

function listenMapPins() {
  db.collection('lugares').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(change => {
      const id = change.doc.id;
      const d = change.doc.data();
      if (change.type === 'removed') {
        if (mapMarkers[id]) { map.removeLayer(mapMarkers[id]); delete mapMarkers[id]; }
        return;
      }
      if (!d.lat || !d.lng) return;
      if (mapMarkers[id]) map.removeLayer(mapMarkers[id]);
      const marker = L.marker([d.lat, d.lng], { icon: createPinIcon(d.tipo, d.completado) });
      let popupContent = `<div class="popup-title">${d.nombre}</div>`;
      if (d.ubicacion) popupContent += `<div class="popup-sub">${d.ubicacion}</div>`;
      if (d.maps_url) popupContent += `<a class="popup-link" href="${d.maps_url}" target="_blank">📍 Abrir en Maps</a>`;
      marker.bindPopup(popupContent, { maxWidth: 240 });
      marker.addTo(map);
      mapMarkers[id] = marker;
    });
  }, err => console.warn('Map lugares error:', err));

  db.collection('viajes').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(change => {
      const id = 'viaje_' + change.doc.id;
      const d = change.doc.data();
      if (change.type === 'removed') {
        if (mapMarkers[id]) { map.removeLayer(mapMarkers[id]); delete mapMarkers[id]; }
        return;
      }
      if (!d.lat || !d.lng) return;
      if (mapMarkers[id]) map.removeLayer(mapMarkers[id]);
      const icon = d.estado === 'completado' ? createViajeCompletadoIcon() : createPinIcon('viaje', false);
      const marker = L.marker([d.lat, d.lng], { icon });
      let popupContent = `<div class="popup-title">✈️ ${d.destino}</div>`;
      if (d.estado === 'completado') {
        popupContent += `<div class="popup-sub">Viaje completado</div>`;
        popupContent += `<a class="popup-link" href="#" onclick="event.preventDefault();abrirDiarioDesdeMapaId('${change.doc.id}')">📖 Ver diario</a>`;
      } else {
        const label = d.estado === 'en_curso' ? '✈️ En curso' : '🗓️ Planeado';
        popupContent += `<div class="popup-sub">${label}</div>`;
      }
      marker.bindPopup(popupContent, { maxWidth: 240 });
      marker.addTo(map);
      mapMarkers[id] = marker;
    });
  }, err => console.warn('Map viajes error:', err));
}

function abrirDiarioDesdeMapaId(viajeId) {
  switchTab('viajes');
  setTimeout(() => openDiario(viajeId), 300);
}

function flyToPin(lat, lng) {
  if (!map) return;
  map.flyTo([lat, lng], 14, { duration: 1.5 });
}

function invalidateMapSize() {
  if (!map) { initMap(); return; }
  setTimeout(() => map.invalidateSize(), 100);
  setTimeout(() => map.invalidateSize(), 400);
}

window.addEventListener('resize', () => {
  if (!map) return;
  setTimeout(() => map.invalidateSize(), 100);
});
