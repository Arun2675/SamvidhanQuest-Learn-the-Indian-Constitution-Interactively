import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import MapPage from './pages/MapPage.jsx';
import LevelPage from './pages/LevelPage.jsx';
import QuizPage from './pages/QuizPage.jsx';
import TutorPage from './pages/TutorPage.jsx';
import CasesPage from './pages/CasesPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link to="/" className="mt-4 inline-block text-indigo-600 underline dark:text-indigo-400">
        Back to the learning map
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<MapPage />} />
        <Route path="level/:levelId" element={<LevelPage />} />
        <Route path="level/:levelId/quiz" element={<QuizPage mode="quiz" />} />
        <Route path="level/:levelId/bonus" element={<QuizPage mode="bonus" />} />
        <Route path="tutor" element={<TutorPage />} />
        <Route path="cases" element={<CasesPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
