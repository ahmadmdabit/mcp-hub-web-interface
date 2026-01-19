const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const serve = require('koa-static');
const fetch = require('node-fetch');
const path = require('path');

const app = new Koa();
const PORT = 6600;
const MCP_HUB_URL = 'http://localhost:3000';

// Body parser middleware
app.use(bodyParser());

// Logger middleware
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  console.log(`${ctx.method} ${ctx.url} - ${ms}ms`);
});

// API middleware
app.use(async (ctx, next) => {
  // GET /api/servers
  if (ctx.path === '/api/servers' && ctx.method === 'GET') {
    try {
      const response = await fetch(`${MCP_HUB_URL}/api/servers`);
      
      if (!response.ok) {
        ctx.status = response.status;
        ctx.body = { error: `MCP Hub returned ${response.status}` };
        return;
      }

      const data = await response.json();
      ctx.type = 'application/json';
      ctx.body = data;
    } catch (error) {
      console.error('Api error:', error.message);
      ctx.status = 502;
      ctx.body = { 
        error: 'Failed to connect to MCP Hub',
        details: error.message 
      };
    }
  }
  // POST endpoints
  else if (ctx.method === 'POST' && ctx.path.startsWith('/api/servers/')) {
    try {
      const body = ctx.request.body || {};
      const queryString = ctx.querystring ? `?${ctx.querystring}` : '';
      const response = await fetch(`${MCP_HUB_URL}${ctx.path}${queryString}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        ctx.status = response.status;
        ctx.body = { error: `MCP Hub returned ${response.status}` };
        return;
      }

      const data = await response.json();
      ctx.type = 'application/json';
      ctx.body = data;
    } catch (error) {
      console.error('Api error:', error.message);
      ctx.status = 502;
      ctx.body = { 
        error: 'Failed to connect to MCP Hub',
        details: error.message 
      };
    }
  } else {
    await next();
  }
});

// Static files middleware
app.use(serve(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`MCP Hub Web Interface running on http://localhost:${PORT}`);
  console.log(`Forwarding /api/servers to ${MCP_HUB_URL}/api/servers`);
});
