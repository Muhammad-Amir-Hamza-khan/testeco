
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Use '.' instead of process.cwd() to avoid TypeScript errors regarding the 'process' type in some environments.
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react()],
    define: {
      // Maps process.env.API_KEY to Vite's environment variables 
      // for compatibility with the required GenAI SDK initialization.
      'process.env.API_KEY': JSON.stringify(env.VITE_API_KEY || env.API_KEY)
    },
    server: {
      port: 5173,
      strictPort: true
    }
  };
});
