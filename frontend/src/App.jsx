import { MotionConfig } from 'framer-motion';
import HomePage from './pages/HomePage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HomePage />
    </MotionConfig>
  );
}
