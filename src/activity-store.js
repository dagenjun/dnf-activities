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

  loadBlacklist() {
    try {
      const data = localStorage.getItem(BLACKLIST_KEY);
      return data ? JSON.parse(data) : [];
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

  isBlacklisted(id) {
    return this.blacklist.includes(id);
  }

  addToBlacklist(id) {
    if (!this.blacklist.includes(id)) {
      this.blacklist.push(id);
      this.saveBlacklist();
    }
  }

  removeFromBlacklist(id) {
    this.blacklist = this.blacklist.filter(bid => bid !== id);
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
    // 过滤黑名单中的活动
    activities = activities.filter(a => !this.isBlacklisted(a.id));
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

    // 加入黑名单
    this.addToBlacklist(id);

    // 从活动列表中移除
    this.activities = this.activities.filter(a => a.id !== id);
    this.save();

    return activity;
  }

  /**
   * 恢复黑名单中的活动
   */
  restore(id) {
    this.removeFromBlacklist(id);
    // 如果是 COLG 来源的活动，重新从数据源恢复
    const original = colgActivities.find(a => a.id === id);
    if (original) {
      this.activities.unshift({ ...original });
      this.save();
    }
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
   * 自动过滤黑名单中的活动
   */
  async collectFromRemote() {
    const result = await crawlColgActivities();

    if (!result.success) {
      throw new Error(result.error || '爬取失败');
    }

    // 过滤黑名单中的活动
    const filtered = result.activities.filter(a => !this.isBlacklisted(a.id));
    const blacklistedCount = result.activities.length - filtered.length;

    this.activities = filtered.map(a => ({ ...a, crawledAt: Date.now() }));
    this.save();

    localStorage.setItem(CRAWL_CACHE_KEY, JSON.stringify({
      crawledAt: new Date().toISOString(),
      count: this.activities.length,
      blacklisted: blacklistedCount
    }));

    return {
      added: filtered.length,
      total: this.activities.length,
      blacklisted: blacklistedCount,
      crawledAt: new Date().toISOString()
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
