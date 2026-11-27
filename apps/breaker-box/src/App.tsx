import { Navigate, Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { HireListPage } from './pages/HireListPage';
import { HomePage } from './pages/HomePage';
import { LoadListPage } from './pages/LoadListPage';
import { RewirePage } from './pages/RewirePage';
import { SingleLinePage } from './pages/SingleLinePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/loads" element={<LoadListPage />} />
      <Route path="/rewire" element={<RewirePage />} />
      <Route path="/single-line" element={<SingleLinePage />} />
      <Route path="/hire-list" element={<HireListPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
