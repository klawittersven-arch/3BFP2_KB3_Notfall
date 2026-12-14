// Nur für Tests: Nachbau des Durable-Object-Speichers (get, put einzeln oder als Objekt, delete, deleteAll, list, setAlarm)
export function neuerSpeicher() {
  const m = new Map();
  return {
    karte: m,
    get: async (k) => structuredClone(m.get(k)),
    put: async (k, v) => {
      if (k && typeof k === 'object') { for (const [a, b] of Object.entries(k)) m.set(a, structuredClone(b)); return; }
      m.set(k, structuredClone(v));
    },
    delete: async (k) => { if (Array.isArray(k)) { let n = 0; for (const x of k) if (m.delete(x)) n++; return n; } return m.delete(k); },
    deleteAll: async () => m.clear(),
    list: async (o = {}) => {
      let k = [...m.keys()].filter((x) => !o.prefix || x.startsWith(o.prefix)).sort();
      if (o.reverse) k.reverse();
      if (o.limit) k = k.slice(0, o.limit);
      return new Map(k.map((x) => [x, structuredClone(m.get(x))]));
    },
    setAlarm: async () => {},
  };
}
