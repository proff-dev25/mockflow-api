import { Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { CreatorPage } from './pages/CreatorPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocsPage } from './pages/DocsPage';
import { EditorPage } from './pages/EditorPage';
import { MockDetailPage } from './pages/MockDetailPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/new" element={<EditorPage />} />
        <Route path="/m/:slug" element={<MockDetailPage />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route path="/docs/*" element={<DocsPage />} />
        <Route path="/creator" element={<CreatorPage />} />
        <Route path="/about" element={<CreatorPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Shell>
  );
}
