import { defineConfig } from 'vite';

/**
 * Vite 插件：在服务端抓取 COLG 页面，返回 HTML
 * - 处理重定向和 cookie（尝试绕过反爬）
 * - 如果爬取失败，前端会自动降级到预置数据
 */
function colgCrawlPlugin() {
  return {
    name: 'colg-crawl',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/colg')) {
          return next();
        }

        const urlObj = new URL(req.url, 'http://localhost');
        let path = urlObj.searchParams.get('path') || '';
        if (!path) {
          path = req.url.replace('/api/colg/', '').split('?')[0];
        }

        if (!path) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Missing path parameter' }));
          return;
        }

        import('https').then((https) => {
          const targetUrl = `https://bbs.colg.cn/${path}`;

          const fetchPage = (url, cookies, retryCount) => {
            if (retryCount > 3) {
              // 反爬触发，返回 503 让前端降级
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Anti-crawler triggered' }));
              return;
            }

            const headers = {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
              'Referer': 'https://bbs.colg.cn/',
            };
            if (cookies) {
              headers['Cookie'] = cookies;
            }

            const req2 = https.get(url, { headers, timeout: 15000 }, (response) => {
              const setCookies = response.headers['set-cookie'] || [];
              const newCookies = setCookies.map(c => c.split(';')[0]).join('; ');
              const allCookies = [cookies, newCookies].filter(Boolean).join('; ');

              // 反爬重定向：带 cookie 重试原 URL
              if (response.statusCode === 302 && response.headers.location &&
                  response.headers.location.includes('anticrawler')) {
                response.resume();
                fetchPage(url, allCookies, retryCount + 1);
                return;
              }

              // 普通重定向：跟随
              if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
                const location = response.headers.location;
                const redirectUrl = location.startsWith('http')
                  ? location
                  : new URL(location, url).href;
                response.resume();
                fetchPage(redirectUrl, allCookies, retryCount);
                return;
              }

              if (response.statusCode !== 200) {
                res.writeHead(response.statusCode, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: `HTTP ${response.statusCode}` }));
                return;
              }

              const chunks = [];
              response.on('data', chunk => chunks.push(chunk));
              response.on('end', () => {
                const data = Buffer.concat(chunks).toString('utf8');

                // 如果返回的是反爬验证页，带 cookie 重试
                if (data.includes('anticrawler') && allCookies) {
                  fetchPage(url, allCookies, retryCount + 1);
                  return;
                }

                res.writeHead(200, {
                  'Content-Type': 'text/html; charset=utf-8',
                  'Access-Control-Allow-Origin': '*'
                });
                res.end(data);
              });
            });

            req2.on('error', (err) => {
              res.writeHead(502, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: err.message }));
            });

            req2.on('timeout', () => {
              req2.destroy();
              res.writeHead(504, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Request timeout' }));
            });
          };

          // 预热：先请求首页拿 cookie
          const warmupUrl = 'https://bbs.colg.cn/forum.php';
          const r = https.get(warmupUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml',
              'Accept-Language': 'zh-CN,zh;q=0.9',
            },
            timeout: 10000,
          }, (resp) => {
            const setCookies = resp.headers['set-cookie'] || [];
            const warmupCookies = setCookies.map(c => c.split(';')[0]).join('; ');
            resp.resume();
            fetchPage(targetUrl, warmupCookies, 0);
          });
          r.on('error', () => fetchPage(targetUrl, '', 0));
          r.on('timeout', () => { r.destroy(); fetchPage(targetUrl, '', 0); });
        });
      });
    }
  };
}

export default defineConfig({
  // 使用相对路径，适配 GitHub Pages 子目录部署
  base: './',
  plugins: [colgCrawlPlugin()],
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
});
