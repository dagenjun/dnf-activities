/**
 * COLG 活动爬虫解析器
 * 从 https://bbs.colg.cn/thread-9121783-1-1.html 爬取活动数据
 * 
 * HTML 结构：
 * <table cellspacing="0" class="t_table" style="width:98%">
 *   <tr style="background-color:rgb(153, 50, 204)">
 *     <td>福利类型</td><td>福利地址</td><td>奖励领取须知</td><td>主要奖励</td><td>持续时间</td>
 *   </tr>
 *   <tr>
 *     <td><strong><font>【每日参与】</font>社区20周年庆</strong></td>
 *     <td><a href="...urlintercept&referer_url=https%3A%2F%2F...">...</a></td>
 *     ...
 *   </tr>
 */

// 通过 API 代理抓取 COLG 页面（兼容本地 Vite 代理和 GitHub Pages 部署）
function getColgUrl(path) {
  return `/api/colg?path=${encodeURIComponent(path)}`;
}

const COLG_THREAD_URL = getColgUrl('thread-9121783-1-1.html');

/**
 * 解析持续时间字符串为日期
 */
function parseDuration(duration) {
  const now = new Date();
  const startDate = now.toISOString().split('T')[0];

  if (!duration || duration === '-' || duration === '长期活动') {
    const endDate = new Date(now);
    endDate.setFullYear(endDate.getFullYear() + 1);
    return {
      startDate,
      endDate: endDate.toISOString().split('T')[0],
      isLongTerm: duration === '长期活动'
    };
  }

  // 解析 "-8月18日" 格式
  const match = duration.match(/(\d{1,2})月(\d{1,2})日/);
  if (match) {
    const month = parseInt(match[1]) - 1;
    const day = parseInt(match[2]);
    const year = now.getFullYear();
    const endDate = new Date(year, month, day);
    if (endDate < now) {
      endDate.setFullYear(year + 1);
    }
    return {
      startDate,
      endDate: endDate.toISOString().split('T')[0],
      isLongTerm: false
    };
  }

  const endDate = new Date(now);
  endDate.setFullYear(endDate.getFullYear() + 1);
  return {
    startDate,
    endDate: endDate.toISOString().split('T')[0],
    isLongTerm: false
  };
}

/**
 * 从 urlintercept 链接中提取真实 URL
 */
function extractRealUrl(href) {
  if (!href) return '';
  // 处理 COLG 的跳转链接: forum.php?mod=urlintercept&referer_url=https%3A%2F%2F...
  const match = href.match(/referer_url=([^&]+)/);
  if (match) {
    return decodeURIComponent(match[1]);
  }
  return href;
}

/**
 * 根据表头确定列索引映射
 */
function getColumnMap(headers) {
  const map = { titleIdx: 0, urlIdx: -1, descIdx: -1, rewardsIdx: -1, durationIdx: -1 };

  headers.forEach((h, i) => {
    if (h.includes('福利类型') || h.includes('活动类型')) {
      map.titleIdx = i;
    } else if (h.includes('福利地址') || h.includes('活动地址')) {
      map.urlIdx = i;
    } else if (h.includes('奖励领取须知') || h.includes('领取须知') || h.includes('参与方式')) {
      map.descIdx = i;
    } else if (h.includes('主要奖励') || h.includes('奖励')) {
      map.rewardsIdx = i;
    } else if (h.includes('持续时间') || h.includes('时间')) {
      map.durationIdx = i;
    }
  });

  return map;
}

/**
 * 从 HTML 中提取所有活动
 * 只解析 class="t_table" 的表格（COLG 活动表格专用类名）
 */
export function parseActivitiesFromHTML(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const activities = [];
  let idCounter = 1;

  // 只选择 t_table 类的表格（活动表格）
  const tables = doc.querySelectorAll('table.t_table');

  tables.forEach((table) => {
    const rows = table.querySelectorAll('tr');
    if (rows.length < 2) return;

    // 读取表头，确定列索引
    const headerCells = rows[0].querySelectorAll('td, th');
    const headers = Array.from(headerCells).map(c => c.textContent.trim());
    const colMap = getColumnMap(headers);

    // 判断是否是长期活动表（通过表头或上下文判断）
    const tableText = table.textContent;
    const isLongTermTable = tableText.includes('长期活动');

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const cells = row.querySelectorAll('td, th');
      if (cells.length < 3) continue;

      const getCell = (idx) => (idx >= 0 && idx < cells.length) ? cells[idx] : null;

      const typeCell = getCell(colMap.titleIdx);
      const urlCell = getCell(colMap.urlIdx);
      const descCell = getCell(colMap.descIdx);
      const rewardsCell = getCell(colMap.rewardsIdx);
      const durationCell = getCell(colMap.durationIdx);

      if (!typeCell) continue;

      const fullTitle = typeCell.textContent.trim();
      const categoryMatch = fullTitle.match(/【(.*?)】/);
      const category = categoryMatch ? categoryMatch[1] : (isLongTermTable ? '长期活动' : '限时活动');
      const title = fullTitle.replace(/【.*?】/g, '').replace(/NEW/, '').trim();

      // 跳过表头行和空行
      if (title.includes('福利类型') || title.includes('活动类型') || !title) continue;

      // 提取链接
      let url = '';
      if (urlCell) {
        const link = urlCell.querySelector('a');
        if (link) {
          url = extractRealUrl(link.getAttribute('href') || '');
        }
      }

      const description = descCell ? descCell.textContent.trim() : '';
      const rewards = rewardsCell ? rewardsCell.textContent.trim() : '';
      const duration = durationCell ? durationCell.textContent.trim() : '-';

      // 判断来源
      let source = 'official';
      if (url && (url.includes('colg.cn') || url.includes('hub.bbs.colg.cn'))) {
        source = 'colg';
      }

      const { startDate, endDate } = parseDuration(duration);

      activities.push({
        id: `colg-crawled-${idCounter++}`,
        title,
        startDate,
        endDate,
        source,
        url,
        description,
        rewards,
        category,
        crawledAt: Date.now()
      });
    }
  });

  return activities;
}

/**
 * 从 COLG 爬取活动数据
 * 如果爬取失败，自动降级到预置数据
 */
export async function crawlColgActivities() {
  try {
    const response = await fetch(COLG_THREAD_URL);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const html = await response.text();
    const activities = parseActivitiesFromHTML(html);

    if (activities.length === 0) {
      throw new Error('未解析到任何活动');
    }

    return {
      success: true,
      activities,
      count: activities.length,
      crawledAt: new Date().toISOString()
    };
  } catch (error) {
    console.error('Failed to crawl COLG activities:', error);
    // 爬取失败，返回预置数据作为降级
    const { colgActivities } = await import('./activity-data.js');
    return {
      success: false,
      error: error.message,
      activities: colgActivities.map(a => ({ ...a, crawledAt: Date.now() })),
      count: colgActivities.length,
      isFallback: true
    };
  }
}
