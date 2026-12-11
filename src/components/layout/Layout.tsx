import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { ScrollProgress } from '../motion/ScrollProgress';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <ScrollProgress />
      <Navbar />
      <motion.main
        className="flex-1"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      >
        {children}
      </motion.main>
      <Footer />
    </div>
  );
}
