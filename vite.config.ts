import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** A production build without Supabase settings would silently talk to localhost. Say so loudly. */
function requireSupabaseEnv(): Plugin {
  return {
    name: 'require-supabase-env',
    apply: 'build',
    configResolved(config) {
      const env = loadEnv(config.mode, process.cwd(), 'VITE_');
      const missing = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'].filter(
        (key) => !env[key] && !process.env[key],
      );
      if (missing.length > 0) {
        config.logger.warn(
          `\n[moneyestate] ${missing.join(' and ')} not set. This build will NOT be able to reach the database.\n` +
            '            Set them in your host (Vercel / Cloudflare Pages) environment variables, then redeploy.\n',
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), requireSupabaseEnv()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          zod: ['zod'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
