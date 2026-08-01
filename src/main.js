/**
 * DNF 活动聚合 - 主逻辑
 */

import './activity-store.js';

let currentSource = 'all';

document.addEventListener('DOMContentLoaded', () => {
  initCurrentTime();
  initTabs();
  initModal();
  initBlacklistPanel();
  renderActivities();
  if (window.lucide) window.lucide.createIcons();
});

function initCurrentTime() {
  const timeEl = document.getElementById('current-time');
  const now = new Date();
  timeEl.textContent = `当前时间：${now.toISOString().split('T')[0]}`;
}

function initTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => {
        t.dataset.active = 'false';
        t.classList.remove('bg-primary', 'text-primary-foreground');
        t.classList.add('text-muted-foreground');
      });
      tab.dataset.active = 'true';
      tab.classList.add('bg-primary', 'text-primary-foreground');
      tab.classList.remove('text-muted-foreground');
      currentSource = tab.dataset.tab;
      renderActivities();
    });
  });
  const activeTab = document.querySelector('.tab-btn[data-active="true"]');
  if (activeTab) {
    activeTab.classList.add('bg-primary', 'text-primary-foreground');
    activeTab.classList.remove('text-muted-foreground');
  }
}

function initModal() {
  const modal = document.getElementById('add-modal');
  const openBtns = [
    document.getElementById('btn-open-add'),
    document.getElementById('btn-empty-add')
  ];
  const closeBtn = document.getElementById('add-modal-close');
  const cancelBtn = document.getElementById('add-cancel');
  const backdrop = document.getElementById('add-modal-backdrop');
  const form = document.getElementById('add-form');

  openBtns.forEach(btn => {
    btn?.addEventListener('click', () => {
      modal.classList.remove('hidden');
      modal.querySelector('.bg-card').classList.add('modal-enter');
    });
  });

  const closeModal = () => {
    modal.classList.add('hidden');
    modal.querySelector('.bg-card').classList.remove('modal-enter');
    form.reset();
  };

  closeBtn?.addEventListener('click', closeModal);
  cancelBtn?.addEventListener('click', closeModal);
  backdrop?.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const activity = {
      title: formData.get('title'),
      startDate: formData.get('startDate'),
      endDate: formData.get('endDate'),
      source: formData.get('source'),
      url: formData.get('url') || '',
      description: formData.get('description') || ''
    };
    window.DnfActivityStore.add(activity);
    closeModal();
    renderActivities();
    showToast('活动添加成功！');
  });

  // 一键收集
  const collectBtn = document.getElementById('btn-collect');
  collectBtn?.addEventListener('click', async () => {
    const originalText = collectBtn.innerHTML;
    collectBtn.disabled = true;
    collectBtn.innerHTML = `
      <i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i>
      <span class="hidden sm:inline">爬取中...</span>
      <span class="sm:hidden">...</span>
    `;
    if (window.lucide) window.lucide.createIcons();

    try {
      const result = await window.DnfActivityStore.collectFromRemote();
      renderActivities();
      let msg = `成功爬取 ${result.added} 个活动`;
      if (result.blacklisted > 0) msg += `（已跳过 ${result.blacklisted} 个黑名单活动）`;
      showToast(msg + '！');
    } catch (e) {
      console.error('Collect failed:', e);
      showToast('爬取失败，请稍后重试', 'error');
    } finally {
      collectBtn.disabled = false;
      collectBtn.innerHTML = originalText;
      if (window.lucide) window.lucide.createIcons();
    }
  });
}

// ========== 黑名单面板 ==========

function initBlacklistPanel() {
  const panel = document.getElementById('blacklist-panel');
  const openBtn = document.getElementById('btn-blacklist');
  const closeBtn = document.getElementById('blacklist-close');
  const backdrop = document.getElementById('blacklist-backdrop');
  const clearBtn = document.getElementById('btn-clear-blacklist');

  openBtn?.addEventListener('click', () => {
    renderBlacklist();
    panel.classList.remove('hidden');
  });

  const closePanel = () => panel.classList.add('hidden');
  closeBtn?.addEventListener('click', closePanel);
  backdrop?.addEventListener('click', closePanel);

  clearBtn?.addEventListener('click', () => {
    window.DnfActivityStore.clearBlacklist();
    renderBlacklist();
    renderActivities();
    showToast('黑名单已清空');
  });
}

async function renderBlacklist() {
  const store = window.DnfActivityStore;
  const list = store.getBlacklist();
  const container = document.getElementById('blacklist-list');
  const emptyEl = document.getElementById('blacklist-empty');

  if (!container) return;
  container.innerHTML = '';

  if (list.length === 0) {
    emptyEl?.classList.remove('hidden');
    return;
  }
  emptyEl?.classList.add('hidden');

  // 预加载活动数据源用于显示黑名单中的活动名称
  let colgData = [];
  try {
    const mod = await import('./activity-data.js');
    colgData = mod.colgActivities || [];
  } catch (e) { /* ignore */ }

  list.forEach(id => {
    const activity = store.getAll().find(a => a.id === id) || colgData.find(a => a.id === id);
    const item = document.createElement('div');
    item.className = 'flex items-center justify-between gap-3 p-3 rounded-md border border-border bg-background';
    const title = activity ? activity.title : `活动 #${id}`;
    item.innerHTML = `
      <span class="text-sm text-foreground truncate flex-1">${escapeHtml(title)}</span>
      <div class="flex items-center gap-2 shrink-0">
        <button data-action="restore" data-id="${id}" class="inline-flex items-center gap-1 h-7 px-2 rounded text-xs font-medium text-primary hover:bg-primary/10 transition-colors">
          <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
          恢复
        </button>
      </div>
    `;
    container.appendChild(item);
  });

  container.querySelectorAll('[data-action="restore"]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.restore(btn.dataset.id);
      renderBlacklist();
      renderActivities();
      showToast('活动已恢复');
    });
  });

  if (window.lucide) window.lucide.createIcons();
}

// ========== 渲染 ==========

function renderActivities() {
  const store = window.DnfActivityStore;
  const { activities, expiredCount } = store.getActive(currentSource);
  const grid = document.getElementById('activity-grid');
  const emptyState = document.getElementById('empty-state');
  const expiredBadge = document.getElementById('expired-badge');

  if (expiredCount > 0) {
    expiredBadge.textContent = `已隐藏 ${expiredCount} 条过期活动`;
    expiredBadge.classList.remove('hidden');
  } else {
    expiredBadge.classList.add('hidden');
  }

  grid.innerHTML = '';

  if (activities.length === 0) {
    emptyState.classList.remove('hidden');
    grid.parentElement.classList.add('hidden');
  } else {
    emptyState.classList.add('hidden');
    grid.parentElement.classList.remove('hidden');
    activities.forEach(activity => {
      grid.appendChild(createActivityCard(activity));
    });
  }

  if (window.lucide) window.lucide.createIcons();
}

function createActivityCard(activity) {
  const card = document.createElement('div');
  card.className = 'activity-card';

  const startDate = new Date(activity.startDate);
  const endDate = new Date(activity.endDate);
  const now = new Date();
  const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
  const daysText = daysLeft > 0 ? `剩余 ${daysLeft} 天` : '今天结束';

  const sourceBadge = activity.source === 'official'
    ? '<span class="badge-official text-xs px-2 py-0.5 rounded-full">官方</span>'
    : '<span class="badge-colg text-xs px-2 py-0.5 rounded-full">Colg</span>';

  card.innerHTML = `
    <div class="p-5">
      <div class="flex items-start justify-between gap-3 mb-3">
        <h3 class="text-base font-semibold text-foreground line-clamp-2 flex-1">${escapeHtml(activity.title)}</h3>
        <div class="flex items-center gap-1 shrink-0">
          ${sourceBadge}
          <button data-action="delete" data-id="${activity.id}"
            class="ml-1 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-state-error hover:bg-state-error/10 transition-colors"
            title="删除活动（加入黑名单）">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      ${activity.category ? `
        <div class="mb-3">
          <span class="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
            <i data-lucide="tag" class="w-3 h-3"></i>
            ${escapeHtml(activity.category)}
          </span>
        </div>
      ` : ''}

      ${activity.description ? `
        <p class="text-sm text-muted-foreground mb-3 line-clamp-2">${escapeHtml(activity.description)}</p>
      ` : ''}

      ${activity.rewards ? `
        <div class="mb-3 p-2 rounded-md bg-primary/5 border border-primary/10">
          <div class="flex items-start gap-2">
            <i data-lucide="gift" class="w-4 h-4 text-primary shrink-0 mt-0.5"></i>
            <div class="flex-1 min-w-0">
              <p class="text-xs text-muted-foreground mb-1">主要奖励</p>
              <p class="text-sm text-foreground line-clamp-2">${escapeHtml(activity.rewards)}</p>
            </div>
          </div>
        </div>
      ` : ''}

      <div class="space-y-2 text-sm">
        <div class="flex items-center gap-2 text-muted-foreground">
          <i data-lucide="calendar" class="w-4 h-4 shrink-0"></i>
          <span>${formatDate(startDate)} - ${formatDate(endDate)}</span>
        </div>
        <div class="flex items-center gap-2">
          <i data-lucide="clock" class="w-4 h-4 shrink-0 text-muted-foreground"></i>
          <span class="${daysLeft <= 3 ? 'text-state-warning font-medium' : 'text-muted-foreground'}">${daysText}</span>
        </div>
      </div>

      ${activity.url ? `
        <a href="${escapeHtml(activity.url)}" target="_blank" rel="noopener noreferrer"
           class="mt-4 inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
          <span>查看详情</span>
          <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        </a>
      ` : ''}
    </div>
  `;

  // 绑定删除按钮
  const deleteBtn = card.querySelector('[data-action="delete"]');
  deleteBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const id = deleteBtn.dataset.id;
    const act = window.DnfActivityStore.getAll().find(a => a.id === id);
    const name = act ? act.title : '该活动';
    if (confirm(`确定删除「${name}」吗？\n删除后将加入黑名单，爬取时不会再次拉取。`)) {
      window.DnfActivityStore.remove(id);
      renderActivities();
      showToast('已删除并加入黑名单');
    }
  });

  return card;
}

function formatDate(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg shadow-lg text-sm font-medium transition-all ${
    type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
  }`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}
