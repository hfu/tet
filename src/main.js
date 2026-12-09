// tet — test equal tiles.
// A minimal page that renders Kenji Yoshida's EqualTiles (HEALPix NESTED
// equal-area tiles, one PMTiles archive per base face) with the
// @ortho-earth/globe engine, reading the public bundles at
// tiles.equaltiles.org by HTTP Range requests. Wiring follows Yoshida's
// own demo app (apps/unmap-equaltiles in the ortho-earth monorepo),
// reduced to the minimum: globe + EqualTiles basemap + EqualTiles terrain.

import { createGlobe } from "@ortho-earth/globe";

const TILES_URL = "https://tiles.equaltiles.org/osm-world-base-mlt/";
const DEM_URL = "https://tiles.equaltiles.org/dem-world/";

// Vector bundle: OpenStreetMap data (ODbL). Wording follows the demo app.
const TILES_ATTRIBUTION =
	'<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a> · EqualTiles';

// Fallback wording for the DEM bundle, used only when its index.json
// cannot be read. The bundle's own index.json attribution wins.
const DEM_ATTRIBUTION_FALLBACK =
	"EqualTiles DEM: Smart Maps GEL (NASADEM, Global Map) CC0; GEBCO Grid; produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved";

// Read the DEM bundle's catalog (index.json) for its attribution text,
// as the demo app does. Returns null on any failure.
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

const demAttr = await Promise.race([
	demAttribution(DEM_URL),
	new Promise((ok) => setTimeout(ok, 2500, null)),
]);

const map = await createGlobe({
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
	// No style of our own: the engine's built-in EqualTiles style is used.
	equalTiles: {
		url: TILES_URL,
		elevation: true,
		attribution: TILES_ATTRIBUTION,
	},
	terrain: {
		source: {
			type: "equaltiles-dem",
			url: DEM_URL,
			attribution: demAttr || DEM_ATTRIBUTION_FALLBACK,
		},
	},
	instruments: ["pos", "attr", "scale"],
	chips: false,
	mesh: false,
	urlHash: true,
});

export default map;
