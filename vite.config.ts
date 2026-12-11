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
        (key) => !env[key] && !process.env[key] && !process.env[key.replace('VITE_', '')],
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

/** Hosts often get the un-prefixed names (SUPABASE_URL). Accept those too; both values are public by design. */
const fromHost = (name: string) => process.env[`VITE_${name}`] || process.env[name] || '';
const hostEnv: Record<string, string> = {};
if (!process.env.VITE_SUPABASE_URL && process.env.SUPABASE_URL) {
  hostEnv['import.meta.env.VITE_SUPABASE_URL'] = JSON.stringify(fromHost('SUPABASE_URL'));
}
if (!process.env.VITE_SUPABASE_ANON_KEY && process.env.SUPABASE_ANON_KEY) {
  hostEnv['import.meta.env.VITE_SUPABASE_ANON_KEY'] = JSON.stringify(fromHost('SUPABASE_ANON_KEY'));
}

export default defineConfig({
  define: hostEnv,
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
