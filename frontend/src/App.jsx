import { MotionConfig } from 'framer-motion';
import ErrorBoundary from './components/ErrorBoundary';
import HomePage from './pages/HomePage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <HomePage />
      </ErrorBoundary>
    </MotionConfig>
  );
}
