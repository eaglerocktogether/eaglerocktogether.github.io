(() => {
  const el = document.getElementById("line-map");
  if (!el || !window.L) return;

  const routeStyles = {
    lanes: { color: "#0072b2", weight: 6, opacity: 1 },
    mixed: { color: "#56b4e9", weight: 7, opacity: 1 },
    split: { color: "#1a1a1a", weight: 9, opacity: 1 },
    freeway: { color: "#56b4e9", weight: 6, opacity: 1, dashArray: "12 8", lineCap: "butt" },
  };
  const label = { lanes: "Bus-only lanes both ways", mixed: "Mixed flow both ways: buses share lanes with cars", freeway: "Freeway, mixed flow" };
  const oneWay = { lanes: "bus-only lane", mixed: "mixed flow" };
  const title = p => p.route === "split" ? `Toward Pasadena: ${oneWay[p.east]}. Toward North Hollywood: ${oneWay[p.west]}` : label[p.route];
  const stationIcon = p => L.divIcon({
    className: `map-icon line-stop${p.city === "Eagle Rock" ? " here" : ""}`,
    html: String(p.n),
    iconSize: null,
  });
  const popup = p => `<strong>${p.n}. ${p.name}</strong><span class="pop-sub">${p.city}</span>${p.note ? `<p>${p.note}</p>` : ""}`;

  const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25 }).setView([34.155, -118.25], 12);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  map.on("focus click", () => map.scrollWheelZoom.enable());
  map.on("blur mouseout", () => map.scrollWheelZoom.disable());

  fetch(el.dataset.geojson)
    .then(r => r.json())
    .then(data => {
      const legs = { type: "FeatureCollection", features: data.features.filter(f => f.properties.kind === "route") };
      L.geoJSON(legs, { style: f => ({ color: "#1a1a1a", weight: routeStyles[f.properties.route].weight + 4, opacity: 0.75, interactive: false }) }).addTo(map);
      const route = L.geoJSON(legs, {
        style: f => routeStyles[f.properties.route],
        onEachFeature: (f, l) => {
          const p = f.properties;
          const detail = p.route === "split" ? "" : `<p>${p.text}</p>`;
          l.bindPopup(`<strong>${title(p)}</strong><span class="pop-sub">${p.where}, ${p.city}</span>${detail}<p class="pop-source">From Metro's bus lane configuration map (Feb. 2026); Eagle Rock detail from the City's 100% plans.</p>`);
          l.bindTooltip(title(p), { sticky: true });
        },
      }).addTo(map);
      const offsetLine = (latlngs, px) => {
        const z = map.getZoom();
        const pts = latlngs.map(ll => map.project(ll, z));
        return pts.map((p, i) => {
          const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          return map.unproject(L.point(p.x + px * (b.y - a.y) / len, p.y - px * (b.x - a.x) / len), z);
        });
      };
      const halves = legs.features.filter(f => f.properties.route === "split").flatMap(f => {
        const latlngs = f.geometry.coordinates.map(([x, y]) => L.latLng(y, x));
        return [["west", 2.5], ["east", -2.5]].map(([side, px]) => ({
          latlngs, px, line: L.polyline(latlngs, { color: routeStyles[f.properties[side]].color, weight: 4, opacity: 1, lineCap: "butt", interactive: false }).addTo(map),
        }));
      });
      const redraw = () => halves.forEach(h => h.line.setLatLngs(offsetLine(h.latlngs, h.px)));
      L.geoJSON({ type: "FeatureCollection", features: data.features.filter(f => f.properties.kind === "station") }, {
        pointToLayer: (f, latlng) => L.marker(latlng, { icon: stationIcon(f.properties), title: f.properties.name, riseOnHover: true }),
        onEachFeature: (f, l) => l.bindPopup(popup(f.properties)),
      }).addTo(map);
      const fit = () => map.invalidateSize({ animate: false }).fitBounds(route.getBounds(), { padding: [24, 24], animate: false });
      fit();
      const resized = new ResizeObserver(() => el.clientWidth && fit());
      resized.observe(el);
      const settle = () => resized.disconnect();
      ["pointerdown", "keydown", "wheel"].forEach(e => el.addEventListener(e, settle, { once: true, passive: true }));
      redraw();
      map.on("zoomend", redraw);
      const resize = () => {
        el.classList.toggle("far", map.getZoom() < 14);
        el.classList.toggle("dots", map.getZoom() < 11.5);
      };
      map.on("zoomend", resize);
      resize();
      document.querySelectorAll("[data-station]").forEach(a => a.addEventListener("click", e => {
        e.preventDefault();
        settle();
        const [lat, lon] = a.dataset.station.split(",").map(Number);
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        map.setView([lat, lon], 16);
      }));
    });
})();
