(function () {
  const mapNode = document.getElementById('route-map');
  if (window.L && window.purandaraRoute && mapNode) {
    mapNode.textContent = '';
    const map = L.map(mapNode, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    const line = L.polyline(window.purandaraRoute.path, { color: '#9b3c25', weight: 5, opacity: 0.9, dashArray: '10 8' }).addTo(map);
    const indices = [0, 1, 2, 3, 4, 5, 6];
    indices.forEach((index) => {
      const point = window.purandaraRoute.points[index];
      const icon = L.divIcon({ className: 'map-pin', html: String(index + 1), iconSize: [29, 29], iconAnchor: [14, 14] });
      L.marker([point.lat, point.lng], { icon, title: point.label }).addTo(map).bindPopup(point.label);
    });
    map.fitBounds(line.getBounds(), { padding: [32, 32] });
    document.getElementById('map-tilt').hidden = false;
    document.getElementById('map-tilt').addEventListener('click', (event) => {
      const tilted = document.querySelector('.map-scene').classList.toggle('is-tilted');
      event.currentTarget.setAttribute('aria-pressed', String(tilted));
      event.currentTarget.textContent = tilted ? 'Return to flat map' : 'Tilt map for a 3D view';
    });
  }

})();
