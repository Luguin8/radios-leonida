export type Station = { id: string; name: string; genre: string; color: string };

// El orden de esta lista es el orden de "siguiente" y "anterior".
export const STATIONS: Station[] = [
  { id: 'vcrr', name: 'VCRR', genre: 'Rap actual', color: '#7c2d12' },
  { id: 'dirty-south', name: 'Dirty South Classics', genre: 'Rap sureño clásico', color: '#3f6212' },
  { id: 'honey', name: 'Honey FM', genre: 'R&B y soul', color: '#a16207' },
  { id: 'cocoteo', name: 'Cocoteo FM', genre: 'Latina moderna', color: '#0f766e' },
  { id: 'la-ola', name: 'Radio La Ola', genre: 'Salsa y clásicos latinos', color: '#1d4ed8' },
  { id: 'afrobank', name: 'AfroBank FM', genre: 'Música africana', color: '#166534' },
  { id: 'v-rock', name: 'V-Rock', genre: 'Rock clásico y hard rock', color: '#991b1b' },
  { id: 'flash', name: 'Flash FM', genre: 'Pop', color: '#a21caf' },
  { id: 'vice-city', name: 'Vice City FM', genre: 'Pop de los 80', color: '#6d28d9' },
  { id: 'emotion', name: 'Emotion 98.3', genre: 'Soft rock', color: '#9f1239' },
  { id: 'worldwide', name: 'Worldwide FM', genre: 'Jazz, soul y mundo', color: '#155e75' },
];
