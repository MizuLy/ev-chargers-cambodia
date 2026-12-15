import { BrowserRouter, Route, Routes } from "react-router-dom";
import AdminPage from "./pages/admin/AdminPage";
import AutoDoctor from "./pages/AutoDoctor";
import Home from "./pages/Home";
import MapPage from "./pages/MapPage";
import PlacesTest from "./pages/PlacesTest";

export default function App() {
  // /test is a temporary Google Places experiment.
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/autodoctor" element={<AutoDoctor />} />
        <Route path="/admin/:section?" element={<AdminPage />} />
        <Route path="/test" element={<PlacesTest />} />
      </Routes>
    </BrowserRouter>
  );
}
