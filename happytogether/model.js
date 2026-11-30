export const PEOPLE = Object.freeze({
  'blacklightruleseven@gmail.com': 'gennady',
  'lindsay.kuhn@gmail.com': 'lindsay'
});
export const fields = ['type','title','body','location','threshold','status','date','link','photo','source','planStatus','completedAt'];
export function actorFor(user) {
  return user?.emailVerified ? PEOPLE[user.email?.toLowerCase()] || null : null;
}
export function content(record) {
  return Object.fromEntries(fields.map(key => [key, record[key] ?? '']));
}
export function changesBetween(before, after) {
  const old = new Map(before.map(r => [r.id, r]));
  const next = new Map(after.map(r => [r.id, r]));
  return [...new Set([...old.keys(), ...next.keys()])].flatMap(id => {
    const a=old.get(id), b=next.get(id);
    if(a && b && JSON.stringify(content(a))===JSON.stringify(content(b)))return [];
    return [{id, before:a || null, after:b || null}];
  });
}
export function assertRevision(existing, expected) {
  if(expected ? !existing || existing.revision !== expected.revision : !!existing)
    throw Error('This note changed on another device. Reopen it before saving.');
}
export function validateContent(r) {
  const bounds={title:160,body:6000,location:500,threshold:300,date:10,link:2000,photo:600000,source:100,completedAt:40};
  for(const [key,max] of Object.entries(bounds)) if(typeof r[key]!=='string'||r[key].length>max)throw Error('Invalid or oversized '+key+'.');
  if(!r.title.trim() || !['location','stock','plan','memory'].includes(r.type) || !['check','need','low','have'].includes(r.status) || !['planned','done','someday'].includes(r.planStatus))throw Error('Invalid note.');
  if(r.link){const u=new URL(r.link);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('Use a normal website link.');}
  if(r.photo&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo))throw Error('Invalid photo.');
  if(r.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date))throw Error('Invalid date.');
  return r;
}

const placeKey = name => name.toLowerCase();
const placeOrder = new Intl.Collator('en', {numeric:true}).compare;
const validPlaceName = (name, max) => typeof name === 'string'
  && name.trim() === name && name.length > 0 && name.length <= max
  && !/[›\u0000-\u001f]/u.test(name);

export function readPlaces(value) {
  let rooms;
  try { rooms = JSON.parse(value || '[]'); } catch { return []; }
  if (!Array.isArray(rooms)) return [];
  return rooms.filter(room => room && validPlaceName(room.name, 80)
    && placeKey(room.name) !== 'online' && Array.isArray(room.spots))
    .map(room => ({name: room.name, spots: room.spots.filter(spot => validPlaceName(spot, 120))}));
}

export function mergePlaces(rooms, additions) {
  const next = new Map(rooms.map(({name, spots}) => [placeKey(name), {name, spots:[...spots]}]));
  for (const {name, spots} of additions) {
    const key = placeKey(name);
    const room = next.get(key) || {name, spots:[]};
    const known = new Set(room.spots.map(placeKey));
    for (const spot of spots) {
      if (known.has(placeKey(spot))) continue;
      room.spots.push(spot);
      known.add(placeKey(spot));
    }
    room.spots.sort(placeOrder);
    next.set(key, room);
  }
  return [...next.values()].sort((a, b) => placeOrder(a.name, b.name));
}

export function parsePlaceImport(value) {
  const error = 'Choose a valid rooms and spots JSON file.';
  let rooms;
  try { rooms = JSON.parse(value); } catch { throw Error(error); }
  if (!Array.isArray(rooms) || !rooms.length || !rooms.every(room => room
    && validPlaceName(room.name, 80) && placeKey(room.name) !== 'online'
    && Array.isArray(room.spots) && room.spots.every(spot => validPlaceName(spot, 120)))) {
    throw Error(error);
  }
  return rooms;
}

export function applyPlaceChange(rooms, {kind, room, spot = ''}) {
  if (!validPlaceName(room, 80) || placeKey(room) === 'online'
    || (spot && !validPlaceName(spot, 120))) {
    throw Error('Use a room or spot name without the › symbol. Online is already built in.');
  }
  if (kind === 'add') return mergePlaces(rooms, [{name:room, spots:spot ? [spot] : []}]);
  if (kind !== 'remove') throw Error('Unknown place change.');
  return rooms.filter(entry => spot || placeKey(entry.name) !== placeKey(room))
    .map(({name, spots}) => ({
      name,
      spots:placeKey(name) === placeKey(room)
        ? spots.filter(value => placeKey(value) !== placeKey(spot))
        : [...spots]
    }));
}
