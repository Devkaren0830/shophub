// Departamentos y municipios: api-colombia.com · Barrios: OpenStreetMap (Overpass)
const API = "https://api-colombia.com/api/v1";
// Varios espejos: si uno está lento o caído se prueba el siguiente
const OVERPASS_MIRRORS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const cache = new Map();

const memo = async (key, loader) => {
  if (cache.has(key)) return cache.get(key);
  const value = await loader();
  cache.set(key, value);
  return value;
};

const byName = (a, b) => a.name.localeCompare(b.name, "es");

export const getDepartments = () =>
  memo("departments", async () => {
    const res = await fetch(`${API}/Department`);
    if (!res.ok) throw new Error("departments");
    const data = await res.json();
    return data.map(({ id, name }) => ({ id, name })).sort(byName);
  });

export const getMunicipalities = (departmentId) =>
  memo(`cities-${departmentId}`, async () => {
    const res = await fetch(`${API}/Department/${departmentId}/cities`);
    if (!res.ok) throw new Error("cities");
    const data = await res.json();
    return data.map(({ id, name }) => ({ id, name })).sort(byName);
  });

const esc = (t) => String(t).replace(/["\\]/g, "");
const runOverpass = async (query) => {
  for (const url of OVERPASS_MIRRORS) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 55000);
    try {
      const res = await fetch(url, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
        signal: ctrl.signal,
      });
      if (!res.ok) continue;
      const json = await res.json();
      return [
        ...new Set(json.elements.map((e) => e.tags?.name).filter(Boolean)),
      ].sort((a, b) => a.localeCompare(b, "es"));
    } catch {
      // probar el siguiente espejo
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("overpass");
};

// Los barrios son opcionales: si falla o no hay datos se devuelve [] (sin cachear el fallo)
export const getNeighborhoods = async (municipality, department) => {
  const key = `barrios-${department}-${municipality}`;
  if (cache.has(key)) return cache.get(key);
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(saved) && saved.length) {
      cache.set(key, saved);
      return saved;
    }
  } catch {
    /* sin almacenamiento */
  }
  const city = esc(municipality);
  const dept = esc(department.replace(/\s*D\.C\.?/i, ""));
  const places = `nwr["place"~"suburb|neighbourhood|quarter"](area.a);out tags 1500;`;
  const adm = `["boundary"="administrative"]["admin_level"~"^(6|7|8)$"]`;
  try {
    let list = await runOverpass(
      `[out:json][timeout:50];area["name"="${dept}"]["admin_level"="4"]->.d;area["name"="${city}"]${adm}(area.d)->.a;${places}`,
    );
    if (!list.length) {
      list = await runOverpass(
        `[out:json][timeout:50];area["name"="${city}"]${adm}->.a;${places}`,
      );
    }
    cache.set(key, list);
    try {
      if (list.length) localStorage.setItem(key, JSON.stringify(list));
    } catch {
      /* sin almacenamiento */
    }
    return list;
  } catch {
    return [];
  }
};

// Búsqueda en vivo de barrios (Nominatim): responde en ~1s mientras se escribe
const PLACE_TYPES = /neighbourhood|suburb|quarter|city_district|residential|hamlet|village|locality/;
const norm = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const searchNeighborhoods = async (text, municipality, department, signal) => {
  const q = `${text} ${municipality}`;
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&countrycodes=co&limit=20&addressdetails=1&q=${encodeURIComponent(q)}`,
    { signal, headers: { "Accept-Language": "es" } },
  );
  if (!res.ok) return [];
  const data = await res.json();
  const city = norm(municipality);
  const names = data
    .filter((r) => r.class === "place" && PLACE_TYPES.test(r.type) && r.name)
    .filter((r) => norm(r.display_name).includes(city))
    .map((r) => r.name);
  return [...new Set(names)];
};
