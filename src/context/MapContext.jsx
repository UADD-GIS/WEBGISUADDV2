import { createContext, useContext, useRef, useState } from "react";

const MapContext = createContext(null);

export function MapProvider({ children }) {
  const [mapState, setMapState] = useState({ map: null, view: null, ready: false });
  const serviceCacheRef = useRef({});

  return (
    <MapContext.Provider
      value={{
        ...mapState,
        setMapState,
        serviceCacheRef
      }}
    >
      {children}
    </MapContext.Provider>
  );
}

export function useMapContextValue() {
  const ctx = useContext(MapContext);
  if (!ctx) throw new Error("useMapContextValue must be used inside MapProvider");
  return ctx;
}
