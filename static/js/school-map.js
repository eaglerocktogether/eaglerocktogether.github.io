(() => {
  if (!window.L) return;
  const COLORS = ["#0072b2", "#d55e00", "#009e73", "#cc79a7", "#e69f00", "#56b4e9", "#1a1a1a", "#8c6d31"];
  const markIcon = { lost: ["turn-lost", "&times;"], kept: ["turn-kept", "&check;"], uturn: ["turn-partial", "U"], school: ["school", "&#x1F3EB;"], dropoff: ["school", "&#x1F697;"], tk: ["school", "TK"], entrance: ["school", "&#x1F6AA;"] };

  document.querySelectorAll(".school-map").forEach(el => {
    const id = el.dataset.school;
    const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    map.on("focus click", () => map.scrollWheelZoom.enable());
    map.on("blur mouseout", () => map.scrollWheelZoom.disable());

    const offsetLine = (latlngs, px) => {
      const z = map.getZoom();
      const pts = latlngs.map(ll => map.project(ll, z));
      return pts.map((p, i) => {
        const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        return map.unproject(L.point(p.x + px * (b.y - a.y) / len, p.y - px * (b.x - a.x) / len), z);
      });
    };

    fetch(el.dataset.geojson).then(r => r.json()).then(data => {
      const mine = data.features.filter(f => f.properties.school === id);
      const routes = mine.filter(f => f.properties.kind === "route");
      const spread = n => (n - (routes.length + 1) / 2) * 5;
      const casings = routes.map(f => L.polyline(f.geometry.coordinates.map(([x, y]) => L.latLng(y, x)), { color: "#fff", weight: 8, opacity: 0.9, interactive: false }).addTo(map));
      const drawn = routes.map((f, i) => {
        const p = f.properties;
        const color = COLORS[(p.n - 1) % COLORS.length];
        const latlngs = f.geometry.coordinates.map(([x, y]) => L.latLng(y, x));
        const casing = casings[i];
        const line = L.polyline(latlngs, { color, weight: 5, opacity: 1, dashArray: p.dir === "leave" ? "9 6" : null })
          .bindPopup(`<strong>${p.n}. ${p.title}</strong><p>${p.text}</p>`).addTo(map);
        const mid = latlngs[Math.floor(latlngs.length * (p.dir === "leave" ? 0.75 : 0.5))];
        const badge = L.marker(mid, { icon: L.divIcon({ className: "map-icon route-num", html: `<span style="background:${color}">${p.n}</span>`, iconSize: null }) })
          .bindPopup(`<strong>${p.n}. ${p.title}</strong><p>${p.text}</p>`).addTo(map);
        const start = L.circleMarker(latlngs[0], { radius: 5, color: "#1a1a1a", weight: 2, fillColor: color, fillOpacity: 1, interactive: false }).addTo(map);
        const redraw = () => { const ll = offsetLine(latlngs, spread(p.n)); line.setLatLngs(ll); casing.setLatLngs(ll); };
        return { n: p.n, line, casing, badge, start, redraw };
      });
      mine.filter(f => f.properties.kind !== "route").forEach(f => {
        const p = f.properties;
        const [cls, html] = markIcon[p.kind];
        L.marker([f.geometry.coordinates[1], f.geometry.coordinates[0]], { icon: L.divIcon({ className: `map-icon ${cls}`, html, iconSize: null }), title: p.name || p.text, zIndexOffset: 500 })
          .bindPopup(p.name ? `<strong>${p.name}</strong><p>${p.text}</p>` : `<p>${p.text}</p>`).addTo(map);
      });
      map.fitBounds(L.featureGroup(drawn.map(d => d.line)).getBounds(), { padding: [20, 20] });
      const update = () => drawn.forEach(d => d.redraw());
      map.on("zoomend", update);
      update();

      const items = document.querySelectorAll(`[data-route-for="${id}"]`);
      const focus = n => {
        drawn.forEach(d => {
          const on = n === null || d.n === n;
          d.line.setStyle({ opacity: on ? 1 : 0.12 });
          d.casing.setStyle({ opacity: on ? 0.9 : 0 });
          d.badge.setOpacity(on ? 1 : 0.15);
          d.start.setStyle({ opacity: on ? 1 : 0.15, fillOpacity: on ? 1 : 0.15 });
          if (on && n !== null) d.line.bringToFront();
        });
        items.forEach(i => i.classList.toggle("active", Number(i.dataset.n) === n));
        if (n !== null) map.fitBounds(drawn.find(d => d.n === n).line.getBounds(), { padding: [40, 40], maxZoom: 17 });
      };
      items.forEach(i => i.addEventListener("click", () => focus(i.classList.contains("active") ? null : Number(i.dataset.n))));
      document.querySelectorAll(`[data-show-all="${id}"]`).forEach(b => b.addEventListener("click", () => {
        focus(null);
        map.fitBounds(L.featureGroup(drawn.map(d => d.line)).getBounds(), { padding: [20, 20] });
      }));
    });
  });
})();
