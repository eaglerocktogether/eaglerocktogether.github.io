(() => {
  const el = document.getElementById("story-map");
  if (!el || !window.L) return;

  const C = { red: "#d7191c", sky: "#56b4e9", navy: "#0d2137", pink: "#cc79a7", gray: "#8a97a5", blue: "#2563c9", ink: "#1a1a1a" };
  const chapters = [...document.querySelectorAll(".story-chapter")];
  const steps = [...document.querySelectorAll(".story-topics a")];
  const navs = [...document.querySelectorAll(".story-top, .story-nav")];
  const moves = [...document.querySelectorAll(".story [data-step]")];
  const places = [...document.querySelectorAll(".story [data-place]")];
  const count = document.querySelector("[data-story-n]");
  const progress = document.querySelector(".story-progress span");
  const tabs = [...document.querySelectorAll("[data-panel]")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const map = L.map(el, { fadeAnimation: false, scrollWheelZoom: false, zoomSnap: 0.25 }).setView([34.1405, -118.21], 14);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  if (window.innerWidth < 500) map.zoomControl.setPosition("topright");
  const layer = L.layerGroup().addTo(map);

  const toLatLng = ([x, y]) => L.latLng(y, x);
  const shortName = n => n.replace(/ \(.*$/, "").replace(/ (Ave|Dr|St|Blvd)\b.*$/, "").replace(/ (Elementary|Montessori) School$/, " $1").replace(/ Fine Arts Preschool$/, " Preschool");
  const icon = (cls, html) => L.divIcon({ className: `map-icon ${cls}`, html, iconSize: null });
  const turnIcons = { lost: ["turn-lost", "&times;"], partial: ["turn-partial", "L"], kept: ["turn-kept", "&check;"], check: ["turn-check", "?"] };
  const turnWords = { lost: "No left turns", partial: "Some left turns", kept: "Left turns stay", check: "Unclear on the plans" };
  const allowed = { YES: "left turn allowed", NO: "no left turn", CHECK: "unclear on the plans" };

  const turnPopup = p => `<strong>${p.name}</strong><p>${turnWords[p.status]}</p><ul>
    ${p.eb ? `<li>Driving east on ${p.on}: ${allowed[p.eb]}</li>` : ""}
    ${p.wb ? `<li>Driving west on ${p.on}: ${allowed[p.wb]}</li>` : ""}
    <li>Coming out of ${shortName(p.name)}: ${p.out}</li></ul>`;

  const nudge = (latlng, half) => {
    const x = map.latLngToContainerPoint(latlng).x;
    return Math.max(half - x, 0) - Math.max(x + half - el.clientWidth, 0);
  };
  const narrow = () => el.clientWidth < 500;
  const label = (latlng, html, direction, cls = "", half = 74) =>
    L.tooltip({ permanent: true, direction, className: `story-label ${cls}`, offset: [nudge(latlng, half), direction === "top" ? -10 : direction === "bottom" ? 10 : 0] }).setLatLng(latlng).setContent(html);

  const offsetLine = (latlngs, px) => {
    const z = map.getZoom();
    const pts = latlngs.map(ll => map.project(ll, z));
    return pts.map((p, i) => {
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return map.unproject(L.point(p.x + px * (b.y - a.y) / len, p.y - px * (b.x - a.x) / len), z);
    });
  };

  const scenes = (data, parking) => {
    const pick = kind => data.features.filter(f => f.properties.kind === kind);
    const lanes = pick("lanes").map(f => ({ ...f.properties, latlngs: f.geometry.coordinates.map(toLatLng) }));
    const crossStreet = lane => lane.name.split(" to ")[0];

    const nearby = (kind, area) => pick(kind).filter(f => !area || area.contains(toLatLng(f.geometry.coordinates)));
    const turns = (close, area) => [
      ...nearby("turn", area).map(({ properties: p, geometry }) => {
        const marker = L.marker(toLatLng(geometry.coordinates), { icon: icon(...turnIcons[p.status]), alt: `${p.name}: ${turnWords[p.status]}` }).bindPopup(turnPopup(p));
        return close
          ? marker.bindTooltip(`<span>${shortName(p.name)}</span>`, { permanent: true, direction: "right", offset: [6, 12], className: `turn-label ${p.status}` })
          : marker.bindTooltip(`${p.name}: ${turnWords[p.status].toLowerCase()}`, { direction: "top" });
      }),
      ...nearby("school", area).map(({ properties: p, geometry }) =>
        L.marker(toLatLng(geometry.coordinates), { icon: icon("school", "&#x1F3EB;"), alt: p.name, zIndexOffset: 500 })
          .bindPopup(`<strong>${p.name}</strong><p>${p.address}</p>`)
          .bindTooltip(close ? shortName(p.name) : p.name, close ? { permanent: true, direction: geometry.coordinates[1] > 34.139 ? "top" : "bottom", offset: [nudge(toLatLng(geometry.coordinates), 82), geometry.coordinates[1] > 34.139 ? -14 : 12], className: "story-label school-label" } : { direction: "top" })),
    ];

    const mixed = dir => {
      const key = `${dir}_bus`;
      const shared = lane => lane[key] === "mixed";
      const east = dir === "eb";
      const changes = lanes.slice(1)
        .map((lane, i) => ({ at: lane.latlngs[0], street: crossStreet(lane), from: east ? lanes[i] : lane, to: east ? lane : lanes[i] }))
        .filter(c => shared(c.from) !== shared(c.to));
      const last = lanes[lanes.length - 1];
      const entry = east ? [] : [{ at: last.latlngs[last.latlngs.length - 1], street: "134 ramps", to: last }];
      return [
        ...lanes.map(lane => L.polyline(lane.latlngs, { color: C.ink, weight: 14, lineCap: "butt", interactive: false })),
        ...lanes.map(lane => L.polyline(lane.latlngs, { color: shared(lane) ? C.sky : C.navy, weight: 10, opacity: 1, lineCap: "butt" })
          .bindTooltip(shared(lane) ? "Mixed flow: buses and cars share lanes" : "Buses have their own lane", { sticky: true })),
        ...[...changes, ...entry].flatMap(c => [
          L.circleMarker(c.at, { radius: 8, color: C.ink, weight: 3, fillColor: shared(c.to) ? C.sky : "#fff", fillOpacity: 1, interactive: false }),
          label(c.at, narrow() ? `<b>${shared(c.to) ? "Starts" : "Stops"}:</b> ${c.street}` : `<b>Mixed flow ${shared(c.to) ? "starts" : "stops"}</b><br>${c.street}`, shared(c.to) ? "top" : "bottom", shared(c.to) ? "starts" : "stops"),
        ]),
        label(map.containerPointToLatLng([el.clientWidth / 2, el.clientHeight - 40]), east ? "Driving east, toward Pasadena &rarr;" : "&larr; Driving west, toward Glendale", "center", "heading"),
      ];
    };

    const oneLane = () => [
      ...[...pick("bike"), ...pick("street").filter(f => f.properties.south || f.properties.name === "Las Flores Drive")].map(f =>
        L.geoJSON(f, { style: { color: C.pink, weight: 6, opacity: 1 } }).bindTooltip(f.properties.name, { sticky: true })),
      ...lanes.map(lane => L.polyline(lane.latlngs, { color: C.ink, weight: 17, lineCap: "butt", interactive: false })),
      ...lanes.flatMap(lane => [["wb", 4, "Driving west"], ["eb", -4, "Driving east"]].map(([dir, px, words]) =>
        L.polyline(offsetLine(lane.latlngs, px), { color: lane[dir] === 1 ? C.red : C.gray, weight: 6, opacity: 1, lineCap: "butt" })
          .bindTooltip(`${words}: ${lane[`${dir}_today`]} car lanes today, ${lane[dir]} planned`, { sticky: true }))),
      label([34.1392, -118.1985], "<b>2 car lanes each way today,<br>1 each way planned</b>", "bottom", "one", 92),
      label([34.1445, -118.1965], "Hill Dr", "top"),
      label([34.1413, -118.2075], "Las Flores Dr", "top"),
      ...(narrow()
        ? [label([34.1378, -118.2222], "Merton & Chickasaw", "bottom")]
        : [label([34.1380, -118.2160], "Merton Ave", "bottom"), label([34.1376, -118.2095], "Chickasaw Ave", "bottom")]),
    ];

    const curbStyle = { removed: [C.red, "Parking removed"], kept: [C.gray, "Parking kept"], new: [C.blue, "New parking"] };
    const placeIcons = { food: "&#x1F374;", shop: "&#x1F6CD;&#xFE0F;", class: "&#x1F3AD;", worship: "&#x26EA;", school: "&#x1F3EB;" };
    const colorado = lanes.flatMap(lane => lane.latlngs);
    const besideCurb = latlng => {
      const gap = map.getZoom() >= 16 ? 34 : 20;
      const p = map.latLngToLayerPoint(latlng);
      const road = colorado.map(ll => map.latLngToLayerPoint(ll)).reduce((a, b) => p.distanceTo(a) < p.distanceTo(b) ? a : b);
      const dy = p.y - road.y;
      return Math.abs(p.x - road.x) > gap || Math.abs(dy) >= gap ? latlng : map.layerPointToLatLng([p.x, road.y + Math.sign(dy || 1) * gap]);
    };
    const placeMarkers = () => places.filter(b => b.getAttribute("aria-pressed") === "true").flatMap(b => pick(b.dataset.place)).map(({ properties: p, geometry }) =>
      L.marker(besideCurb(toLatLng(geometry.coordinates)), { icon: icon(p.kind, placeIcons[p.type || p.kind]), alt: p.name, riseOnHover: true })
        .bindPopup(`<strong>${p.name}</strong><p>${p.address}</p>`)
        .bindTooltip(p.name, { direction: "top" }));
    const parkingScene = () => {
      const curbs = parking.features.filter(f => f.properties.kind !== "stretch");
      const stretches = parking.features.filter(f => f.properties.kind === "stretch");
      const gap = map.getZoom() >= 16 ? 11 : 6;
      return [
        ...curbs.map(({ properties: p, geometry }) => {
          const words = `${curbStyle[p.kind][1]}: ${p.spaces} space${p.spaces > 1 ? "s" : ""}, ${p.side} side`;
          return L.polyline(offsetLine(geometry.coordinates.map(toLatLng), p.side === "north" ? gap : -gap), { color: curbStyle[p.kind][0], weight: 8, opacity: 1, lineCap: "butt" })
            .bindTooltip(words, { sticky: true }).bindPopup(`<strong>${words}</strong>`);
        }),
        ...stretches.map(({ properties: p, geometry }, i) =>
          label(map.layerPointToLatLng(map.latLngToLayerPoint(toLatLng(geometry.coordinates)).add([0, i % 2 ? 24 : -24])), `<b>${String(p.net).replace("-", "&minus;")}</b>`, i % 2 ? "bottom" : "top", "net", 28)),
        ...placeMarkers(),
      ];
    };

    return { turns, parking: parkingScene, "mixed-eastbound": () => mixed("eb"), "mixed-westbound": () => mixed("wb"), "one-lane": oneLane };
  };

  const corridor = data => L.geoJSON(data.features.filter(f => f.properties.kind === "lanes")).getBounds();
  const boundsOf = (chapter, data) => {
    if (!chapter.dataset.bounds) return corridor(data);
    const [w, s, e, n] = JSON.parse(narrow() && chapter.dataset.phoneBounds || chapter.dataset.bounds);
    return L.latLngBounds([s, w], [n, e]);
  };

  let current = 0;
  let data = null;
  let draw = null;

  const sizeIcons = () => {
    const { bounds, scene } = chapters[current].dataset;
    el.classList.toggle("small-icons", !bounds && (scene === "parking" ? map.getZoom() < 16 : narrow()));
  };

  const paint = () => {
    if (!data || !el.clientWidth) return;
    const chapter = chapters[current];
    const close = Boolean(chapter.dataset.bounds);
    map.invalidateSize({ animate: false }).fitBounds(boundsOf(chapter, data), { paddingTopLeft: close ? [16, 10] : [28, 28], paddingBottomRight: close ? [narrow() ? 52 : 56, narrow() ? 36 : 10] : [28, 28], animate: false });
    el.classList.toggle("show-labels", close);
    sizeIcons();
    layer.clearLayers();
    draw[chapter.dataset.scene](close, close && boundsOf(chapter, data)).forEach(l => layer.addLayer(l));
  };

  const showChapter = i => {
    current = i;
    chapters.forEach((c, n) => { c.hidden = n !== i; });
    steps.forEach((s, n) => n === i ? s.setAttribute("aria-current", "step") : s.removeAttribute("aria-current"));
    moves.forEach(b => { b.disabled = !chapters[i + Number(b.dataset.step)]; });
    count.textContent = i + 1;
    progress.style.width = `${100 * (i + 1) / chapters.length}%`;
    el.setAttribute("aria-label", `Map: ${chapters[i].querySelector("h3").textContent}`);
    map.closePopup();
    paint();
  };

  const showPanel = id => tabs.forEach(t => {
    const on = t.dataset.panel === id;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.dataset.panel).hidden = !on;
  });

  const go = i => {
    showChapter(i);
    history.replaceState(null, "", `#${chapters[i].id}`);
    chapters[i].focus({ preventScroll: true });
    const top = document.querySelector(".story");
    if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
  };

  const openHash = () => {
    const id = location.hash.slice(1);
    const i = chapters.findIndex(c => c.id === id);
    if (i < 0 && !tabs.some(t => t.dataset.panel === id)) return;
    showPanel(i < 0 ? id : "story");
    if (i >= 0) showChapter(i);
    document.querySelector(".map-tabs").scrollIntoView();
  };

  steps.forEach((s, i) => s.addEventListener("click", e => { e.preventDefault(); go(i); }));
  moves.forEach(b => b.addEventListener("click", () => go(current + Number(b.dataset.step))));
  const redraw = scene => {
    layer.clearLayers();
    draw[scene]().forEach(l => layer.addLayer(l));
  };
  places.forEach(b => b.addEventListener("click", () => {
    b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
    if (draw) redraw("parking");
  }));
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { showPanel(t.dataset.panel); history.replaceState(null, "", `#${t.dataset.panel}`); });
    t.addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const other = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      other.click();
      other.focus();
    });
  });
  map.on("zoomend", () => {
    sizeIcons();
    const scene = chapters[current].dataset.scene;
    if (draw && ["one-lane", "parking"].includes(scene)) redraw(scene);
  });

  document.querySelector(".map-tabs").hidden = false;
  navs.forEach(n => { n.hidden = false; });
  showPanel("story");
  showChapter(0);
  openHash();
  window.addEventListener("hashchange", openHash);

  Promise.all([el.dataset.geojson, el.dataset.parking].map(url => fetch(url).then(r => r.json()))).then(([json, parking]) => {
    data = json;
    draw = scenes(json, parking);
    new ResizeObserver(paint).observe(el);
    document.fonts.ready.then(paint);
  });
})();
