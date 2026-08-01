/**
 * DNF Activity Store - 活动数据管理
 * 数据来源：https://bbs.colg.cn/thread-9121783-1-1.html
 */

import { colgActivities } from './activity-data.js';
import { crawlColgActivities } from './colg-parser.js';

const STORAGE_KEY = 'dnf_activities';
const BLACKLIST_KEY = 'dnf_blacklist';
const CRAWL_CACHE_KEY = 'dnf_crawl_cache';

class ActivityStore {
  constructor() {
    this.activities = this.load();
    this.blacklist = this.loadBlacklist();
  }

  load() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
      this.save(colgActivities);
      return colgActivities;
    } catch (e) {
      console.error('Failed to load activities:', e);
      return [];
    }
  }

  save(activities) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activities || this.activities));
    } catch (e) {
      console.error('Failed to save activities:', e);
    }
  }

  // ========== 黑名单管理 ==========
  // 黑名单存储完整活动对象，基于标题匹配（标题在爬取和降级数据中一致）

  loadBlacklist() {
    try {
      const data = localStorage.getItem(BLACKLIST_KEY);
      if (!data) return [];
      const parsed = JSON.parse(data);
      // 兼容旧格式（纯 id 数组）→ 迁移为对象格式
      if (parsed.length > 0 && typeof parsed[0] === 'string') {
        return parsed.map(id => {
          const act = colgActivities.find(a => a.id === id);
          return act ? { title: act.title, id, source: act.source } : { title: id, id, source: 'unknown' };
        });
      }
      return parsed;
    } catch (e) {
      return [];
    }
  }

  saveBlacklist() {
    try {
      localStorage.setItem(BLACKLIST_KEY, JSON.stringify(this.blacklist));
    } catch (e) {
      console.error('Failed to save blacklist:', e);
    }
  }

  getBlacklist() {
    return [...this.blacklist];
  }

  /**
   * 检查标题是否在黑名单中
   */
  isBlacklisted(title) {
    if (!title) return false;
    return this.blacklist.some(b => b.title === title);
  }

  /**
   * 将活动加入黑名单（存储完整对象用于显示）
   */
  addToBlacklist(activity) {
    if (!activity || !activity.title) return;
    if (!this.isBlacklisted(activity.title)) {
      this.blacklist.push({
        title: activity.title,
        id: activity.id,
        source: activity.source,
        endDate: activity.endDate,
        url: activity.url
      });
      this.saveBlacklist();
    }
  }

  removeFromBlacklist(title) {
    this.blacklist = this.blacklist.filter(b => b.title !== title);
    this.saveBlacklist();
  }

  clearBlacklist() {
    this.blacklist = [];
    this.saveBlacklist();
  }

  // ========== 活动 CRUD ==========

  getAll() {
    return this.activities;
  }

  getBySource(source) {
    if (source === 'all') {
      return this.activities;
    }
    return this.activities.filter(a => a.source === source);
  }

  getActive(source = 'all') {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    let activities = this.getBySource(source);
    // 过滤黑名单中的活动（基于标题）
    activities = activities.filter(a => !this.isBlacklisted(a.title));
    const active = activities.filter(a => a.endDate >= today);
    const expired = activities.length - active.length;

    return { activities: active, expiredCount: expired };
  }

  add(activity) {
    const newActivity = {
      ...activity,
      id: String(Date.now()),
      createdAt: Date.now()
    };
    this.activities.unshift(newActivity);
    this.save();
    return newActivity;
  }

  /**
   * 删除活动并加入黑名单
   * @param {string} id - 活动 ID
   * @returns {object} 被删除的活动
   */
  remove(id) {
    const activity = this.activities.find(a => a.id === id);
    if (!activity) return null;

    // 加入黑名单（基于标题）
    this.addToBlacklist(activity);

    // 从活动列表中移除
    this.activities = this.activities.filter(a => a.id !== id);
    this.save();

    return activity;
  }

  /**
   * 恢复黑名单中的活动（按标题匹配）
   */
  restore(title) {
    const item = this.blacklist.find(b => b.title === title);
    if (!item) return;

    this.removeFromBlacklist(title);

    // 从预置数据或当前列表中恢复
    const original = colgActivities.find(a => a.title === title);
    if (original) {
      this.activities.unshift({ ...original });
    } else if (item.id) {
      // 手动添加的活动，重建对象
      this.activities.unshift({
        id: item.id,
        title: item.title,
        source: item.source || 'official',
        endDate: item.endDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        startDate: new Date().toISOString().split('T')[0],
        url: item.url || '',
        description: '',
        rewards: ''
      });
    }
    this.save();
  }

  update(id, updates) {
    const index = this.activities.findIndex(a => a.id === id);
    if (index !== -1) {
      this.activities[index] = { ...this.activities[index], ...updates };
      this.save();
      return this.activities[index];
    }
    return null;
  }

  // ========== 爬取功能 ==========

  /**
   * 从 COLG 爬取最新活动数据
   * 自动过滤黑名单中的活动（基于标题）
   */
  async collectFromRemote() {
    const result = await crawlColgActivities();

    // 爬取失败时，result 已包含降级的预置数据（isFallback: true）
    const activities = result.activities || [];
    const isFallback = !!result.isFallback;

    // 过滤黑名单中的活动（基于标题）
    const filtered = activities.filter(a => !this.isBlacklisted(a.title));
    const blacklistedCount = activities.length - filtered.length;

    this.activities = filtered.map(a => ({ ...a, crawledAt: Date.now() }));
    this.save();

    localStorage.setItem(CRAWL_CACHE_KEY, JSON.stringify({
      crawledAt: new Date().toISOString(),
      count: this.activities.length,
      blacklisted: blacklistedCount,
      isFallback
    }));

    return {
      added: filtered.length,
      total: this.activities.length,
      blacklisted: blacklistedCount,
      crawledAt: new Date().toISOString(),
      isFallback,
      count: filtered.length
    };
  }

  getLastCrawlTime() {
    try {
      const cache = localStorage.getItem(CRAWL_CACHE_KEY);
      if (cache) {
        return JSON.parse(cache);
      }
    } catch (e) {
      console.error('Failed to get crawl cache:', e);
    }
    return null;
  }

  reset() {
    this.activities = colgActivities.map(a => ({ ...a }));
    this.save();
    return this.activities;
  }
}

window.DnfActivityStore = new ActivityStore();

export default ActivityStore;
