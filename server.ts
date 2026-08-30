import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { CLEAN_WORK_ORDERS, CLEAN_DEALS, DEFAULT_AUDIT } from './src/data/cleaner';
import { processBIQuery, generateLeadershipBriefing } from './src/server/geminiService';
import { testMondayConnection, executeMondayGraphQLQuery } from './src/server/mondayService';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY')
    });
  });

  // Get Clean Data & Audit Summary
  app.get('/api/data', (req, res) => {
    res.json({
      workOrders: CLEAN_WORK_ORDERS,
      deals: CLEAN_DEALS,
      audit: DEFAULT_AUDIT
    });
  });

  // Business Intelligence Chat Endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const { query, history = [] } = req.body;
      if (!query || typeof query !== 'string') {
        res.status(400).json({ error: 'Query string is required' });
        return;
      }

      const response = await processBIQuery(
        query,
        CLEAN_WORK_ORDERS,
        CLEAN_DEALS,
        DEFAULT_AUDIT,
        Array.isArray(history) ? history : []
      );

      res.json(response);
    } catch (error: any) {
      console.error('Chat endpoint error:', error);
      res.status(500).json({ error: error.message || 'Internal BI Server Error' });
    }
  });

  // Leadership Briefing Generator
  app.post('/api/briefing', async (req, res) => {
    try {
      const { timeframe = 'FY25-26 Q3/Q4', sector = 'All Sectors' } = req.body;
      const briefing = await generateLeadershipBriefing(
        timeframe,
        sector,
        CLEAN_WORK_ORDERS,
        CLEAN_DEALS,
        DEFAULT_AUDIT
      );
      res.json(briefing);
    } catch (error: any) {
      console.error('Briefing endpoint error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate briefing' });
    }
  });

  // Monday.com Connector Endpoints
  app.post('/api/monday/test-connection', async (req, res) => {
    try {
      const { apiKey } = req.body;
      const result = await testMondayConnection(apiKey);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post('/api/monday/query', async (req, res) => {
    try {
      const { apiKey, query, variables } = req.body;
      const result = await executeMondayGraphQLQuery(apiKey, query, variables);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development vs static build for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Skylark BI Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
