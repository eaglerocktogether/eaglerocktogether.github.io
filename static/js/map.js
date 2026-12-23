(() => {
  const el = document.getElementById("map");
  if (!el || !window.L) return;

  const compact = window.innerWidth < 1000;
  const { geojson, plans, metro, show = compact ? "lanes turn station business" : "" } = el.dataset;
  const shown = kinds => !show || kinds.some(k => show.split(" ").includes(k));
  const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
  const planLinks = `<p>${link(plans, "Open the 100% design plans")}<br>${link(metro, "Metro project page")}</p>`;
  const list = items => items.length ? `<ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>` : "";
  const badge = v => `<span class="pop-badge ${v === "YES" ? "yes" : v === "NO" ? "no" : "check"}">${v}</span>`;

  const C = { red: "#d7191c", yellow: "#f0e442", blue: "#0072b2", sky: "#56b4e9", pink: "#cc79a7", gray: "#a3adb8", ink: "#1a1a1a" };
  const lineStyles = {
    bike: { color: C.pink, weight: 6 },
    street: { color: C.pink, weight: 6 },
    lfroute: { color: C.pink, weight: 6 },
    hillroute: { color: C.pink, weight: 6 },
    bikeroute: { color: C.ink, weight: 3, casing: false },
  };
  const styleOf = f => ({ opacity: 1, lineCap: "butt", ...lineStyles[f.properties.kind] });
  const casingOf = f => ({ color: C.ink, weight: styleOf(f).weight + 4, opacity: lineStyles[f.properties.kind].casing === false ? 0 : 0.75, interactive: false });
  const laneColor = (n, bus) => n === 1 ? C.red : bus === "mixed" ? C.sky : C.blue;
  const laneWords = (n, bus) => `${n === 3 ? "3 lanes (2 go up the 134)" : n === 1 ? "1 car lane" : `${n} car lanes`}${bus === "mixed" ? ", buses share them" : ", plus a bus-only lane"}`;
  const change = (p, dir) => p[dir] - p[`${dir}_today`];
  const signed = n => n > 0 ? `+${n}` : n < 0 ? `&minus;${-n}` : "0";
  const changeWords = n => n === 0 ? "no change" : `${n < 0 ? "loses" : "gains"} ${Math.abs(n)} lane${Math.abs(n) > 1 ? "s" : ""}`;
  const changeColor = n => n < 0 ? C.red : n > 0 ? C.blue : C.gray;
  const views = {
    planned: { color: (p, dir) => laneColor(p[dir], p[`${dir}_bus`]), words: (p, dir) => laneWords(p[dir], p[`${dir}_bus`]), label: (p, dir) => p[dir] },
    today: { color: (p, dir) => laneColor(p[`${dir}_today`], "mixed"), words: (p, dir) => laneWords(p[`${dir}_today`], "mixed"), label: (p, dir) => p[`${dir}_today`] },
    change: { color: (p, dir) => changeColor(change(p, dir)), words: (p, dir) => `${changeWords(change(p, dir))} (${p[`${dir}_today`]} today, ${p[dir]} planned)`, label: (p, dir) => signed(change(p, dir)) },
  };
  const laneLabel = (view, p) => `&#9664; Westbound ${views[view].label(p, "wb")} &nbsp;|&nbsp; Eastbound ${views[view].label(p, "eb")} &#9654;`;
  const laneTable = rows => `<table class="lane-table">
      <thead><tr><th></th><th>Today</th><th>Planned</th><th>Change</th></tr></thead>
      <tbody>${rows.map(([name, p, dir]) => `<tr><th>${name}</th><td>${p[`${dir}_today`]}</td><td>${p[dir]}</td><td><span class="lane-change" style="background:${changeColor(change(p, dir))}${change(p, dir) ? "" : ";color:#1a1a1a"}">${signed(change(p, dir))}</span></td></tr>`).join("")}</tbody></table>`;
  const isLine = f => f.geometry.type !== "Point";

  const icon = (cls, html) => L.divIcon({ className: `map-icon ${cls}`, html, iconSize: null });
  const icons = {
    lost: icon("turn-lost", "&times;"),
    kept: icon("turn-kept", "&check;"),
    partial: icon("turn-partial", "L"),
    check: icon("turn-check", "?"),
    stop: icon("stop", "B"),
    station: icon("station", "BRT"),
    fire: icon("fire", "FS"),
    school: icon("school", "&#x1F3EB;"),
    park: icon("park", "&#x1F333;"),
    library: icon("library", "&#x1F4DA;"),
    worship: icon("worship", "&#x26EA;"),
    bikeicon: icon("bikeicon", "&#x1F6B2;"),
    narrow: icon("narrow", '&#8596; <span class="label-long">Las Flores: </span>1 car<span class="label-long"> at a time</span>'),
  };
  const businessIcons = { food: icon("business", "&#x1F374;"), shop: icon("business", "&#x1F6CD;&#xFE0F;"), class: icon("business", "&#x1F3AD;") };
  const marker = (f, latlng) => {
    const p = f.properties;
    if (p.kind === "business") return L.marker(latlng, { icon: businessIcons[p.type], alt: p.name, riseOnHover: true, zIndexOffset: -500 });
    if (p.label) return L.marker(latlng, { icon: icon(`worship named ${p.side || ""}`, `&#x26EA; ${p.label}`), alt: p.name, riseOnHover: true });
    return L.marker(latlng, { icon: icons[p.kind === "turn" ? p.status : p.kind], alt: p.name, riseOnHover: true });
  };

  const shortName = n => n.replace(/ (Ave|Dr|St|Blvd)\b.*$/, "").replace(/^N\. /, "");
  const turnLabel = p => {
    if (p.status === "lost") return "no left turns";
    if (p.status === "kept") return "left turns kept";
    if (p.status === "check") return "unclear";
    if (p.eb !== "YES" && p.wb !== "YES") return "left turns out only";
    const kept = [p.eb === "YES" && "eastbound", p.wb === "YES" && "westbound"].filter(Boolean);
    return `left only from ${kept.join(" & ")}`;
  };

  const hill = `<p>This is not an official City bike route. It is the quieter, safer way that cyclists already use to cross Eagle Rock.</p><p>Hill Drive runs alongside Colorado, 2 to 3 blocks north, from Live Oak View to Eagle Vista. It is a quiet residential street: cyclists ride it now without mixing with buses, bus riders or Colorado traffic.</p><p><strong>How much longer by bike?</strong> Eagle Rock Blvd to Eagle Vista Dr is 1.9 miles via Hill Drive vs. 1.25 miles on Colorado, with more climbing. For a typical rider, that is about 6 to 7 extra minutes each way (about 16 vs. 10 minutes eastbound, 11 vs. 4 westbound). The difference is smaller on an e-bike.</p>`;
  const popups = {
    lanes: p => `<strong>${p.name}</strong>
      <table class="pop-turns">
        <tr><td><span class="pop-lane" style="background:${laneColor(p.wb, p.wb_bus)}"></span></td><td><strong>&#9664; Westbound</strong> (north side): ${laneWords(p.wb, p.wb_bus)}</td></tr>
        <tr><td><span class="pop-lane" style="background:${laneColor(p.eb, p.eb_bus)}"></span></td><td><strong>Eastbound &#9654;</strong> (south side): ${laneWords(p.eb, p.eb_bus)}</td></tr>
      </table>${laneTable([["Westbound", p, "wb"], ["Eastbound", p, "eb"]])}<p>${p.text}</p>${p.today_text ? `<p>${p.today_text}</p>` : ""}<p class="pop-source">Planned: ${p.source}<br>Today: ${p.today_source}</p>${planLinks}`,
    lfroute: p => `<strong>${p.name}</strong><p>Cut-through street. It keeps a left-turn pocket from eastbound Colorado and leads straight to Las Flores Dr. With one car lane on Colorado, drivers can use it to turn off and continue on Las Flores, a residential street with room for only one lane of cars at a time. Cars use it in both directions, but it is not meant for two-way traffic.</p>`,
    hillroute: p => `<strong>${p.name}</strong><p>Cut-through route. A left turn is kept here from eastbound Colorado, and it leads all the way up to Hill Drive. With one car lane on Colorado, drivers are expected to use it to reach Hill and continue from there.</p>`,
    bikeroute: () => `<strong>Hill Drive bike route (unofficial)</strong>${hill}<p>It connects to Colorado on Live Oak View at the west end (eastbound riders coming from Glendale can turn up here), and on Eagle Rock Blvd, Eagle Vista Dr and Monte Bonito Dr.</p>`,
    bike: () => `<strong>Hill Drive: an unofficial bike route today, at risk of cut-through traffic</strong>${hill}<p>Drivers avoiding a one-lane Colorado are expected to cut through on Hill, which puts that quiet route at risk.</p>`,
    bikeicon: () => `<strong>Hill Drive bike route (unofficial)</strong>${hill}`,
    street: p => `<strong>${p.name}</strong>${p.connector ? "" : "<p>Residential street expected to take traffic diverted off a one-lane Colorado Boulevard.</p>"}${p.text ? `<p>${p.text}</p>` : ""}`,
    narrow: p => `<strong>${p.name}</strong><p>${p.text}</p>`,
    worship: p => `<strong>${p.name}</strong><p>${p.address}</p>${p.text ? `<p>${p.text}</p>` : ""}`,
    business: p => `<strong>${p.name}</strong><p>${p.address}</p>`,
    park: p => `<strong>${p.name}</strong><p>${p.address}</p>`,
    library: p => `<strong>${p.name}</strong><p>${p.address}</p>`,
    school: p => `<strong>${p.name}</strong><p>${p.address}</p>`,
    stop: p => `<strong>Local bus stop: ${p.name}</strong><span class="pop-sub">${p.side === "north" ? "Westbound, north side" : "Eastbound, south side"}</span><p>${p.text}</p><p>${p.island === true ? "The bus stops in the travel lane at a boarding island. The bike lane runs behind the island, so riders step across the bike lane to reach the bus." : p.island === false ? "The bus stops at the curb." : "Curb bus zone."}</p>`,
    station: p => `<strong>BRT station: ${p.name}</strong>${p.text ? `<p>${p.text}</p>` : ""}`,
    fire: p => `<strong>${p.name}</strong><p>${p.text}</p>`,
    turn: p => `<strong>${p.name}: ${turnLabel(p)}</strong><span class="pop-sub">${p.signal}</span>
      <table class="pop-turns">
        ${p.eb ? `<tr><td>${badge(p.eb)}</td><td>Left turn from eastbound ${p.on} (into the north side)</td></tr>` : ""}
        ${p.wb ? `<tr><td>${badge(p.wb)}</td><td>Left turn from westbound ${p.on} (into the south side)</td></tr>` : ""}
        <tr><td>${badge(/^(Right turn only|No exit)/.test(p.out) ? "NO" : p.out.startsWith("Unclear") ? "CHECK" : "YES")}</td><td>Left turn out of the side street: ${p.out.replace(/^(Right|Left|Unclear|Unchanged|Allowed|No)\b/, w => w.toLowerCase())}</td></tr>
      </table>
      ${list(p.notes)}
      <p class="pop-source">${p.source}</p>`,
  };
  const hoverText = p => p.kind === "stop" ? `Local bus stop: ${p.name}` : p.kind === "turn" ? `${p.name}: ${turnLabel(p)}` : p.kind === "bike" ? "Hill Drive (unofficial bike route, cut-through risk)" : p.name;

  const groups = [
    ["Car lanes: north stripe westbound, south stripe eastbound", ["lanes"]],
    ["Businesses", ["business"]],
    ["Left turns", ["turn"]],
    ["BRT stations", ["station"]],
    ["Local bus stops", ["stop"]],
    ["Likely cut-through streets", ["bike", "street", "lfroute", "hillroute", "narrow"]],
    ["Hill Drive bike route (unofficial)", ["bikeroute", "bikeicon"]],
    ["Schools", ["school"]],
    ["Places of worship", ["worship"]],
    ["Library", ["library"]],
    ["Parks", ["park"]],
    ["Fire Station 42", ["fire"]],
  ];

  const summary = document.getElementById("map-summary");
  const names = fs => fs.map(f => f.properties.name).join(", ");
  const summarize = features => {
    if (!summary) return;
    const turns = features.filter(f => f.properties.kind === "turn");
    const by = st => turns.filter(f => f.properties.status === st);
    const lanes = features.filter(f => f.properties.kind === "lanes");
    summary.innerHTML = `
      <div class="lane-compare"><h3>Car lanes: today vs. planned</h3>
        ${laneTable(lanes.flatMap(f => [[`${f.properties.name}, westbound`, f.properties, "wb"], [`${f.properties.name}, eastbound`, f.properties, "eb"]]))}
        <p>Through lanes only, west to east. Turn pockets are not counted. By the 134, the added eastbound lane is a carpool lane onto the freeway, not a lane on Colorado.</p>
        <p class="pop-source">Today: ${lanes[0].properties.today_source}</p></div>
      <div><h3>Car lanes, west to east</h3><ul>${lanes.map(f => { const p = f.properties; return `<li><span class="swatch-pair"><span style="background:${laneColor(p.wb, p.wb_bus)}"></span><span style="background:${laneColor(p.eb, p.eb_bus)}"></span></span><span><strong>${p.name}:</strong> westbound ${laneWords(p.wb, p.wb_bus)}; eastbound ${laneWords(p.eb, p.eb_bus)}.</span></li>`; }).join("")}</ul></div>
      <div><h3>Left turns</h3>
        <p><span class="map-icon turn-lost">&times;</span> <strong>No left turns in or out (${by("lost").length}):</strong> ${names(by("lost"))}</p>
        <p><span class="map-icon turn-partial">L</span> <strong>Limited left turns, some directions only (${by("partial").length}):</strong> ${by("partial").map(f => `${f.properties.name} (${turnLabel(f.properties)})`).join(", ")}</p>
        <p><span class="map-icon turn-kept">&check;</span> <strong>Left turns kept (${by("kept").length}):</strong> ${names(by("kept"))}</p>
        ${by("check").length ? `<p><span class="map-icon turn-check">?</span> <strong>Unclear on the plans:</strong> ${names(by("check"))}</p>` : ""}
      </div>`;
  };

  const LABEL_ZOOM = 16;
  const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25 }).setView([34.14, -118.208], 15);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  map.on("focus click", () => map.scrollWheelZoom.enable());
  map.on("blur mouseout", () => map.scrollWheelZoom.disable());
  const toggleLabels = () => {
    el.classList.toggle("show-labels", map.getZoom() >= LABEL_ZOOM);
    el.classList.toggle("small-icons", compact && map.getZoom() < 15);
  };
  map.on("zoomend", toggleLabels);

  fetch(geojson)
    .then(r => r.json())
    .then(data => {
      const pick = kinds => ({ type: "FeatureCollection", features: data.features.filter(f => kinds.includes(f.properties.kind)) });
      const offsetLine = (latlngs, px) => {
        const z = map.getZoom();
        const pts = latlngs.map(ll => map.project(ll, z));
        return pts.map((p, i) => {
          const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          return map.unproject(L.point(p.x + px * (b.y - a.y) / len, p.y - px * (b.x - a.x) / len), z);
        });
      };
      const laneLayer = () => {
        const group = L.layerGroup();
        const redraw = [], paint = [];
        pick(["lanes"]).features.forEach(f => {
          const p = f.properties;
          const latlngs = f.geometry.coordinates.map(([x, y]) => L.latLng(y, x));
          const html = popups.lanes(p);
          const casing = L.polyline(latlngs, { color: C.ink, weight: 17, opacity: 0.9, lineCap: "butt" }).bindPopup(html, { maxWidth: 320 });
          casing.bindTooltip(laneLabel("planned", p), { permanent: true, direction: "bottom", offset: [0, 12], className: "lane-label" });
          const [wb, eb] = ["wb", "eb"].map(() => L.polyline(latlngs, { weight: 6, opacity: 1, lineCap: "butt" }).bindPopup(html, { maxWidth: 320 }).bindTooltip("", { sticky: true }));
          paint.push(view => {
            casing.setTooltipContent(laneLabel(view, p));
            [["Westbound", "wb", wb], ["Eastbound", "eb", eb]].forEach(([name, dir, line]) => line.setStyle({ color: views[view].color(p, dir) }).setTooltipContent(`${name}: ${views[view].words(p, dir)}`));
          });
          redraw.push(() => { wb.setLatLngs(offsetLine(latlngs, 4)); eb.setLatLngs(offsetLine(latlngs, -4)); });
          [casing, wb, eb].forEach(l => group.addLayer(l));
        });
        const update = () => redraw.forEach(r => r());
        map.on("zoomend", update);
        group.on("add", update);
        group.setView = view => paint.forEach(f => f(view));
        group.setView("planned");
        return group.addTo(map);
      };
      const layerFor = kinds => {
        if (kinds[0] === "lanes") return laneLayer();
        const casing = L.geoJSON({ ...pick(kinds), features: pick(kinds).features.filter(isLine) }, { style: casingOf });
        const main = L.geoJSON(pick(kinds), {
          style: styleOf,
          pointToLayer: marker,
          onEachFeature: (f, l) => {
            const p = f.properties;
            l.bindPopup(popups[p.kind](p), { maxWidth: 320, maxHeight: 360 });
            if (p.kind === "turn") l.bindTooltip(`<span>${shortName(p.name)}: ${turnLabel(p)}</span>`, { permanent: true, direction: "right", offset: [6, -8], className: `turn-label ${p.status}` });
            else l.bindTooltip(hoverText(p), { direction: "top", sticky: isLine(f) });
          },
        });
        const group = L.layerGroup([casing, main]);
        return shown(kinds) ? group.addTo(map) : group;
      };
      const layers = Object.fromEntries(groups.map(([label, kinds]) => [label, layerFor(kinds)]));
      const legend = document.querySelectorAll(".map-legend [data-layer]");
      const syncLegend = () => legend.forEach(li => { li.hidden = !groups.some(([label, kinds]) => kinds.includes(li.dataset.layer) && map.hasLayer(layers[label])); });
      map.on("overlayadd overlayremove", syncLegend);
      syncLegend();
      const panel = L.control.layers(null, layers, { collapsed: false }).addTo(map).getContainer();
      const toggle = L.DomUtil.create("button", "layers-toggle");
      const setOpen = open => {
        panel.classList.toggle("closed", !open);
        toggle.setAttribute("aria-expanded", open);
        toggle.innerHTML = open ? "Hide layers &#9650;" : "Layers &#9660;";
      };
      toggle.type = "button";
      toggle.addEventListener("click", () => setOpen(panel.classList.contains("closed")));
      panel.prepend(toggle);
      setOpen(!compact);
      const lanesGroup = layers[groups[0][0]];
      const others = Object.values(layers).filter(l => l !== lanesGroup);
      const buttons = [...document.querySelectorAll(".lane-view button")];
      let current = "planned", hidden = [];
      const setView = view => {
        if (view === current) return;
        if (current === "planned") {
          hidden = others.filter(l => map.hasLayer(l));
          hidden.forEach(l => map.removeLayer(l));
          setOpen(false);
        }
        if (view === "planned") hidden.forEach(l => map.addLayer(l));
        current = view;
        lanesGroup.addTo(map).setView(view);
        buttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.view === view));
        document.querySelectorAll(".map-wrap [data-view-only]").forEach(n => { n.hidden = !n.dataset.viewOnly.split(" ").includes(view); });
      };
      buttons.forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
      document.querySelector(".lane-view").hidden = false;
      const bounds = L.geoJSON(pick(["lanes"])).getBounds();
      const frame = () => map.invalidateSize({ animate: false }).fitBounds(bounds, { padding: [20, 20], animate: false });
      if (el.clientWidth && el.clientHeight) frame();
      else new ResizeObserver((_, seen) => el.clientWidth && el.clientHeight && (seen.disconnect(), frame())).observe(el);
      toggleLabels();
      summarize(data.features);
    });
})();
