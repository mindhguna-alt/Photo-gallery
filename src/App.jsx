import { Routes, Route } from 'react-router-dom';
import CreatePage from './pages/CreatePage.jsx';
import GalleryPage from './pages/GalleryPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<CreatePage />} />
      <Route path="/g" element={<GalleryPage />} />
      <Route path="*" element={<CreatePage />} />
    </Routes>
  );
}
