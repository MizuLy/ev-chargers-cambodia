import Home from "./pages/Home";
import PlacesTest from "./pages/PlacesTest";

export default function App() {
  // No router in this app; /test is a temporary Google Places experiment.
  if (window.location.pathname === "/test") return <PlacesTest />;
  return <Home />;
}
