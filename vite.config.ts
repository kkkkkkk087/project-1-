import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { exec } from 'child_process'

// Custom plugin to run our Python scraper on demand
const fetchPlugin = () => {
  return {
    name: 'run-python-scraper',
    configureServer(server: any) {
      server.middlewares.use('/api/fetch', (_req: any, res: any) => {
        exec('python tools/fetch_articles.py', (error, _stdout, _stderr) => {
          if (error) {
            console.error(`Error: ${error.message}`);
            res.statusCode = 500;
            res.end(JSON.stringify({ error: error.message }));
            return;
          }
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: true, message: 'Fetched successfully' }));
        });
      });
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), fetchPlugin()],
})
