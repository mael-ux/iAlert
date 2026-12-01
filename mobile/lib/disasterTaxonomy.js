// mobile/lib/disasterTaxonomy.js
/**
 * Deterministic offline translation and taxonomy mapping for disaster feeds:
 * - NASA EONET categories & titles
 * - USGS Earthquakes (magnitudes, directions, formats)
 * - GDACS Hazard types & alert levels
 * - Citizen Report categories
 * - OpenWeather standard descriptions
 */

export const DISASTER_CATEGORIES = {
  wildfires: {
    es: 'Incendio Forestal',
    en: 'Wildfire',
    icon: 'flame',
  },
  severe_storms: {
    es: 'Tormenta Severa',
    en: 'Severe Storm',
    icon: 'thunderstorm',
  },
  floods: {
    es: 'Inundación',
    en: 'Flood',
    icon: 'water',
  },
  earthquakes: {
    es: 'Terremoto / Sismo',
    en: 'Earthquake',
    icon: 'pulse',
  },
  volcanoes: {
    es: 'Actividad Volcánica',
    en: 'Volcano',
    icon: 'warning',
  },
  landslides: {
    es: 'Deslizamiento de Tierra',
    en: 'Landslide',
    icon: 'trending-down',
  },
  drought: {
    es: 'Sequía',
    en: 'Drought',
    icon: 'sunny',
  },
  sea_lake_ice: {
    es: 'Hielo Marino y Lacustre',
    en: 'Sea & Lake Ice',
    icon: 'snow',
  },
  snow: {
    es: 'Nevada Severa',
    en: 'Severe Snow',
    icon: 'snow',
  },
  dust_haze: {
    es: 'Polvo y Calima',
    en: 'Dust & Haze',
    icon: 'cloud',
  },
  temperature_extremes: {
    es: 'Temperaturas Extremas',
    en: 'Temperature Extremes',
    icon: 'thermometer',
  },
  manmade: {
    es: 'Evento Antrópico',
    en: 'Man-made Event',
    icon: 'alert-circle',
  },
  cyclone: {
    es: 'Ciclón / Huracán',
    en: 'Cyclone / Hurricane',
    icon: 'sync',
  },
  tsunami: {
    es: 'Tsunami',
    en: 'Tsunami',
    icon: 'water',
  },
  water_color: {
    es: 'Cambio de Color del Agua',
    en: 'Water Color Change',
    icon: 'color-fill',
  },
  other_hazard: {
    es: 'Otro Peligro',
    en: 'Other / Hazard',
    icon: 'warning',
  },
  other: {
    es: 'Otro Desastre',
    en: 'Other Disaster',
    icon: 'alert',
  },
};

const CATEGORY_ALIASES = {
  severestorms: 'severe_storms',
  severe_storm: 'severe_storms',
  sealakeice: 'sea_lake_ice',
  dusthaze: 'dust_haze',
  tempextremes: 'temperature_extremes',
  temp_extremes: 'temperature_extremes',
  temp_extreme: 'temperature_extremes',
  temperature_extreme: 'temperature_extremes',
  temperatureextremes: 'temperature_extremes',
  watercolor: 'water_color',
  water_color_change: 'water_color',
  cyclone_hurricane: 'cyclone',
  hurricane: 'cyclone',
  tropical_cyclone: 'cyclone',
};

export const COMPASS_DIRECTIONS = {
  N: { es: 'al N de', en: 'N of' },
  S: { es: 'al S de', en: 'S of' },
  E: { es: 'al E de', en: 'E of' },
  W: { es: 'al O de', en: 'W of' },
  NE: { es: 'al NE de', en: 'NE of' },
  NW: { es: 'al NO de', en: 'NW of' },
  SE: { es: 'al SE de', en: 'SE of' },
  SW: { es: 'al SO de', en: 'SW of' },
  NNE: { es: 'al NNE de', en: 'NNE of' },
  NNW: { es: 'al NNO de', en: 'NNW of' },
  ENE: { es: 'al ENE de', en: 'ENE of' },
  WNW: { es: 'al ONO de', en: 'WNW of' },
  SSE: { es: 'al SSE de', en: 'SSE of' },
  SSW: { es: 'al SSO de', en: 'SSW of' },
  ESE: { es: 'al ESE de', en: 'ESE of' },
  WSW: { es: 'al OSO de', en: 'WSW of' },
};

export const GDACS_HAZARDS = {
  EQ: { es: 'Terremoto', en: 'Earthquake' },
  TC: { es: 'Ciclón Tropical', en: 'Tropical Cyclone' },
  FL: { es: 'Inundación', en: 'Flood' },
  VO: { es: 'Erupción Volcánica', en: 'Volcanic Eruption' },
  DR: { es: 'Sequía', en: 'Drought' },
  WF: { es: 'Incendio Forestal', en: 'Wildfire' },
};

export const ALERT_LEVELS = {
  red: { es: 'Alerta Roja', en: 'Red Alert' },
  orange: { es: 'Alerta Naranja', en: 'Orange Alert' },
  green: { es: 'Alerta Verde', en: 'Green Alert' },
};

export const WEATHER_CONDITIONS = {
  'clear sky': { es: 'Cielo despejado', en: 'Clear sky' },
  'few clouds': { es: 'Pocas nubes', en: 'Few clouds' },
  'scattered clouds': { es: 'Nubes dispersas', en: 'Scattered clouds' },
  'broken clouds': { es: 'Parcialmente nublado', en: 'Broken clouds' },
  'overcast clouds': { es: 'Completamente nublado', en: 'Overcast clouds' },
  'light rain': { es: 'Lluvia ligera', en: 'Light rain' },
  'moderate rain': { es: 'Lluvia moderada', en: 'Moderate rain' },
  'heavy intensity rain': { es: 'Lluvia fuerte', en: 'Heavy rain' },
  'very heavy rain': { es: 'Lluvia torrencial', en: 'Very heavy rain' },
  'shower rain': { es: 'Chubascos', en: 'Shower rain' },
  'thunderstorm': { es: 'Tormenta eléctrica', en: 'Thunderstorm' },
  'thunderstorm with light rain': { es: 'Tormenta con lluvia ligera', en: 'Thunderstorm with light rain' },
  'thunderstorm with rain': { es: 'Tormenta con lluvia', en: 'Thunderstorm with rain' },
  'thunderstorm with heavy rain': { es: 'Tormenta con lluvia fuerte', en: 'Thunderstorm with heavy rain' },
  'snow': { es: 'Nieve', en: 'Snow' },
  'light snow': { es: 'Aguanieve ligera', en: 'Light snow' },
  'heavy snow': { es: 'Nevada intensa', en: 'Heavy snow' },
  'mist': { es: 'Neblina', en: 'Mist' },
  'fog': { es: 'Niebla densa', en: 'Dense fog' },
  'smoke': { es: 'Humo en el ambiente', en: 'Smoke' },
  'haze': { es: 'Calima', en: 'Haze' },
  'dust': { es: 'Polvo en suspensión', en: 'Dust' },
};

/**
 * Normalize and translate a category key or English disaster category name.
 */
export function translateDisasterCategory(category, lang = 'es') {
  if (!category) return '';
  const snake = String(category)
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const normalized = CATEGORY_ALIASES[snake] || snake;

  // Direct match
  if (DISASTER_CATEGORIES[normalized]) {
    return DISASTER_CATEGORIES[normalized][lang] || DISASTER_CATEGORIES[normalized].en;
  }

  // Plural/singular fallback
  const singular = normalized.endsWith('s') ? normalized.slice(0, -1) : normalized;
  const resolvedSingular = CATEGORY_ALIASES[singular] || singular;
  if (DISASTER_CATEGORIES[resolvedSingular]) {
    return DISASTER_CATEGORIES[resolvedSingular][lang] || DISASTER_CATEGORIES[resolvedSingular].en;
  }
  const plural = `${normalized}s`;
  const resolvedPlural = CATEGORY_ALIASES[plural] || plural;
  if (DISASTER_CATEGORIES[resolvedPlural]) {
    return DISASTER_CATEGORIES[resolvedPlural][lang] || DISASTER_CATEGORIES[resolvedPlural].en;
  }

  return category;
}

/**
 * Deterministically translate USGS earthquake titles, e.g.:
 * "M 5.2 - 14 km SSE of Guánica, Puerto Rico"
 * -> "Sismo M 5.2 a 14 km al SSE de Guánica, Puerto Rico"
 */
export function translateEarthquakeTitle(title, lang = 'es') {
  if (!title || typeof title !== 'string') return title;

  // Regex pattern for USGS format: M <mag> - <dist> km <DIR> of <Place>
  const match = title.match(/^M\s*([\d.]+)\s*-\s*([\d.]+)\s*km\s*([A-Z]+)\s+of\s+(.+)$/i);
  if (!match) return title;

  const [, mag, dist, dir, place] = match;
  const dirUpper = dir.toUpperCase();

  if (lang === 'es') {
    const dirEs = COMPASS_DIRECTIONS[dirUpper]?.es || `al ${dirUpper} de`;
    return `Sismo M ${mag} a ${dist} km ${dirEs} ${place}`;
  }

  // Default / English
  const dirEn = COMPASS_DIRECTIONS[dirUpper]?.en || `${dirUpper} of`;
  return `M ${mag} - ${dist} km ${dirEn} ${place}`;
}

/**
 * Translate weather descriptions, e.g. "scattered clouds" -> "Nubes dispersas"
 */
export function translateWeatherDescription(desc, lang = 'es') {
  if (!desc) return '';
  const key = String(desc).toLowerCase().trim();
  if (WEATHER_CONDITIONS[key]) {
    return WEATHER_CONDITIONS[key][lang] || WEATHER_CONDITIONS[key].en;
  }
  return desc;
}
