// tet — test equal tiles.
// A minimal page that renders Kenji Yoshida's EqualTiles (HEALPix NESTED
// equal-area tiles, one PMTiles archive per base face) with the
// @ortho-earth/globe engine, reading the public bundles at
// tiles.equaltiles.org by HTTP Range requests. Wiring follows Yoshida's
// own demo app (apps/unmap-equaltiles in the ortho-earth monorepo),
// reduced to the minimum: globe + EqualTiles basemap + EqualTiles terrain.

import { createGlobe } from "@ortho-earth/globe";
import { hpxOsmTrialStyle } from "@ortho-earth/core/healpix-vt-flow";

// Boot progress (the card and its driver are inline in index.html, so
// the first stage is already on screen while this bundle is fetched
// and parsed). This module starting to run is the real end of the
// "script" stage — the same point the engine records as `script` in
// its [boot] timeline. Later stages are checked at the milestones
// below; the last one is the engine's "load" event, which is frame1.
const boot = window.__tetBoot;
boot?.step("script");

// The MVT edition of the base bundle (the MLT edition is
// osm-world-base-mlt). With @ortho-earth/core 2.5.1 the EqualTiles
// reader always decodes tiles as MVT — the bundle format recorded in
// index.json is only honoured by later engine code — so the MLT
// bundle's tiles fail to decode at every order. The MVT edition holds
// the same layers (earth, landuse, water, roads, places).
const TILES_URL = "https://tiles.equaltiles.org/osm-world-base/";
const DEM_URL = "https://tiles.equaltiles.org/dem-world/";

// Vector bundle: OpenStreetMap data (ODbL). Wording follows the demo app.
const TILES_ATTRIBUTION =
	'<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a> · EqualTiles';

// DEM bundle attribution: a constant copy of the bundle catalog's
// (index.json) attribution text, verified 2026-12-11. It used to be
// fetched and awaited before createGlobe — purely for this wording,
// the engine waited on a catalog round trip (capped at 2.5 s) before
// it could start. The engine has no live attribution setter, so the
// constant is what the instrument line shows; the catalog is still
// read, but in parallel (below), and if its wording has moved on
// from this copy the page shows the catalog's text in a note of its
// own. Keep this copy in step when that note appears.
const DEM_ATTRIBUTION =
	"Smart Maps Global Elevation Tiles (GEL: NASADEM, Global Map) CC0 https://source.coop/smartmaps/gel; GEBCO Compilation Group (2026) GEBCO 2026 Grid https://www.gebco.net/; produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved; The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30; Geospatial Information Authority of Japan (GSI) elevation tiles DEM10B / 出典：国土地理院（基盤地図情報 数値標高モデル 10 m メッシュ）https://maps.gsi.go.jp/development/ichiran.html";

// Read the DEM bundle's catalog (index.json) for its attribution
// text. Returns null on any failure. Started here, deliberately not
// awaited: it runs alongside createGlobe and the first tiles.
async function demAttribution(url) {
	try {
		const r = await fetch(url + "index.json", {
			credentials: "omit",
			signal: AbortSignal.timeout(5000),
		});
		if (!r.ok) return null;
		const j = await r.json();
		return typeof j.attribution === "string" && j.attribution ? j.attribution : null;
	} catch {
		return null;
	}
}

demAttribution(DEM_URL).then((text) => {
	if (!text || text === DEM_ATTRIBUTION) return;
	// The catalog wording has moved on from the constant above.
	// Reflect it as soon as it is known, in a page-side note (the
	// engine's instrument line keeps the constant until the copy
	// in this file is updated).
	console.info("[tet] DEM attribution updated from catalog:", text);
	const note = document.createElement("div");
	note.id = "dem-attribution-note";
	note.textContent = text;
	note.style.cssText =
		"position:fixed;left:12px;bottom:12px;z-index:20;max-width:min(640px,90vw);" +
		"background:rgba(18,24,34,0.82);color:#eef3f8;font:11px/1.5 system-ui,sans-serif;" +
		"padding:8px 12px;border-radius:8px;box-shadow:0 2px 10px rgba(10,20,30,0.35)";
	document.body.append(note);
});

// Optional overlay data (?cells=, see the block after createGlobe):
// the fetch starts now, in parallel with engine startup, instead of
// only after createGlobe resolves. Resolves null when not requested
// or on any failure.
const cellsParam = new URLSearchParams(location.search).get("cells");
const cellsData =
	cellsParam === "12" || cellsParam === "13" || cellsParam === "14b"
		? fetch(
				cellsParam === "14b"
					? "./cells-order14-buildings.geojson"
					: `./cells-order${cellsParam}.geojson`,
				{ credentials: "omit" },
			)
				.then((r) => (r.ok ? r.json() : null))
				.catch(() => null)
		: Promise.resolve(null);

let map;
try {
	map = await createGlobe({
	target: "#map",
	view: location.hash || "#8/35.68/139.69", // Tokyo
	style: {
		version: 8,
		name: "tet backdrop",
		sources: {},
		layers: [
			{
				id: "background",
				type: "background",
				paint: { "background-color": "#b2cad9" },
			},
		],
	},
	// The style is passed explicitly, as the demo app does: the engine
	// hands equalTiles.style to its tile worker as-is, and the worker's
	// tile builder reads style.schema — with no style it throws
	// "Cannot read properties of undefined (reading 'schema')" and every
	// EqualTiles tile fails. The value is the engine's own trial style
	// (the same one the engine would fall back to on the main thread),
	// with the water colour set to this page's backdrop.
	equalTiles: {
		url: TILES_URL,
		elevation: true,
		style: hpxOsmTrialStyle({ water: "#b2cad9", only: true }),
		attribution: TILES_ATTRIBUTION,
	},
	terrain: {
		source: {
			type: "equaltiles-dem",
			url: DEM_URL,
			attribution: DEM_ATTRIBUTION,
		},
	},
	instruments: ["pos", "attr", "scale"],
	chips: false,
	mesh: false,
	urlHash: true,
	});
} catch (e) {
	// Startup failed: step aside and let the engine's own fatal
	// notice (or the console) carry the news.
	boot?.fail();
	throw e;
}
// createGlobe resolving means the render worker exists and init has
// been sent. Everything after this — worker-side script import,
// renderer setup, first tile fetches — has no host-visible signal
// until frame1, so it stays a single stage.
boot?.step("engine");
map.on("load", () => boot?.done());

export default map;

// Optional overlay (bvmap-equaltiles Sapporo prototype): ?cells=12|13
// draws the HEALPix cell boundaries that intersect the 10km x 10km box
// around Sapporo station; ?cells=14b fills order-14 cells by the number
// of bvmap z16 buildings (BldA) assigned to each cell. The GeoJSON
// files live in public/ and are generated by the prototype scripts in
// ~/workspace/bvmap-equaltiles-sapporo/. Default view is unchanged.
if (cellsParam === "12" || cellsParam === "13" || cellsParam === "14b") {
	try {
		const fc = await cellsData;
		if (fc) {
			if (cellsParam === "14b") {
				map.addData(fc, {
					kind: "polygons",
					id: "bvmapet-buildings",
					getFillColor: (d) => {
						const c = d.properties?.building_count ?? 0;
						const t = Math.min(1, c / 776);
						return [255, Math.round(237 - 200 * t), Math.round(160 - 130 * t), 200];
					},
					getLineColor: [214, 39, 40, 160],
					getLineWidth: 1,
				});
			} else {
				map.addData(fc, {
					kind: "polygons",
					id: `bvmapet-cells-${cellsParam}`,
					getFillColor: [214, 39, 40, 18],
					getLineColor: [214, 39, 40, 220],
					getLineWidth: 1.5,
				});
			}
		}
	} catch {
		// overlay is optional; ignore failures
	}
}
