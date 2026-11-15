// UI 风格提案共享脚本：图标精灵、侧边栏菜单、主题切换。仅用于静态预览。
(function () {
  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16V6"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    canvas: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    server: '<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M6 6.5h.01M6 17.5h.01"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
    ticket: '<path d="M3 9a3 3 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a3 3 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    puzzle: '<path d="M4 7h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3h-3a2 2 0 1 0-4 0H4z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowUp: '<path d="M7 17 17 7M7 7h10v10"/>',
    arrowDown: '<path d="M7 7l10 10M17 7v10H7"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.1 10.4A6 6 0 1 1 10.3 18"/><path d="M7 6h1v4M16.7 13.9l.7.7-2.8 2.8"/>',
  };

  const NAV = [
    { label: '聊天', items: [['terminal', '操练场'], ['message', '对话']] },
    {
      label: '常规',
      items: [
        ['dashboard', '概览'],
        ['chart', '数据看板', true],
        ['key', 'API 令牌'],
        ['list', '使用日志'],
        ['eye', '审计日志'],
        ['activity', '渠道状态'],
        ['canvas', '无限画布'],
        ['clipboard', '任务日志'],
      ],
    },
    { label: '个人', items: [['wallet', '钱包'], ['user', '个人设置'], ['shield', '安全与访问']] },
    {
      label: '管理',
      items: [
        ['server', '渠道'],
        ['box', '模型'],
        ['users', '用户'],
        ['ticket', '兑换码'],
        ['gift', '邀请奖励'],
        ['repeat', '订阅'],
        ['info', '系统信息'],
        ['puzzle', '任务插件'],
        ['settings', '系统设置'],
      ],
    },
  ];

  function injectSprite() {
    const symbols = Object.entries(ICONS)
      .map(([id, body]) => `<symbol id="i-${id}" viewBox="0 0 24 24">${body}</symbol>`)
      .join('');
    const holder = document.createElement('div');
    holder.style.display = 'none';
    holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`;
    document.body.prepend(holder);
  }

  window.icon = (id, cls = 'ic') =>
    `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${id}"/></svg>`;

  function renderNav() {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.innerHTML = NAV.map(
        (g) =>
          `<div class="nav-group"><div class="nav-label">${g.label}</div>${g.items
            .map(
              ([ic, text, active]) =>
                `<a href="#" class="nav-item${active ? ' active' : ''}">${window.icon(ic)}<span>${text}</span></a>`,
            )
            .join('')}</div>`,
      ).join('');
      el.addEventListener('click', (e) => {
        const a = e.target.closest('.nav-item');
        if (!a) return;
        e.preventDefault();
        el.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
        a.classList.add('active');
      });
    });
  }

  function renderIcons() {
    document.querySelectorAll('[data-icon]').forEach((el) => {
      const html = window.icon(el.dataset.icon, el.className || 'ic');
      const style = el.getAttribute('style');
      el.outerHTML = style ? html.replace('<svg ', `<svg style="${style}" `) : html;
    });
  }

  function bindTheme() {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      const sync = () => {
        const dark = document.documentElement.classList.contains('dark');
        btn.innerHTML = window.icon(dark ? 'sun' : 'moon');
        btn.setAttribute('aria-label', dark ? '切换到浅色' : '切换到深色');
      };
      btn.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        sync();
      });
      sync();
    });
    document.querySelectorAll('[data-dismiss]').forEach((btn) =>
      btn.addEventListener('click', () => btn.closest(btn.dataset.dismiss)?.remove()),
    );
    document.querySelectorAll('[data-tabs]').forEach((tabs) =>
      tabs.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t) return;
        tabs.querySelectorAll('button').forEach((b) => b.classList.remove('on'));
        t.classList.add('on');
      }),
    );
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectSprite();
    renderNav();
    renderIcons();
    bindTheme();
  });
})();
