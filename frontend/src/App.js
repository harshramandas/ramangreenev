import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Landing from "@/pages/Landing";
import Admin from "@/pages/Admin";
import AdminModels from "@/pages/AdminModels";
import ModelDetail from "@/pages/ModelDetail";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/models/:id" element={<ModelDetail />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/models" element={<AdminModels />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
