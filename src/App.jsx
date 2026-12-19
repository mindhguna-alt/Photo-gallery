import { Routes, Route } from 'react-router-dom';
import CreatePage from './pages/CreatePage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import GalleryPage from './pages/GalleryPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<CreatePage />} />
      <Route path="/g" element={<GalleryPage />} />
      <Route path="/history" element={<HistoryPage />} />
      <Route path="*" element={<CreatePage />} />
    </Routes>
  );
}
