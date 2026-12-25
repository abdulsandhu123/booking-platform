// Two sample pictures shown when a listing has no uploaded photos.
// Files live in public/stays/. The first picture differs for every kind.
const SETS = {
  studio: ["studio-white", "green-bedroom"],
  apartment: ["lounge", "studio-white"],
  sea: ["sea-lounge", "blue-bedroom"],
  cottage: ["hill-house", "wood-loft"],
  room: ["green-bedroom", "lounge"],
  house: ["white-villa", "blue-bedroom"],
};

export function fallbackArt({ title = "", city = "" } = {}) {
  const t = `${title} ${city}`.toLowerCase();
  let kind = "house";
  if (/murree|cottage|hill|swat|hunza|nathia/.test(t)) kind = "cottage";
  else if (/karachi|sea|beach|clifton|gwadar/.test(t)) kind = "sea";
  else if (/room/.test(t)) kind = "room";
  else if (/apartment|flat|bhk|dha/.test(t)) kind = "apartment";
  else if (/lahore|studio|market|multan|peshawar/.test(t)) kind = "studio";
  return SETS[kind].map((name) => `/stays/${name}.jpg`);
}
