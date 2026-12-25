// Demo mode: no database or server needed. All data lives in this browser (localStorage).
const KEY = "stayfinder-demo";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function seed() {
  const stay = (id, title, city, price, maxGuests, img) => ({
    _id: id, title, city, pricePerNight: price, maxGuests, bedrooms: 2,
    address: `Main Road, ${city}`, description: `A comfortable stay in ${city}.`,
    amenities: ["WiFi", "Parking"], images: [`/stays/${img}.jpg`], hostName: "Demo Seller", owner: "seller",
  });
  return {
    users: [
      { _id: "admin", name: "Admin", email: "admin@stayfinder.com", password: "admin123", role: "admin" },
      { _id: "seller", name: "Demo Seller", email: "seller@stayfinder.com", password: "seller123", role: "seller" },
    ],
    properties: [
      stay("p1", "Hill House", "Murree", 9000, 6, "hill-house"),
      stay("p2", "White Villa", "Lahore", 15000, 8, "white-villa"),
      stay("p3", "Wood Loft", "Islamabad", 7000, 3, "wood-loft"),
      stay("p4", "Sea Lounge", "Karachi", 11000, 4, "sea-lounge"),
    ],
    bookings: [],
  };
}

const load = () => JSON.parse(localStorage.getItem(KEY)) || seed();
const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));
const fail = (error, status = 400) => { throw { response: { status, data: { error } } }; };
const safe = ({ password, ...u }) => u;

// Runs fn against the stored data, saves it, and returns an axios-like response.
const run = async (fn) => {
  const db = load();
  const data = fn(db);
  try { save(db); } catch { fail("Browser storage is full. Use fewer or smaller photos."); }
  return { data };
};

const me = (db) => db.users.find((u) => u._id === localStorage.getItem("token")) || null;
const need = (db, ...roles) => {
  const u = me(db);
  if (!u) fail("Please log in.", 401);
  if (roles.length && !roles.includes(u.role)) fail("Not allowed.", 403);
  return u;
};
const overlaps = (b, id, from, to) =>
  b.property === id && b.status === "confirmed" && new Date(b.checkIn) < new Date(to) && new Date(b.checkOut) > new Date(from);
const withProperty = (db, b) => ({ ...b, property: db.properties.find((p) => p._id === b.property) || null });
const ownProperty = (db, id) => {
  const u = need(db, "seller", "admin");
  const p = db.properties.find((x) => x._id === id);
  if (!p) fail("Property not found", 404);
  if (u.role !== "admin" && p.owner !== u._id) fail("You can only change your own properties.", 403);
  return p;
};

// Auth
export const registerRequest = ({ name, email, password, role }) => run((db) => {
  const mail = email.trim().toLowerCase();
  if (password.length < 6) fail("Password must be at least 6 characters.");
  if (db.users.some((u) => u.email === mail)) fail("An account with this email already exists.", 409);
  const user = { _id: uid(), name, email: mail, password, role: role === "seller" ? "seller" : "guest" };
  db.users.unshift(user);
  return { token: user._id, user: safe(user) };
});
export const loginRequest = ({ email, password }) => run((db) => {
  const user = db.users.find((u) => u.email === email.trim().toLowerCase() && u.password === password);
  if (!user) fail("Incorrect email or password.", 401);
  return { token: user._id, user: safe(user) };
});
export const getMeRequest = () => run((db) => safe(need(db)));

// Properties
export const searchProperties = (q = {}) => run((db) => {
  const properties = db.properties.filter((p) =>
    (!q.city || p.city.toLowerCase().includes(q.city.toLowerCase())) &&
    (!q.guests || p.maxGuests >= Number(q.guests)) &&
    (!q.minPrice || p.pricePerNight >= Number(q.minPrice)) &&
    (!q.maxPrice || p.pricePerNight <= Number(q.maxPrice)) &&
    (!q.q || `${p.title} ${p.description} ${p.city}`.toLowerCase().includes(q.q.toLowerCase())) &&
    (!q.checkIn || !q.checkOut || !db.bookings.some((b) => overlaps(b, p._id, q.checkIn, q.checkOut))));
  return { count: properties.length, properties };
});
export const getProperty = (id) => run((db) => db.properties.find((p) => p._id === id) || fail("Property not found", 404));
export const getMyProperties = () => run((db) => {
  const u = need(db, "seller", "admin");
  return { properties: db.properties.filter((p) => p.owner === u._id) };
});
export const createProperty = (data) => run((db) => {
  const p = { ...data, _id: uid(), owner: need(db, "seller", "admin")._id };
  db.properties.unshift(p);
  return p;
});
export const updatePropertyRequest = (id, { _id, owner, ...data }) => run((db) => Object.assign(ownProperty(db, id), data));
export const deletePropertyRequest = (id) => run((db) => {
  ownProperty(db, id);
  db.properties = db.properties.filter((p) => p._id !== id);
  return {};
});

// Bookings
export const getPropertyBookings = (id) => run((db) => db.bookings.filter((b) => b.property === id && b.status === "confirmed"));
export const createBooking = (d) => run((db) => {
  const p = db.properties.find((x) => x._id === d.property) || fail("Property not found", 404);
  const nights = Math.round((new Date(d.checkOut) - new Date(d.checkIn)) / 86400000);
  if (!(nights > 0)) fail("Check-out must be after check-in");
  if (new Date(d.checkIn) < new Date(new Date().toDateString())) fail("Check-in date cannot be in the past");
  if (Number(d.guests) > p.maxGuests) fail(`Maximum ${p.maxGuests} guests`);
  if (db.bookings.some((b) => overlaps(b, p._id, d.checkIn, d.checkOut))) fail("Selected dates are no longer available for this property", 409);
  const booking = { ...d, _id: uid(), totalPrice: nights * p.pricePerNight, status: "confirmed" };
  db.bookings.unshift(booking);
  return booking;
});
export const getGuestBookings = (email) => run((db) =>
  db.bookings.filter((b) => b.guestEmail.toLowerCase() === email.toLowerCase()).map((b) => withProperty(db, b)));
export const getSellerBookings = () => run((db) => {
  const u = need(db, "seller", "admin");
  const all = db.bookings.map((b) => withProperty(db, b));
  return { bookings: u.role === "admin" ? all : all.filter((b) => b.property?.owner === u._id) };
});
export const cancelBooking = (id) => run((db) => {
  const b = db.bookings.find((x) => x._id === id) || fail("Booking not found", 404);
  b.status = "cancelled";
  return b;
});

// Admin
export const getOverview = () => run((db) => {
  need(db, "admin");
  return {
    users: db.users.length,
    sellers: db.users.filter((u) => u.role === "seller").length,
    properties: db.properties.length,
    bookings: db.bookings.filter((b) => b.status === "confirmed").length,
  };
});
export const getAllUsers = () => run((db) => { need(db, "admin"); return { users: db.users.map(safe) }; });
export const updateUserRole = (id, role) => run((db) => {
  if (need(db, "admin")._id === id) fail("You can't change your own role.");
  const u = db.users.find((x) => x._id === id) || fail("User not found.", 404);
  u.role = role;
  return safe(u);
});
export const deleteUserRequest = (id) => run((db) => {
  if (need(db, "admin")._id === id) fail("You can't delete your own account.");
  db.users = db.users.filter((u) => u._id !== id);
  db.properties = db.properties.filter((p) => p.owner !== id);
  return {};
});

// Photo upload: shrink each image and keep it as a data URL.
async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 900 / img.width);
  const canvas = document.createElement("canvas");
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

const api = {
  defaults: { headers: { common: {} } },
  post: async (_path, form) => ({ data: { urls: await Promise.all(form.getAll("images").map(shrink)) } }),
};
export default api;

export const changePassword = (current, next) => run((db) => {
  const u = need(db);
  if (u.password !== current) fail("Current password is incorrect.");
  if (next.length < 6) fail("New password must be at least 6 characters.");
  u.password = next;
  return {};
});

export const updateProfile = ({ name, email, phone, city, password }) => run((db) => {
  const u = need(db);
  const mail = email.trim().toLowerCase();
  if (!name.trim() || !mail) fail("Name and email are required.");
  if (mail !== u.email) {
    if (password !== u.password) fail("Enter your current password to change the email.");
    if (db.users.some((x) => x.email === mail)) fail("This email is already used.", 409);
    db.bookings.forEach((b) => { if (b.guestEmail.toLowerCase() === u.email) b.guestEmail = mail; });
  }
  db.properties.forEach((p) => { if (p.owner === u._id && p.hostName === u.name) p.hostName = name.trim(); });
  Object.assign(u, { name: name.trim(), email: mail, phone, city });
  return safe(u);
});

export const createUser = ({ name, email, password, role }) => run((db) => {
  need(db, "admin");
  const mail = email.trim().toLowerCase();
  if (password.length < 6) fail("Password must be at least 6 characters.");
  if (db.users.some((u) => u.email === mail)) fail("An account with this email already exists.", 409);
  const user = { _id: uid(), name: name.trim(), email: mail, password, role };
  db.users.unshift(user);
  return safe(user);
});
