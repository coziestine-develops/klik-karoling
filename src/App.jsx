import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Create from './pages/Create';
import Success from './pages/Success';
import Ngaroling from './pages/Ngaroling';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import NotFound from './pages/NotFound';
import Manage from './pages/Manage';
import MyPages from './pages/MyPages';

/** Scrolls to in-page anchors such as /#paano-ito-gumagana, and resets scroll on route change. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/create" element={<Create />} />
          <Route path="/success/:slug" element={<Success />} />
          <Route path="/manage/:slug" element={<Manage />} />
          <Route path="/my" element={<MyPages />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        {/* The public viewing page has its own minimal layout. */}
        <Route path="/n/:slug" element={<Ngaroling />} />
      </Routes>
    </>
  );
}
