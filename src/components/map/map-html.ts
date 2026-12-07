/**
 * Página do mapa (Leaflet + OpenStreetMap) carregada dentro da WebView.
 * Não precisa de chave de API. O React Native conversa com ela via
 * `injectJavaScript` (window.__render / __user / __fit / __locate) e ela
 * responde via `ReactNativeWebView.postMessage`.
 */
export function buildMapHtml(dark: boolean): string {
  const bg = dark ? '#0b1220' : '#e5e7eb'
  // O OSM não tem estilo escuro: no tema escuro invertemos as cores dos tiles.
  const tileFilter = dark ? 'invert(1) hue-rotate(180deg) brightness(.95) contrast(.9)' : 'none'

  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: ${bg}; }
  .pin {
    width: 26px; height: 26px; border-radius: 13px; color: #fff; border: 2px solid #fff;
    font: 700 12px/22px -apple-system, Roboto, sans-serif; text-align: center;
    box-shadow: 0 1px 4px rgba(0,0,0,.35); box-sizing: border-box;
  }
  .pin.done { opacity: .45; }
  .pin.next { transform: scale(1.25); box-shadow: 0 0 0 4px rgba(37,99,235,.35); }
  .end { width: 30px; height: 30px; border-radius: 8px; font-size: 16px; line-height: 26px; }
  .me {
    width: 18px; height: 18px; border-radius: 9px; background: #2563eb; border: 3px solid #fff;
    box-shadow: 0 0 0 6px rgba(37,99,235,.25); box-sizing: border-box;
  }
  .leaflet-tile-pane { filter: ${tileFilter}; }
  .leaflet-popup-content { font: 13px/1.35 -apple-system, Roboto, sans-serif; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  function post(msg) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  }
  if (typeof L === 'undefined') {
    post({ type: 'error', message: 'Não foi possível carregar o mapa. Verifique a conexão com a internet.' });
  } else {
    var map = L.map('map', { zoomControl: false }).setView([-14.2, -51.9], 4);
    // Tiles do OpenStreetMap (sem chave). A política de uso deles exige um
    // Referer válido, que vem do baseUrl da WebView (ver route-map.tsx).
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; colaboradores do OpenStreetMap'
    }).addTo(map);

    var routeLayer = L.layerGroup().addTo(map);
    var userLayer = L.layerGroup().addTo(map);
    var bounds = null;
    var fittedKey = null;
    var lastUser = null;

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    window.__fit = function () {
      if (bounds && bounds.isValid()) map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 });
    };

    window.__render = function (data) {
      routeLayer.clearLayers();
      var pts = [];
      data.paths.forEach(function (p) {
        if (p.coords.length < 2) return;
        if (p.outline) L.polyline(p.coords, { color: '#ffffff', weight: (p.weight || 5) + 3, opacity: 0.9 }).addTo(routeLayer);
        L.polyline(p.coords, {
          color: p.color, weight: p.weight || 5, opacity: p.opacity == null ? 0.9 : p.opacity,
          dashArray: p.dashed ? '8 10' : null
        }).addTo(routeLayer);
        if (p.fit !== false) pts = pts.concat(p.coords);
      });
      data.markers.forEach(function (m) {
        var cls = 'pin' + (m.done ? ' done' : '') + (m.next ? ' next' : '') + (m.kind === 'end' ? ' end' : '');
        var icon = L.divIcon({
          className: '', iconSize: [26, 26], iconAnchor: [13, 13],
          html: '<div class="' + cls + '" style="background:' + m.color + '">' + esc(m.label) + '</div>'
        });
        L.marker([m.lat, m.lng], { icon: icon, zIndexOffset: m.next ? 1000 : 0 })
          .bindPopup('<b>' + esc(m.title) + '</b>' + (m.subtitle ? '<br/>' + esc(m.subtitle) : ''))
          .addTo(routeLayer);
        pts.push([m.lat, m.lng]);
      });
      bounds = pts.length ? L.latLngBounds(pts) : null;
      if (data.fitKey !== fittedKey) {
        fittedKey = data.fitKey;
        window.__fit();
      }
    };

    window.__user = function (u, follow) {
      userLayer.clearLayers();
      lastUser = u;
      if (!u) return;
      if (u.target) {
        L.polyline([[u.lat, u.lng], u.target], { color: '#2563eb', weight: 3, opacity: 0.9, dashArray: '6 8' }).addTo(userLayer);
      }
      if (u.accuracy) {
        L.circle([u.lat, u.lng], { radius: u.accuracy, color: '#2563eb', weight: 1, fillOpacity: 0.08 }).addTo(userLayer);
      }
      L.marker([u.lat, u.lng], {
        zIndexOffset: 2000,
        icon: L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="me"></div>' })
      }).addTo(userLayer);
      if (follow) map.setView([u.lat, u.lng], Math.max(map.getZoom(), 16), { animate: true });
    };

    window.__locate = function () {
      if (lastUser) map.setView([lastUser.lat, lastUser.lng], Math.max(map.getZoom(), 16), { animate: true });
    };

    // Arrastar o mapa desliga o "seguir minha localização" no app.
    map.on('dragstart', function () { post({ type: 'userPan' }); });
    post({ type: 'ready' });
  }
</script>
</body>
</html>`
}
