import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './context/AppContext';
import { BottomNav, LoadingLoro, Screen } from './components/ui';
import Welcome from './pages/Welcome';
import Profiles from './pages/Profiles';
import ProfileForm from './pages/ProfileForm';
import Home from './pages/Home';
import Topics from './pages/Topics';
import Words from './pages/Words';
import Session from './pages/Session';
import WordBook from './pages/WordBook';
import Progress from './pages/Progress';
import Settings from './pages/Settings';
import Stories from './pages/Stories';
import StoryPlayer from './pages/StoryPlayer';
import Stickers from './pages/Stickers';
import ParentCorner from './pages/parents/ParentCorner';
import { Certificate, PrintColour, PrintReport } from './pages/parents/PrintPages';
import MakeScene from './pages/MakeScene';
import { ColouringBook, ColouringPage } from './pages/Colouring';
import ArtGallery from './pages/ArtGallery';

/** Phone-sized stage on desktop, full screen on phones. */
function PhoneFrame({ children }) {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-[radial-gradient(circle_at_20%_10%,#dcebff,transparent_45%),radial-gradient(circle_at_85%_90%,#fff3cc,transparent_40%)] bg-cream sm:p-6">
      <div className="relative h-full w-full overflow-hidden bg-cream sm:h-[min(880px,calc(100dvh-3rem))] sm:w-[410px] sm:rounded-[3rem] sm:border-[10px] sm:border-ink sm:shadow-[0_30px_80px_-20px_rgba(27,37,80,0.45)]">
        {children}
      </div>
    </div>
  );
}

/** Screens that need an active child profile. */
function RequireChild() {
  const { childId, child, childLoading } = useApp();
  if (!childId) return <Navigate to="/profiles" replace />;
  if (childLoading && !child) {
    return (
      <Screen>
        <LoadingLoro />
      </Screen>
    );
  }
  if (!child) return <Navigate to="/profiles" replace />;
  return <Outlet />;
}

function WithNav() {
  return (
    <>
      <Outlet />
      <BottomNav />
    </>
  );
}

function StartRoute() {
  const { childId } = useApp();
  return childId ? <Navigate to="/home" replace /> : <Welcome />;
}

export default function App() {
  // Printable pages (report, certificates) use the whole page, not the phone frame.
  const path = useLocation().pathname;
  if (path === '/art') return <ArtGallery />;
  if (path.startsWith('/print/')) {
    return (
      <Routes>
        <Route element={<RequireChild />}>
          <Route path="/print/report" element={<PrintReport />} />
          <Route path="/print/certificate" element={<Certificate />} />
          <Route path="/print/colour/:word" element={<PrintColour />} />
        </Route>
      </Routes>
    );
  }
  return (
    <PhoneFrame>
      <Routes>
        <Route path="/" element={<StartRoute />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/profiles" element={<Profiles />} />
        <Route path="/profiles/new" element={<ProfileForm />} />
        <Route path="/profiles/:id/edit" element={<ProfileForm />} />
        <Route element={<RequireChild />}>
          <Route element={<WithNav />}>
            <Route path="/home" element={<Home />} />
            <Route path="/learn" element={<Topics />} />
            <Route path="/learn/:category" element={<Words />} />
            <Route path="/words" element={<WordBook />} />
            <Route path="/progress" element={<Progress />} />
          </Route>
          <Route path="/settings" element={<Settings />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/stories/:storyId" element={<StoryPlayer />} />
          <Route path="/stickers" element={<Stickers />} />
          <Route path="/parents" element={<ParentCorner />} />
          <Route path="/play/scene" element={<MakeScene />} />
          <Route path="/play/colour" element={<ColouringBook />} />
          <Route path="/play/colour/:word" element={<ColouringPage />} />
          <Route path="/practice/:sessionId" element={<Session />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PhoneFrame>
  );
}
