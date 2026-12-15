import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_BASE;

// One shared request per list for the whole app (also survives React StrictMode's double mount in dev).
const requests = {};
const load = (path) => {
  requests[path] ??= fetch(`${API}/api/${path}`)
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load stations (${r.status})`);
      return r.json();
    })
    .catch((e) => {
      delete requests[path];
      throw e;
    });
  return requests[path];
};

export default function useStations(path = "ev-stations") {
  const [state, setState] = useState({ stations: [], error: "" });

  useEffect(() => {
    let active = true;
    load(path)
      .then((stations) => active && setState({ stations, error: "" }))
      .catch((e) => active && setState({ stations: [], error: e.message }));
    return () => {
      active = false;
    };
  }, [path]);

  return state;
}
