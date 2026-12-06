/* 
 * Расписание занятий — ПГТУ УНИИТ
 * Модернизированный монохромный интерфейс
 */
(function () {
  'use strict';

  var DATA = window.SCHEDULE_DATA;

  var state = {
    faculty: null,
    course: null,
    group: null,
    week: 'even',
    weekAuto: true,
    view: 'schedule',
    mobileDay: null, // 'all', 'mon', 'tue', 'wed', 'thu', 'fri'
  };

  var STORAGE_KEY = 'pgtu.schedule.selection';

  var els = {
    org: document.getElementById('org'),
    title: document.getElementById('title'),
    period: document.getElementById('period'),
    headerMiniClock: document.getElementById('header-mini-clock'),
    groupChip: document.getElementById('group-chip'),
    changeGroup: document.getElementById('change-group'),
    scheduleControls: document.getElementById('schedule-controls'),
    scheduleWrap: document.getElementById('schedule-wrap'),
    mobileDayFilter: document.getElementById('mobile-day-filter'),
    mobileDayStack: document.getElementById('mobile-day-stack'),
    emptyState: document.getElementById('schedule-empty'),
    emptyChoose: document.getElementById('empty-choose'),
    setupModal: document.getElementById('setup-modal'),
    setupFaculties: document.getElementById('setup-faculties'),
    setupCourses: document.getElementById('setup-courses'),
    setupGroups: document.getElementById('setup-groups'),
    setupApply: document.getElementById('setup-apply'),
    weekSwitch: document.getElementById('week-switch'),
    autoWeek: document.getElementById('auto-week'),
    tabs: Array.prototype.slice.call(document.querySelectorAll('.tab')),
    views: Array.prototype.slice.call(document.querySelectorAll('.view')),
    scheduleTable: document.getElementById('schedule-table'),
    bellsTable: document.getElementById('bells-table'),
    clockTime: document.getElementById('clock-time'),
    clockHour: document.getElementById('clock-hour'),
    clockMinute: document.getElementById('clock-minute'),
    clockSecond: document.getElementById('clock-second'),
    clockTicks: document.getElementById('clock-ticks'),
    wheelSegments: document.getElementById('wheel-segments'),
    wheelNeedle: document.getElementById('wheel-needle'),
    wheelResult: document.getElementById('wheel-result'),
    spinWheel: document.getElementById('spin-wheel'),
    installBtn: document.getElementById('install-btn'),
    installModal: document.getElementById('install-modal'),
    installSteps: document.getElementById('install-steps'),
    installNative: document.getElementById('install-native'),
    reminderBar: document.getElementById('reminder-bar'),
    reminderToggleBtn: document.getElementById('reminder-toggle-btn'),
    reminderBtnText: document.getElementById('reminder-btn-text'),
    reminderTestBtn: document.getElementById('reminder-test-btn'),
    reminderModal: document.getElementById('reminder-modal'),
    reminderPhrase: document.getElementById('reminder-phrase'),
    reminderLessonDetails: document.getElementById('reminder-lesson-details'),
    reminderSnooze: document.getElementById('reminder-snooze'),
    hwTabBadge: document.getElementById('hw-tab-badge'),
    hwGroupSubtitle: document.getElementById('hw-group-subtitle'),
    hwSyncBtn: document.getElementById('hw-sync-btn'),
    hwFilter: document.getElementById('hw-filter'),
    hwEmptyGroup: document.getElementById('hw-empty-group'),
    hwChooseGroup: document.getElementById('hw-choose-group'),
    hwSubjectsGrid: document.getElementById('hw-subjects-grid'),
    hwModal: document.getElementById('hw-modal'),
    hwModalMeta: document.getElementById('hw-modal-meta'),
    hwModalTitle: document.getElementById('hw-modal-title'),
    hwAddForm: document.getElementById('hw-add-form'),
    hwInput: document.getElementById('hw-input'),
    hwNotesList: document.getElementById('hw-notes-list'),
    tgAuthBtn: document.getElementById('tg-auth-btn'),
    tgAuthText: document.getElementById('tg-auth-text'),
    tgModal: document.getElementById('tg-modal'),
    tgStatusBox: document.getElementById('tg-status-box'),
    tgApiInput: document.getElementById('tg-api-input'),
    tgSaveApi: document.getElementById('tg-save-api'),
    tgLoginAction: document.getElementById('tg-login-action'),
    tgLogoutAction: document.getElementById('tg-logout-action'),
    sessionGroupSubtitle: document.getElementById('session-group-subtitle'),
    sessionEmptyGroup: document.getElementById('session-empty-group'),
    sessionChooseGroup: document.getElementById('session-choose-group'),
    sessionLayout: document.getElementById('session-layout'),
    sessionCalendar: document.getElementById('session-calendar'),
    sessionList: document.getElementById('session-list'),
  };

  // ── Утилиты ──────────────────────────────────────────────────────

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function groupById(id) {
    if (!DATA || !DATA.groups) return null;
    return DATA.groups.filter(function (g) { return g.id === id; })[0] || null;
  }

  function facultyById(id) {
    if (!DATA || !DATA.faculties) return null;
    return DATA.faculties.filter(function (f) { return f.id === id; })[0] || null;
  }

  function courseByNumber(faculty, number) {
    if (!faculty || !faculty.courses) return null;
    return faculty.courses.filter(function (c) { return c.number === number; })[0] || null;
  }

  function locateGroup(groupId) {
    if (!DATA || !DATA.faculties) return null;
    for (var i = 0; i < DATA.faculties.length; i++) {
      var faculty = DATA.faculties[i];
      for (var j = 0; j < faculty.courses.length; j++) {
        if (faculty.courses[j].groups.indexOf(groupId) !== -1) {
          return { faculty: faculty, course: faculty.courses[j] };
        }
      }
    }
    return null;
  }

  function applyGroup(groupId) {
    var found = locateGroup(groupId);
    if (!found) return false;
    state.faculty = found.faculty.id;
    state.course = found.course.number;
    state.group = groupId;
    return true;
  }

  function todayId() {
    var map = { 1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri' };
    return map[new Date().getDay()] || null;
  }

  function isMobileViewport() {
    return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
  }

  function parseLocalDate(value) {
    var parts = String(value).split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function startOfWeek(date) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var day = d.getDay();
    d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
    return d;
  }

  function currentWeek() {
    var rule = DATA.meta && DATA.meta.weekRule;
    if (!rule || !rule.anchorMonday) return 'even';

    var anchor = startOfWeek(parseLocalDate(rule.anchorMonday));
    var today = startOfWeek(new Date());
    var weeks = Math.round((today - anchor) / 604800000);
    var base = rule.anchorWeek === 'odd' ? 1 : 0;
    var parity = ((base + weeks) % 2 + 2) % 2;

    return parity === 0 ? 'even' : 'odd';
  }

  function effectiveWeek() {
    return state.weekAuto ? currentWeek() : state.week;
  }

  function getBellForPair(pairNum) {
    if (!DATA.bells) return null;
    for (var i = 0; i < DATA.bells.length; i++) {
      if (DATA.bells[i].pair === pairNum) return DATA.bells[i];
    }
    return null;
  }

  function getCurrentGmt3Minutes() {
    var now = new Date(Date.now() + 3 * 3600000);
    return now.getUTCHours() * 60 + now.getUTCMinutes();
  }

  function parseTimeToMinutes(timeStr) {
    var parts = timeStr.split(':');
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }

  function getCurrentBellStatus() {
    var curMins = getCurrentGmt3Minutes();
    var currentDay = todayId();
    if (!currentDay) return null; // выходные

    for (var i = 0; i < DATA.bells.length; i++) {
      var b = DATA.bells[i];
      var startM = parseTimeToMinutes(b.start);
      var endM = parseTimeToMinutes(b.end);
      if (curMins >= startM && curMins <= endM) {
        return {
          isBreak: !!b.break,
          pair: b.pair || null,
          start: b.start,
          end: b.end,
        };
      }
    }
    return null;
  }

  // ── Hash & Хранилище ─────────────────────────────────────────────

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    var group = params.get('group');
    var week = params.get('week');
    var view = params.get('view');
    var day = params.get('day');

    if (group) applyGroup(group);

    if (week === 'auto') {
      state.weekAuto = true;
    } else if (week === 'even' || week === 'odd') {
      state.week = week;
      state.weekAuto = false;
    }

    if (view === 'schedule' || view === 'session' || view === 'homework' || view === 'roulette') {
      state.view = view;
    } else if (view === 'bells') {
      state.view = 'schedule';
    }

    if (day && ['all', 'mon', 'tue', 'wed', 'thu', 'fri'].indexOf(day) !== -1) {
      state.mobileDay = day;
    }
  }

  function writeHash() {
    var params = new URLSearchParams();
    if (state.group) {
      params.set('faculty', state.faculty);
      params.set('course', String(state.course));
      params.set('group', state.group);
    }
    params.set('week', state.weekAuto ? 'auto' : state.week);
    params.set('view', state.view);
    if (state.mobileDay && state.mobileDay !== 'all') {
      params.set('day', state.mobileDay);
    }
    history.replaceState(null, '', '#' + params.toString());
  }

  function readStored() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var saved = JSON.parse(raw);
      return saved && saved.group ? applyGroup(saved.group) : false;
    } catch (e) {
      return false;
    }
  }

  function saveSelection() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        faculty: state.faculty,
        course: state.course,
        group: state.group,
      }));
    } catch (e) {}
  }

  // ── Отрисовка расписания ─────────────────────────────────────────

  function renderHeader() {
    if (DATA.meta) {
      if (els.org) els.org.textContent = DATA.meta.org || 'ПГТУ';
      if (els.title) els.title.textContent = DATA.meta.title || 'Расписание';
      if (els.period) els.period.textContent = DATA.meta.period || '';
      document.title = (DATA.meta.title || 'Расписание') + ' — ' + (DATA.meta.org || 'ПГТУ');
    }
  }

  function syncControls() {
    var hasGroup = !!state.group;

    if (els.scheduleControls) els.scheduleControls.hidden = !hasGroup;
    if (els.scheduleWrap) els.scheduleWrap.hidden = !hasGroup;
    if (els.emptyState) els.emptyState.hidden = hasGroup;
    if (els.mobileDayFilter) els.mobileDayFilter.hidden = !hasGroup;

    if (hasGroup) {
      var faculty = facultyById(state.faculty);
      var group = groupById(state.group);
      els.groupChip.innerHTML =
        '<span class="group-chip__name">' + escapeHtml(group ? group.name : state.group) + '</span>' +
        '<span class="group-chip__meta">' + escapeHtml(faculty ? faculty.name : '') +
        ' · ' + escapeHtml(state.course) + ' курс</span>';
    }

    var week = effectiveWeek();
    Array.prototype.forEach.call(els.weekSwitch.querySelectorAll('[data-week]'), function (btn) {
      var active = btn.dataset.week === week;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    els.autoWeek.classList.toggle('is-active', state.weekAuto);
    els.autoWeek.setAttribute('aria-pressed', String(state.weekAuto));

    els.tabs.forEach(function (tab) {
      var active = tab.dataset.view === state.view;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-current', active ? 'page' : 'false');
    });

    els.views.forEach(function (view) {
      var active = view.id === 'view-' + state.view;
      view.classList.toggle('is-active', active);
      view.hidden = !active;
    });

    // Mobile day filter active state
    if (els.mobileDayFilter) {
      var today = todayId();
      Array.prototype.forEach.call(els.mobileDayFilter.querySelectorAll('[data-day]'), function (btn) {
        var active = btn.dataset.day === state.mobileDay;
        btn.classList.toggle('is-active', active);
        btn.classList.toggle('is-today', btn.dataset.day === today);
      });
    }
  }

  function lessonsFor(dayId, pairNumber) {
    if (!DATA.lessons || !state.group) return [];
    return DATA.lessons.filter(function (lesson) {
      return lesson.day === dayId &&
        lesson.pair === pairNumber &&
        (lesson.week === effectiveWeek() || lesson.week === 'both') &&
        lesson.groups.indexOf(state.group) !== -1;
    });
  }

  function renderLesson(lesson) {
    var typeLabel = lesson.typeLabel || (
      lesson.type === 'lecture' ? 'Лекция' :
      lesson.type === 'practice' ? 'Практика' :
      lesson.type === 'lab' ? 'Лаб. работа' :
      lesson.type === 'coursework' ? 'Курсовая' :
      lesson.type === 'pe' ? 'Физкультура' : 'Занятие'
    );

    var typeBadge = '<span class="lesson-tag lesson-tag--' + escapeHtml(lesson.type) + '">' +
      escapeHtml(typeLabel) + '</span>';

    var roomBadge = lesson.room
      ? '<span class="lesson-room" title="Аудитория ' + escapeHtml(lesson.room) + '">' +
        escapeHtml(lesson.room) + '</span>'
      : '';

    var teacherHtml = lesson.teacher
      ? '<div class="lesson-teacher">' +
        '<svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' +
        '<span>' + escapeHtml(lesson.teacher) + '</span></div>'
      : '';

    return '<article class="lesson lesson--' + escapeHtml(lesson.type) + '">' +
      '<div class="lesson__header">' +
        typeBadge +
        roomBadge +
      '</div>' +
      '<div class="lesson__subject">' + escapeHtml(lesson.subject) + '</div>' +
      (teacherHtml ? '<div class="lesson__footer">' + teacherHtml + '</div>' : '') +
      '</article>';
  }

  function renderScheduleTable() {
    if (!state.group) {
      els.scheduleTable.innerHTML = '';
      return;
    }

    var today = todayId();
    var currentBell = getCurrentBellStatus();

    var head = '<thead><tr>' +
      '<th class="schedule__pair-col" scope="col"><span class="pair-col-title">Время</span></th>' +
      DATA.days.map(function (day) {
        var isToday = day.id === today;
        return '<th scope="col" class="' + (isToday ? 'is-today' : '') + '">' +
          '<div class="day-head-inner">' +
            '<span class="schedule__day">' + escapeHtml(day.name) + '</span>' +
            '<span class="schedule__day-short">' + escapeHtml(day.short) + '</span>' +
            (isToday ? '<span class="today-badge">СЕГОДНЯ</span>' : '') +
          '</div>' +
          '</th>';
      }).join('') +
      '</tr></thead>';

    var body = '<tbody>' + DATA.pairs.map(function (pair) {
      var bell = getBellForPair(pair.number);
      var timeRange = bell ? (bell.start + ' — ' + bell.end) : '';
      var isCurrentPair = (currentBell && !currentBell.isBreak && currentBell.pair === pair.number);

      var cells = DATA.days.map(function (day) {
        var lessons = lessonsFor(day.id, pair.number);
        var isToday = day.id === today;
        var cellIsNow = (isToday && isCurrentPair);

        if (!lessons.length) {
          return '<td class="schedule__cell is-empty' + (isToday ? ' is-today' : '') + (cellIsNow ? ' is-now' : '') + '">' +
            '<span class="empty-mark" aria-hidden="true">—</span>' +
            '</td>';
        }

        return '<td class="schedule__cell' + (isToday ? ' is-today' : '') + (cellIsNow ? ' is-now' : '') + '">' +
          (cellIsNow ? '<div class="now-pulse-tag"><span class="pulse-dot"></span> ИДЁТ СЕЙЧАС</div>' : '') +
          lessons.map(renderLesson).join('') +
          '</td>';
      }).join('');

      return '<tr class="' + (isCurrentPair ? 'row-is-now' : '') + '">' +
        '<th class="schedule__pair-col' + (isCurrentPair ? ' is-now' : '') + '" scope="row">' +
        '<div class="pair-info">' +
          '<span class="pair-num">' + escapeHtml(pair.label) + '</span>' +
          (timeRange ? '<span class="pair-clock">' + escapeHtml(timeRange) + '</span>' : '') +
        '</div>' +
        '</th>' + cells +
        '</tr>';
    }).join('') + '</tbody>';

    els.scheduleTable.innerHTML = head + body;
  }

  function renderMobileDayStack() {
    if (!els.mobileDayStack) return;

    if (!state.group || !isMobileViewport() || state.mobileDay === 'all') {
      els.mobileDayStack.hidden = true;
      els.scheduleWrap.hidden = !state.group;
      return;
    }

    var selectedDay = DATA.days.filter(function (d) { return d.id === state.mobileDay; })[0];
    if (!selectedDay) {
      els.mobileDayStack.hidden = true;
      els.scheduleWrap.hidden = false;
      return;
    }

    els.scheduleWrap.hidden = true;
    els.mobileDayStack.hidden = false;

    var today = todayId();
    var isToday = selectedDay.id === today;
    var currentBell = getCurrentBellStatus();

    var markup = '<div class="day-card">' +
      '<div class="day-card__header">' +
        '<div class="day-card__title-row">' +
          '<h3 class="day-card__title">' + escapeHtml(selectedDay.name) + '</h3>' +
          (isToday ? '<span class="today-badge">СЕГОДНЯ</span>' : '') +
        '</div>' +
        '<span class="day-card__week-note">Неделя: ' + (effectiveWeek() === 'even' ? 'Чётная' : 'Нечётная') + '</span>' +
      '</div>' +
      '<div class="day-card__lessons">';

    var hasAnyLessons = false;

    DATA.pairs.forEach(function (pair) {
      var lessons = lessonsFor(selectedDay.id, pair.number);
      var bell = getBellForPair(pair.number);
      var timeRange = bell ? (bell.start + ' — ' + bell.end) : '';
      var isCurrentPair = (isToday && currentBell && !currentBell.isBreak && currentBell.pair === pair.number);

      if (lessons.length > 0) {
        hasAnyLessons = true;
        markup += '<div class="mobile-pair-row' + (isCurrentPair ? ' is-now' : '') + '">' +
          '<div class="mobile-pair-time">' +
            '<span class="mobile-pair-num">' + escapeHtml(pair.label) + ' пара</span>' +
            '<span class="mobile-pair-hours">' + escapeHtml(timeRange) + '</span>' +
            (isCurrentPair ? '<span class="now-badge">СЕЙЧАС</span>' : '') +
          '</div>' +
          '<div class="mobile-pair-content">' +
            lessons.map(renderLesson).join('') +
          '</div>' +
          '</div>';
      }
    });

    if (!hasAnyLessons) {
      markup += '<div class="day-no-lessons">' +
        '<p class="day-no-lessons__text">В этот день занятий нет</p>' +
        '</div>';
    }

    markup += '</div></div>';
    els.mobileDayStack.innerHTML = markup;
  }

  function renderSchedule() {
    renderScheduleTable();
    renderMobileDayStack();
  }

  // ── Отрисовка звонков ────────────────────────────────────────────

  function toRoman(number) {
    var numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    return numerals[number - 1] || String(number);
  }

  function renderBells() {
    if (!els.bellsTable) return;
    var tbody = els.bellsTable.querySelector('tbody');
    if (!tbody) return;
    var currentBell = getCurrentBellStatus();

    tbody.innerHTML = DATA.bells.map(function (row) {
      if (row.break) {
        var isCurrentBreak = (currentBell && currentBell.isBreak && currentBell.start === row.start);
        return '<tr class="is-break' + (isCurrentBreak ? ' is-now' : '') + '">' +
          '<td class="bell-label-cell">' +
            '<span class="break-tag">Перерыв</span>' +
          '</td>' +
          '<td class="bell-time-cell"><span class="bell-time">' + escapeHtml(row.start) + ' — ' + escapeHtml(row.end) + '</span></td>' +
          '<td class="bell-status-cell">' +
            (isCurrentBreak ? '<span class="status-badge status-badge--active"><span class="pulse-dot"></span> Идёт перерыв</span>' : '<span class="status-badge status-badge--dim">10 минут</span>') +
          '</td>' +
          '</tr>';
      }

      var isCurrentPair = (currentBell && !currentBell.isBreak && currentBell.pair === row.pair);
      return '<tr class="' + (isCurrentPair ? 'is-now' : '') + '">' +
        '<td class="bell-label-cell">' +
          '<span class="bell-pair-num">' + toRoman(row.pair) + '</span>' +
          '<span class="bell-pair-sub">пара</span>' +
        '</td>' +
        '<td class="bell-time-cell"><span class="bell-time bell-time--strong">' + escapeHtml(row.start) + ' — ' + escapeHtml(row.end) + '</span></td>' +
        '<td class="bell-status-cell">' +
          (isCurrentPair ? '<span class="status-badge status-badge--active"><span class="pulse-dot"></span> Идёт сейчас</span>' : '<span class="status-badge status-badge--dim">80 минут</span>') +
        '</td>' +
        '</tr>';
    }).join('');
  }

  function render() {
    syncControls();
    renderSchedule();
    renderBells();
    renderSession();
    renderHomework();
    syncReminderButton();
    updateReminderStatus();
    syncTelegramUI();
  }

  // ── Часы (Swiss Minimalist) ──────────────────────────────────────

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function renderClockTicks() {
    if (!els.clockTicks) return;
    var markup = '';
    for (var i = 0; i < 60; i++) {
      var major = i % 5 === 0;
      var angle = (i * 6 - 90) * Math.PI / 180;
      var inner = major ? 92 : 98;
      var outer = 104;

      var x1 = (120 + Math.cos(angle) * inner).toFixed(2);
      var y1 = (120 + Math.sin(angle) * inner).toFixed(2);
      var x2 = (120 + Math.cos(angle) * outer).toFixed(2);
      var y2 = (120 + Math.sin(angle) * outer).toFixed(2);

      markup += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
        '" stroke="#ffffff" stroke-opacity="' + (major ? 0.75 : 0.25) +
        '" stroke-width="' + (major ? 2 : 1) + '" stroke-linecap="round" />';
    }
    if (els.clockTicks) els.clockTicks.innerHTML = markup;
  }

  function updateClock() {
    var now = new Date(Date.now() + 3 * 3600000);
    var hours = now.getUTCHours();
    var minutes = now.getUTCMinutes();
    var seconds = now.getUTCSeconds();

    if (els.clockHour) {
      els.clockHour.setAttribute('transform',
        'rotate(' + ((hours % 12) * 30 + minutes * 0.5) + ' 120 120)');
    }
    if (els.clockMinute) {
      els.clockMinute.setAttribute('transform',
        'rotate(' + (minutes * 6 + seconds * 0.1) + ' 120 120)');
    }
    if (els.clockSecond) {
      els.clockSecond.setAttribute('transform',
        'rotate(' + (seconds * 6) + ' 120 120)');
    }

    var timeStr = pad2(hours) + ':' + pad2(minutes) + ':' + pad2(seconds);
    if (els.clockTime) els.clockTime.textContent = timeStr;
    if (els.headerMiniClock) els.headerMiniClock.textContent = pad2(hours) + ':' + pad2(minutes);
  }

  // ── Рулетка (Монохромная) ───────────────────────────────────────

  var WHEEL_CX = 160;
  var WHEEL_CY = 160;
  var WHEEL_RADIUS = 150;
  var WHEEL_SPIN_MS = 4300;

  var WHEEL_SEGMENTS = [
    {
      id: 'go',
      weight: 50,
      label: 'Идти на пару',
      lines: ['Идти', 'на пару'],
      fill: '#18181b',
      stroke: '#3f3f46',
      text: '#ffffff',
    },
    {
      id: 'skip',
      weight: 45,
      label: 'Не идти на пару',
      lines: ['Не идти', 'на пару'],
      fill: '#09090b',
      stroke: '#27272a',
      text: '#a1a1aa',
    },
    {
      id: 'home',
      weight: 5,
      label: 'Остаться дома',
      fill: '#ffffff',
      stroke: '#ffffff',
      text: '#09090b',
    },
  ];

  var wheelRotation = 0;
  var wheelSpinning = false;
  var wheelTimer = null;
  var wheelOnEnd = null;

  function clearWheelTimers() {
    if (wheelTimer) {
      window.clearTimeout(wheelTimer);
      wheelTimer = null;
    }
    if (wheelOnEnd && els.wheelNeedle) {
      els.wheelNeedle.removeEventListener('transitionend', wheelOnEnd);
      wheelOnEnd = null;
    }
  }

  function wheelPoint(angle, radius) {
    var rad = angle * Math.PI / 180;
    return {
      x: WHEEL_CX + Math.sin(rad) * radius,
      y: WHEEL_CY - Math.cos(rad) * radius,
    };
  }

  function wheelSector(start, end) {
    var a = wheelPoint(start, WHEEL_RADIUS);
    var b = wheelPoint(end, WHEEL_RADIUS);
    var large = end - start > 180 ? 1 : 0;

    return 'M' + WHEEL_CX + ' ' + WHEEL_CY +
      ' L' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) +
      ' A' + WHEEL_RADIUS + ' ' + WHEEL_RADIUS + ' 0 ' + large + ' 1 ' +
      b.x.toFixed(2) + ' ' + b.y.toFixed(2) + ' Z';
  }

  function renderWheel() {
    if (!els.wheelSegments) return;
    var total = 0;
    var angle = 0;
    var markup = '';

    WHEEL_SEGMENTS.forEach(function (item) { total += item.weight; });

    WHEEL_SEGMENTS.forEach(function (item) {
      var span = item.weight / total * 360;
      item.start = angle;
      item.span = span;
      item.mid = angle + span / 2;

      markup += '<path class="roulette__segment roulette__segment--' + item.id +
        '" d="' + wheelSector(angle, angle + span) +
        '" fill="' + item.fill + '" stroke="' + item.stroke + '" stroke-width="1.5" />';

      if (span >= 40) {
        var point = wheelPoint(item.mid, WHEEL_RADIUS * 0.55);
        var x = point.x.toFixed(2);
        var y = point.y.toFixed(2);

        markup += '<text class="roulette__label" x="' + x + '" y="' + y +
          '" text-anchor="middle" fill="' + item.text + '">' +
          '<tspan x="' + x + '" dy="-10" font-weight="600">' + item.lines[0] + '</tspan>' +
          '<tspan x="' + x + '" dy="16" font-weight="600">' + item.lines[1] + '</tspan>' +
          '<tspan class="roulette__label-sub" x="' + x + '" dy="15" fill-opacity="0.65" font-family="monospace">' +
          item.weight + '%</tspan>' +
          '</text>';
      } else {
        var star = wheelPoint(item.mid, WHEEL_RADIUS * 0.62);
        markup += '<path class="roulette__star" fill="#09090b" transform="translate(' +
          star.x.toFixed(2) + ' ' + star.y.toFixed(2) + ')" ' +
          'd="M0 -8.2L2.29 -3.16L7.8 -2.53L3.71 1.21L4.82 6.63L0 3.9' +
          'L-4.82 6.63L-3.71 1.21L-7.8 -2.53L-2.29 -3.16Z" />';
      }

      angle += span;
    });

    els.wheelSegments.innerHTML = markup;
  }

  function pickWheelSegment() {
    var total = 0;
    var roll;
    var acc = 0;
    var i;

    WHEEL_SEGMENTS.forEach(function (item) { total += item.weight; });
    roll = Math.random() * total;

    for (i = 0; i < WHEEL_SEGMENTS.length; i++) {
      acc += WHEEL_SEGMENTS[i].weight;
      if (roll < acc) return WHEEL_SEGMENTS[i];
    }
    return WHEEL_SEGMENTS[WHEEL_SEGMENTS.length - 1];
  }

  function spinWheel() {
    if (wheelSpinning) return;

    var picked = pickWheelSegment();
    var turns = 5 + Math.floor(Math.random() * 2);
    var jitterLimit = Math.max(0, picked.span / 2 - 4);
    var jitter = (Math.random() * 2 - 1) * jitterLimit * 0.55;
    var current = ((wheelRotation % 360) + 360) % 360;
    var delta = ((picked.mid + jitter - current) % 360 + 360) % 360;

    clearWheelTimers();
    wheelSpinning = true;
    wheelRotation += delta + turns * 360;

    els.spinWheel.disabled = true;
    els.spinWheel.textContent = 'Определяем судьбу…';
    els.wheelResult.className = 'roulette__result is-spinning';
    els.wheelResult.innerHTML = '<span class="roulette__result-label">Колесо крутится…</span>';

    function finish() {
      if (!wheelSpinning) return;
      clearWheelTimers();
      wheelSpinning = false;
      els.spinWheel.disabled = false;
      els.spinWheel.textContent = 'Крутить колесо';
      els.wheelNeedle.classList.remove('is-spinning');

      els.wheelResult.className = 'roulette__result has-outcome tone--' + picked.id;
      els.wheelResult.innerHTML =
        '<div class="outcome-box">' +
          '<span class="outcome-badge">Результат</span>' +
          '<h3 class="outcome-title">' + escapeHtml(picked.label) + '</h3>' +
          '<span class="outcome-note">Вероятность исхода: ' + picked.weight + '%</span>' +
        '</div>';
    }

    wheelOnEnd = function (event) {
      if (event.propertyName !== 'transform') return;
      finish();
    };
    els.wheelNeedle.addEventListener('transitionend', wheelOnEnd);

    els.wheelNeedle.classList.add('is-spinning');
    void els.wheelNeedle.getBoundingClientRect();
    els.wheelNeedle.style.transform = 'rotate(' + wheelRotation + 'deg)';

    wheelTimer = window.setTimeout(finish, WHEEL_SPIN_MS + 300);
  }

  // ── Выбор группы (Модальное окно) ───────────────────────────────

  var draft = { faculty: null, course: null, group: null };

  function optionHtml(kind, value, label, active) {
    return '<button class="setup__option' + (active ? ' is-active' : '') + '" type="button" ' +
      'data-' + kind + '="' + escapeHtml(value) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
      escapeHtml(label) + '</button>';
  }

  function markActive(container, kind, value) {
    Array.prototype.forEach.call(container.querySelectorAll('[data-' + kind + ']'), function (btn) {
      var on = btn.dataset[kind] === value;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  function focusOption(container, kind, value) {
    var btn = container.querySelector('[data-' + kind + '="' + value + '"]');
    if (btn) btn.focus();
  }

  function renderSetup() {
    var faculty = facultyById(draft.faculty);
    if (!faculty) {
      draft.course = null;
      draft.group = null;
    }

    els.setupFaculties.innerHTML = DATA.faculties.map(function (item) {
      return optionHtml('faculty', item.id, item.name, draft.faculty === item.id);
    }).join('');

    var courses = faculty ? faculty.courses : [];
    els.setupCourses.innerHTML = courses.map(function (item) {
      return optionHtml('course', String(item.number), item.number + ' курс', draft.course === item.number);
    }).join('');

    var course = faculty ? courseByNumber(faculty, draft.course) : null;

    if (!course) {
      els.setupGroups.innerHTML = '<p class="setup__hint">Сначала выберите курс выше</p>';
    } else if (!course.groups.length) {
      els.setupGroups.innerHTML = '<p class="setup__hint">На этом курсе расписание пока не добавлено</p>';
    } else {
      els.setupGroups.innerHTML = course.groups.map(function (id) {
        var group = groupById(id);
        return optionHtml('group', id, group ? group.name : id, draft.group === id);
      }).join('');
    }

    els.setupApply.disabled = !draft.group;
  }

  function openSetup() {
    draft.faculty = state.faculty || (DATA.faculties[0] && DATA.faculties[0].id) || null;
    draft.course = state.course || null;
    draft.group = state.group || null;

    renderSetup();
    els.setupModal.hidden = false;
    document.body.classList.add('has-modal');

    var first = els.setupFaculties.querySelector('button');
    if (first) first.focus();
  }

  function closeSetup() {
    if (els.setupModal.hidden) return;
    els.setupModal.hidden = true;
    document.body.classList.remove('has-modal');
    (state.group ? els.changeGroup : els.emptyChoose).focus();
  }

  // ── Установка PWA ───────────────────────────────────────────────

  var installPrompt = null;
  var standaloneQuery = window.matchMedia('(display-mode: standalone)');

  function isStandalone() {
    return standaloneQuery.matches || window.navigator.standalone === true;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(window.navigator.userAgent) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  }

  function isAndroid() {
    return /Android/i.test(window.navigator.userAgent);
  }

  function isLocalFile() {
    return window.location.protocol === 'file:';
  }

  function syncInstallButton() {
    if (els.installBtn) els.installBtn.hidden = isStandalone();
  }

  function installSteps() {
    if (isLocalFile()) {
      return [
        'Сайт сейчас открыт локально с диска.',
        'После размещения на GitHub Pages вы сможете добавить ярлык на экран смартфона.'
      ];
    }
    if (installPrompt) {
      return [
        'Нажмите кнопку <b>«Установить»</b> ниже — приложение будет установлено автоматически.',
        'Или в меню браузера выберите пункт <b>«Добавить на главный экран»</b>.'
      ];
    }
    if (isIOS()) {
      return [
        'Откройте сайт в браузере <b>Safari</b>.',
        'Нажмите кнопку <b>«Поделиться»</b> (квадрат со стрелкой вверх) в нижней панели.',
        'Выберите пункт <b>«На экран „Домой“»</b> и нажмите <b>«Добавить»</b>.'
      ];
    }
    if (isAndroid()) {
      return [
        'Откройте меню браузера (три точки <b>⋮</b> в правом верхнем углу).',
        'Нажмите <b>«Установить приложение»</b> или «Добавить на главный экран».',
        'Подтвердите установку — ярлык появится на рабочем столе.'
      ];
    }
    return [
      'В адресной строке Chrome или Edge нажмите значок установки приложения справа.',
      'Либо откройте меню браузера и выберите <b>«Установить приложение»</b>.'
    ];
  }

  function openInstall() {
    els.installSteps.innerHTML = installSteps().map(function (step) {
      return '<li>' + step + '</li>';
    }).join('');
    els.installModal.hidden = false;
    document.body.classList.add('has-modal');
  }

  function closeInstall() {
    if (els.installModal.hidden) return;
    els.installModal.hidden = true;
    document.body.classList.remove('has-modal');
  }

  // ── Напоминания о парах (за 5 минут) ──────────────────────────────

  var REMINDER_STORAGE_KEY = 'pgtu.reminders.enabled';
  var remindersEnabled = true;
  try {
    var storedRem = window.localStorage.getItem(REMINDER_STORAGE_KEY);
    if (storedRem !== null) remindersEnabled = (storedRem === 'true');
  } catch (e) {}

  var lastTriggeredPairKey = null;

  var REMINDER_PHRASES = [
    'У тебя пара, ебень!',
    'Пора бежать!',
    'Запихуй бутик и на пару!',
    'Хватит втыкать, пара через 5 минут!',
    'Ноги в руки и в универ!',
    'Препод уже на подходе, шевели булками!',
    'Доедай шавуху и лети в аудиторию!',
    'Пять минут до звонка, пора двигать!',
    'Включай форсаж, пара сама себя не отсидит!',
    'Оставь рилсы, звонок уже близко!',
    'Шевелись, а то займут козырные места на задней парте!',
    'Хватай рюкзак и стартуй, опоздаешь ведь!',
    'Подъём, боец! До пары ровно 5 минут!'
  ];

  function getRandomPhrase() {
    return REMINDER_PHRASES[Math.floor(Math.random() * REMINDER_PHRASES.length)];
  }

  function playAlertChime() {
    try {
      var AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      var ctx = new AudioContext();
      var now = ctx.currentTime;

      var osc1 = ctx.createOscillator();
      var osc2 = ctx.createOscillator();
      var gain = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';

      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.setValueAtTime(880, now + 0.12); // A5

      osc2.frequency.setValueAtTime(587.33 * 2, now);
      osc2.frequency.setValueAtTime(880 * 2, now + 0.12);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.55);
      osc2.stop(now + 0.55);
    } catch (e) {}
  }

  function triggerVibrate() {
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate([200, 100, 200, 100, 300]);
      }
    } catch (e) {}
  }

  function sendNativeNotification(title, body) {
    var options = {
      body: body,
      icon: 'icons/icon-192.png',
      badge: 'icons/favicon-32.png',
      vibrate: [200, 100, 200, 100, 300],
      tag: 'pgtu-pair-alert',
      renotify: true,
      data: { url: window.location.href },
    };

    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready.then(function (reg) {
            reg.showNotification(title, options);
          }).catch(function () {
            try { new Notification(title, options); } catch (err) {}
          });
        } else {
          new Notification(title, options);
        }
      }
    } catch (e) {}
  }

  function syncReminderButton() {
    if (!els.reminderToggleBtn) return;
    els.reminderToggleBtn.classList.toggle('is-active', remindersEnabled);
    if (els.reminderBtnText) {
      els.reminderBtnText.textContent = remindersEnabled ? '🔔 Вкл' : '🔕 Выкл';
    }
  }

  function toggleReminders() {
    remindersEnabled = !remindersEnabled;
    try {
      window.localStorage.setItem(REMINDER_STORAGE_KEY, String(remindersEnabled));
    } catch (e) {}
    syncReminderButton();

    if (remindersEnabled && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(function () {
        updateReminderStatus();
      });
    }
    updateReminderStatus();
  }

  function getUpcomingLessonInfo() {
    if (!state.group) return null;
    var day = todayId();
    if (!day) return { status: 'weekend' };

    var curMins = getCurrentGmt3Minutes();
    var allLessons = [];

    DATA.pairs.forEach(function (pair) {
      var lessons = lessonsFor(day, pair.number);
      var bell = getBellForPair(pair.number);
      if (lessons.length > 0 && bell) {
        allLessons.push({
          pair: pair,
          lesson: lessons[0],
          bell: bell,
          startMins: parseTimeToMinutes(bell.start),
          endMins: parseTimeToMinutes(bell.end),
        });
      }
    });

    if (allLessons.length === 0) {
      return { status: 'no-lessons-today' };
    }

    for (var i = 0; i < allLessons.length; i++) {
      var item = allLessons[i];
      if (curMins >= item.startMins && curMins <= item.endMins) {
        return {
          status: 'in-progress',
          item: item,
          minutesLeft: item.endMins - curMins,
        };
      }
    }

    for (var j = 0; j < allLessons.length; j++) {
      var next = allLessons[j];
      if (curMins < next.startMins) {
        return {
          status: 'upcoming',
          item: next,
          minutesUntil: next.startMins - curMins,
        };
      }
    }

    return { status: 'finished' };
  }

  function showUrgentModal(phrase, lesson, bell, minutes) {
    if (!els.reminderModal) return;
    if (els.reminderPhrase) els.reminderPhrase.textContent = phrase;
    if (els.reminderLessonDetails) {
      var roomStr = lesson.room ? 'ауд. ' + escapeHtml(lesson.room) : 'аудитория не указана';
      var teacherStr = lesson.teacher ? escapeHtml(lesson.teacher) : '';
      var typeStr = lesson.typeLabel || 'Пара';

      els.reminderLessonDetails.innerHTML =
        '<div class="urgent-lesson-top">' +
          '<span class="urgent-time">' + escapeHtml(bell.start) + ' — ' + escapeHtml(bell.end) + '</span>' +
          '<span class="urgent-room">' + roomStr + '</span>' +
        '</div>' +
        '<div class="urgent-subject">' + escapeHtml(lesson.subject) + '</div>' +
        '<div class="urgent-meta">' +
          '<span class="urgent-type">' + escapeHtml(typeStr) + '</span>' +
          (teacherStr ? '<span class="urgent-teacher">' + teacherStr + '</span>' : '') +
        '</div>' +
        '<div class="urgent-countdown">До звонка осталось: <b>' + (minutes != null ? minutes : 5) + ' мин</b></div>';
    }

    els.reminderModal.hidden = false;
    document.body.classList.add('has-modal');
  }

  function closeReminderModal() {
    if (!els.reminderModal || els.reminderModal.hidden) return;
    els.reminderModal.hidden = true;
    document.body.classList.remove('has-modal');
  }

  function updateReminderStatus() {
    if (!els.reminderBar) return;
    if (!state.group) {
      els.reminderBar.hidden = true;
      return;
    }

    var info = getUpcomingLessonInfo();
    if (!info) {
      els.reminderBar.hidden = true;
      return;
    }

    els.reminderBar.hidden = false;

    var tomorrowStr = gmt3DateStr(1);
    var tomorrowSession = getSessionEventsForGroup(state.group).filter(function (e) {
      return e.date === tomorrowStr;
    });
    var curHour = Math.floor(getCurrentGmt3Minutes() / 60);

    if (tomorrowSession.length && curHour >= 10 && (info.status === 'weekend' || info.status === 'no-lessons-today' || info.status === 'finished')) {
      var ev = tomorrowSession[0];
      var evBell = getBellForPair(ev.pair);
      els.reminderBar.className = 'reminder-bar reminder-bar--upcoming';
      els.reminderBar.innerHTML =
        '<span class="reminder-bar__icon">🎓</span>' +
        '<div class="reminder-bar__content">' +
          '<span class="reminder-bar__label">ЗАВТРА СЕССИЯ:</span> ' +
          '<b>' + escapeHtml(ev.kindLabel) + ' · ' + escapeHtml(ev.subject) + '</b> ' +
          (ev.room ? '<span class="reminder-bar__room">ауд. ' + escapeHtml(ev.room) + '</span>' : '') +
          '<span class="reminder-bar__note">в ' + escapeHtml(evBell ? evBell.start : (toRoman(ev.pair) + ' пара')) +
          (tomorrowSession.length > 1 ? ' (и ещё ' + (tomorrowSession.length - 1) + ')' : '') + '</span>' +
        '</div>';
      return;
    }

    if (info.status === 'weekend') {
      els.reminderBar.className = 'reminder-bar reminder-bar--calm';
      els.reminderBar.innerHTML =
        '<span class="reminder-bar__icon">☕</span>' +
        '<span class="reminder-bar__text">Сегодня выходной! Занятий нет, отдыхаем.</span>';
      return;
    }

    if (info.status === 'no-lessons-today') {
      els.reminderBar.className = 'reminder-bar reminder-bar--calm';
      els.reminderBar.innerHTML =
        '<span class="reminder-bar__icon">🎉</span>' +
        '<span class="reminder-bar__text">На сегодня занятий в расписании нет.</span>';
      return;
    }

    if (info.status === 'finished') {
      els.reminderBar.className = 'reminder-bar reminder-bar--calm';
      els.reminderBar.innerHTML =
        '<span class="reminder-bar__icon">✨</span>' +
        '<span class="reminder-bar__text">Все пары на сегодня закончились! Свобода.</span>';
      return;
    }

    if (info.status === 'in-progress') {
      var curLesson = info.item.lesson;
      var curBell = info.item.bell;
      els.reminderBar.className = 'reminder-bar reminder-bar--active';
      els.reminderBar.innerHTML =
        '<span class="pulse-dot"></span>' +
        '<div class="reminder-bar__content">' +
          '<span class="reminder-bar__label">СЕЙЧАС ИДЁТ:</span> ' +
          '<b>' + escapeHtml(curLesson.subject) + '</b> ' +
          (curLesson.room ? '<span class="reminder-bar__room">ауд. ' + escapeHtml(curLesson.room) + '</span>' : '') +
          '<span class="reminder-bar__note">до конца ' + info.minutesLeft + ' мин (' + escapeHtml(curBell.end) + ')</span>' +
        '</div>';
      return;
    }

    if (info.status === 'upcoming') {
      var upLesson = info.item.lesson;
      var upBell = info.item.bell;
      var mins = info.minutesUntil;

      if (mins <= 5 && mins >= 0) {
        var pairKey = todayId() + '-' + info.item.pair.number + '-' + effectiveWeek();
        var phrase = getRandomPhrase();

        if (remindersEnabled && lastTriggeredPairKey !== pairKey) {
          lastTriggeredPairKey = pairKey;
          playAlertChime();
          triggerVibrate();
          showUrgentModal(phrase, upLesson, upBell, mins);
          sendNativeNotification(phrase, 'Через ' + mins + ' мин: ' + upLesson.subject + (upLesson.room ? ' (ауд. ' + upLesson.room + ')' : ''));
        }

        els.reminderBar.className = 'reminder-bar reminder-bar--urgent';
        els.reminderBar.innerHTML =
          '<span class="urgent-pulse-icon">🚨</span>' +
          '<div class="reminder-bar__content">' +
            '<span class="reminder-bar__alert-title">' + escapeHtml(phrase) + '</span> ' +
            '<span class="reminder-bar__text">Через <b>' + mins + ' мин</b>: ' + escapeHtml(upLesson.subject) + '</span> ' +
            (upLesson.room ? '<span class="reminder-bar__room">ауд. ' + escapeHtml(upLesson.room) + '</span>' : '') +
          '</div>' +
          '<button class="btn btn--solid btn--xs reminder-bar__action" type="button" id="reminder-bar-open">Открыть</button>';

        var openBtn = document.getElementById('reminder-bar-open');
        if (openBtn) {
          openBtn.addEventListener('click', function () {
            showUrgentModal(phrase, upLesson, upBell, mins);
          });
        }
      } else {
        els.reminderBar.className = 'reminder-bar reminder-bar--upcoming';
        els.reminderBar.innerHTML =
          '<span class="reminder-bar__icon">⏳</span>' +
          '<div class="reminder-bar__content">' +
            '<span class="reminder-bar__label">Следующая пара:</span> ' +
            '<b>' + escapeHtml(upLesson.subject) + '</b> ' +
            (upLesson.room ? '<span class="reminder-bar__room">ауд. ' + escapeHtml(upLesson.room) + '</span>' : '') +
            '<span class="reminder-bar__note">через ' + mins + ' мин (в ' + escapeHtml(upBell.start) + ')</span>' +
          '</div>';
      }
    }
  }

  function triggerTestReminder() {
    var phrase = getRandomPhrase();
    var info = getUpcomingLessonInfo();
    var lesson, bell;

    if (info && (info.item || info.status === 'in-progress')) {
      lesson = info.item.lesson;
      bell = info.item.bell;
    } else {
      lesson = {
        subject: 'Прикладной искусственный интеллект',
        type: 'lecture',
        typeLabel: 'Лекция',
        room: '5.410',
        teacher: 'Тютюников В. А.',
      };
      bell = { start: '10:00', end: '11:20' };
    }

    playAlertChime();
    triggerVibrate();
    showUrgentModal(phrase, lesson, bell, 5);

    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        sendNativeNotification(phrase, 'Через 5 минут пара: ' + lesson.subject + ' (ауд. ' + lesson.room + ')');
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then(function (perm) {
          if (perm === 'granted') {
            sendNativeNotification(phrase, 'Через 5 минут пара: ' + lesson.subject + ' (ауд. ' + lesson.room + ')');
          }
        });
      }
    }
  }

  // ── Сессия (Календарь экзаменов и зачётов) ───────────────────────

  var selectedSessionDate = null;

  function gmt3DateStr(offsetDays) {
    var now = new Date(Date.now() + 3 * 3600000 + (offsetDays || 0) * 86400000);
    return now.getUTCFullYear() + '-' + pad2(now.getUTCMonth() + 1) + '-' + pad2(now.getUTCDate());
  }

  function formatRussianDate(dateStr) {
    var d = parseLocalDate(dateStr);
    var months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    var weekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    return d.getDate() + ' ' + months[d.getMonth()] + ' (' + weekdays[d.getDay()] + ')';
  }

  function getSessionEventsForGroup(groupId) {
    if (!DATA || !DATA.session || !groupId) return [];
    return DATA.session
      .filter(function (ev) { return ev.group === groupId; })
      .slice()
      .sort(function (a, b) {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.pair - b.pair;
      });
  }

  function renderSessionMonth(year, monthIndex, title, eventsByDate, todayStr) {
    var firstDay = new Date(year, monthIndex, 1);
    var daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    var startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0

    var weekdaysHtml = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(function (w) {
      return '<div class="cal-weekday">' + w + '</div>';
    }).join('');

    var cellsHtml = '';
    for (var b = 0; b < startOffset; b++) {
      cellsHtml += '<div class="cal-day cal-day--blank"></div>';
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var dateStr = year + '-' + pad2(monthIndex + 1) + '-' + pad2(day);
      var dayEvents = eventsByDate[dateStr] || [];
      var dow = new Date(year, monthIndex, day).getDay();
      var isWeekend = (dow === 0 || dow === 6);
      var isToday = (dateStr === todayStr);
      var isSelected = (dateStr === selectedSessionDate);
      var hasExam = dayEvents.some(function (e) { return e.kind === 'exam'; });

      var tag = '';
      if (dayEvents.length) {
        var first = dayEvents[0];
        tag = first.kind === 'exam' ? 'ЭКЗ' :
              first.kind === 'diff_credit' ? 'ДИФ' :
              first.kind === 'credit' ? 'ЗАЧ' : 'КР';
        if (dayEvents.length > 1) tag += ' +' + (dayEvents.length - 1);
      }

      var cls = 'cal-day' +
        (isWeekend ? ' is-weekend' : '') +
        (isToday ? ' is-today' : '') +
        (dayEvents.length ? ' has-event' : '') +
        (hasExam ? ' has-exam' : '') +
        (isSelected ? ' is-selected' : '');

      cellsHtml += '<button type="button" class="' + cls + '"' +
        (dayEvents.length ? ' data-session-date="' + dateStr + '"' : ' disabled') + '>' +
        '<span>' + day + '</span>' +
        (tag ? '<span class="cal-day__tag">' + tag + '</span>' : '') +
      '</button>';
    }

    return '<div class="cal-month">' +
      '<div class="cal-month__title">' + escapeHtml(title) + '</div>' +
      '<div class="cal-weekdays">' + weekdaysHtml + '</div>' +
      '<div class="cal-grid">' + cellsHtml + '</div>' +
    '</div>';
  }

  function renderSession() {
    if (!els.sessionCalendar || !els.sessionList) return;

    var hasGroup = !!state.group;
    if (els.sessionEmptyGroup) els.sessionEmptyGroup.hidden = hasGroup;
    if (els.sessionLayout) els.sessionLayout.hidden = !hasGroup;
    if (!hasGroup) return;

    var group = groupById(state.group);
    var events = getSessionEventsForGroup(state.group);

    if (els.sessionGroupSubtitle) {
      els.sessionGroupSubtitle.textContent = (group ? group.name : state.group) + ' · Декабрь 2026 — Январь 2027 (' + events.length + ' соб.)';
    }

    var eventsByDate = {};
    events.forEach(function (ev) {
      if (!eventsByDate[ev.date]) eventsByDate[ev.date] = [];
      eventsByDate[ev.date].push(ev);
    });

    var todayStr = gmt3DateStr(0);
    els.sessionCalendar.innerHTML =
      renderSessionMonth(2026, 11, 'Декабрь 2026', eventsByDate, todayStr) +
      renderSessionMonth(2027, 0, 'Январь 2027', eventsByDate, todayStr);

    if (!events.length) {
      els.sessionList.innerHTML = '<div class="hw-notes-empty">Для этой группы события сессии не найдены.</div>';
      return;
    }

    var todayDate = parseLocalDate(todayStr);

    els.sessionList.innerHTML = events.map(function (ev) {
      var bell = getBellForPair(ev.pair);
      var timeStr = bell ? (bell.start + ' — ' + bell.end) : (toRoman(ev.pair) + ' пара');
      var evDate = parseLocalDate(ev.date);
      var diffDays = Math.round((evDate - todayDate) / 86400000);
      var isPast = diffDays < 0;
      var isHighlighted = (selectedSessionDate === ev.date);

      var countdownText = diffDays === 0 ? 'СЕГОДНЯ' :
        diffDays === 1 ? 'ЗАВТРА' :
        diffDays > 1 ? ('Через ' + diffDays + ' дн.') :
        'Прошло';

      return '<article class="session-item' +
        (isPast ? ' is-past' : '') +
        (isHighlighted ? ' is-highlighted' : '') +
        '" data-event-date="' + ev.date + '">' +
        '<div class="session-item__top">' +
          '<span class="session-item__date">' + escapeHtml(formatRussianDate(ev.date)) + ' · ' + escapeHtml(timeStr) + '</span>' +
          '<div class="session-item__badges">' +
            '<span class="session-countdown' + (diffDays >= 0 && diffDays <= 1 ? ' is-soon' : '') + '">' + escapeHtml(countdownText) + '</span>' +
            '<span class="session-kind-badge session-kind--' + escapeHtml(ev.kind) + '">' + escapeHtml(ev.kindLabel) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="session-item__subject">' + escapeHtml(ev.subject) + '</div>' +
        '<div class="session-item__meta">' +
          (ev.room ? '<span class="session-item__room">ауд. ' + escapeHtml(ev.room) + '</span>' : '') +
          (ev.teacher ? '<span>' + escapeHtml(ev.teacher) + '</span>' : '') +
        '</div>' +
      '</article>';
    }).join('');
  }

  // ── Домашние задания и заметки ──────────────────────────────────

  var HW_STORAGE_KEY = 'pgtu.homework.notes';
  var TG_API_STORAGE_KEY = 'pgtu.tg.apiUrl';
  var TG_SESSION_STORAGE_KEY = 'pgtu.tg.session';
  var DEFAULT_TG_API_URL = 'https://pgtu-schedule-bot.onrender.com';

  var hwState = {
    filter: 'all', // 'all' | 'active'
    activeSubject: null,
    notes: {}, // { [subject]: [{ id, text, done, createdAt }] }
  };

  var tgState = {
    apiUrl: DEFAULT_TG_API_URL,
    session: null, // { token, telegramId, username, firstName }
    pollTimer: null,
  };

  function loadHomeworkNotes() {
    try {
      var raw = window.localStorage.getItem(HW_STORAGE_KEY);
      hwState.notes = raw ? JSON.parse(raw) : {};
    } catch (e) {
      hwState.notes = {};
    }
  }

  function saveHomeworkNotes() {
    try {
      window.localStorage.setItem(HW_STORAGE_KEY, JSON.stringify(hwState.notes));
    } catch (e) {}
    pushNotesToCloud();
  }

  function loadTelegramState() {
    try {
      var urlParams = new URLSearchParams(window.location.search);
      var apiFromUrl = urlParams.get('api');
      if (apiFromUrl) {
        window.localStorage.setItem(TG_API_STORAGE_KEY, apiFromUrl.replace(/\/+$/, ''));
      }
      tgState.apiUrl = window.localStorage.getItem(TG_API_STORAGE_KEY) || DEFAULT_TG_API_URL;
      var rawSess = window.localStorage.getItem(TG_SESSION_STORAGE_KEY);
      tgState.session = rawSess ? JSON.parse(rawSess) : null;
    } catch (e) {
      tgState.session = null;
    }
  }

  function getSubjectsForGroup(groupId) {
    if (!DATA || !DATA.lessons || !groupId) return [];
    var map = {};
    DATA.lessons.forEach(function (lesson) {
      if (lesson.groups.indexOf(groupId) === -1) return;
      if (!map[lesson.subject]) {
        map[lesson.subject] = {
          subject: lesson.subject,
          types: [],
          teachers: [],
        };
      }
      var entry = map[lesson.subject];
      if (lesson.typeLabel && entry.types.indexOf(lesson.typeLabel) === -1) {
        entry.types.push(lesson.typeLabel);
      }
      if (lesson.teacher && entry.teachers.indexOf(lesson.teacher) === -1) {
        entry.teachers.push(lesson.teacher);
      }
    });

    return Object.keys(map).sort(function (a, b) {
      return a.localeCompare(b, 'ru');
    }).map(function (key) { return map[key]; });
  }

  function getSubjectNotes(subject) {
    return Array.isArray(hwState.notes[subject]) ? hwState.notes[subject] : [];
  }

  function countActiveNotesTotal(subjects) {
    var total = 0;
    subjects.forEach(function (item) {
      var list = getSubjectNotes(item.subject);
      list.forEach(function (n) {
        if (!n.done) total++;
      });
    });
    return total;
  }

  function formatShortDate(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function renderHomework() {
    if (!els.hwSubjectsGrid) return;

    var hasGroup = !!state.group;
    if (els.hwEmptyGroup) els.hwEmptyGroup.hidden = hasGroup;
    els.hwSubjectsGrid.hidden = !hasGroup;

    if (!hasGroup) {
      if (els.hwTabBadge) els.hwTabBadge.hidden = true;
      return;
    }

    var group = groupById(state.group);
    if (els.hwGroupSubtitle) {
      els.hwGroupSubtitle.textContent = (group ? group.name : state.group) + ' · Нажмите на предмет, чтобы добавить заметку';
    }

    var subjects = getSubjectsForGroup(state.group);
    var totalActive = countActiveNotesTotal(subjects);

    if (els.hwTabBadge) {
      els.hwTabBadge.textContent = String(totalActive);
      els.hwTabBadge.hidden = totalActive === 0;
    }

    if (els.hwFilter) {
      Array.prototype.forEach.call(els.hwFilter.querySelectorAll('[data-hw-filter]'), function (btn) {
        btn.classList.toggle('is-active', btn.dataset.hwFilter === hwState.filter);
      });
    }

    var visibleSubjects = subjects.filter(function (item) {
      if (hwState.filter !== 'active') return true;
      return getSubjectNotes(item.subject).some(function (n) { return !n.done; });
    });

    if (!visibleSubjects.length) {
      els.hwSubjectsGrid.innerHTML =
        '<div class="hw-notes-empty" style="grid-column: 1 / -1;">' +
          (hwState.filter === 'active'
            ? 'Нет активных заданий. Переключитесь на «Все», чтобы добавить новую заметку.'
            : 'Для этой группы предметы не найдены.') +
        '</div>';
      return;
    }

    els.hwSubjectsGrid.innerHTML = visibleSubjects.map(function (item) {
      var notes = getSubjectNotes(item.subject);
      var activeNotes = notes.filter(function (n) { return !n.done; });
      var metaParts = [];
      if (item.types.length) metaParts.push(item.types.join(', '));
      if (item.teachers.length) metaParts.push(item.teachers.join(', '));

      var previewHtml = '';
      if (activeNotes.length) {
        previewHtml = '<div class="hw-card__preview">' +
          activeNotes.slice(0, 2).map(function (n) {
            return '<div class="hw-preview-item">' + escapeHtml(n.text) + '</div>';
          }).join('') +
          (activeNotes.length > 2 ? '<div class="hw-preview-item" style="color:var(--text-dim);">и ещё ' + (activeNotes.length - 2) + '…</div>' : '') +
        '</div>';
      }

      var countLabel = activeNotes.length
        ? activeNotes.length + ' ' + (activeNotes.length === 1 ? 'задача' : activeNotes.length < 5 ? 'задачи' : 'задач')
        : (notes.length ? 'Всё сделано' : 'Нет задач');

      return '<button type="button" class="hw-card' + (activeNotes.length ? ' has-tasks' : '') + '" data-hw-subject="' + escapeHtml(item.subject) + '">' +
        '<div class="hw-card__header">' +
          '<h3 class="hw-card__title">' + escapeHtml(item.subject) + '</h3>' +
          '<span class="hw-card__count">' + escapeHtml(countLabel) + '</span>' +
        '</div>' +
        (metaParts.length ? '<div class="hw-card__meta">' + escapeHtml(metaParts.join(' · ')) + '</div>' : '') +
        previewHtml +
      '</button>';
    }).join('');
  }

  function renderHwModalNotes() {
    if (!els.hwNotesList || !hwState.activeSubject) return;
    var notes = getSubjectNotes(hwState.activeSubject);

    if (!notes.length) {
      els.hwNotesList.innerHTML = '<div class="hw-notes-empty">Заметок пока нет. Добавьте первое задание выше!</div>';
      return;
    }

    els.hwNotesList.innerHTML = notes.map(function (note) {
      return '<div class="hw-note-item' + (note.done ? ' is-done' : '') + '" data-note-id="' + escapeHtml(note.id) + '">' +
        '<input type="checkbox" class="hw-note-check" aria-label="Отметить выполненным"' + (note.done ? ' checked' : '') + '>' +
        '<div class="hw-note-body">' +
          '<div class="hw-note-text">' + escapeHtml(note.text) + '</div>' +
          '<span class="hw-note-date">' + escapeHtml(formatShortDate(note.createdAt)) + '</span>' +
        '</div>' +
        '<button type="button" class="hw-note-delete" aria-label="Удалить заметку" title="Удалить">×</button>' +
      '</div>';
    }).join('');
  }

  function openHwModal(subject) {
    if (!els.hwModal) return;
    hwState.activeSubject = subject;
    if (els.hwModalTitle) els.hwModalTitle.textContent = subject;
    if (els.hwModalMeta) {
      var group = groupById(state.group);
      els.hwModalMeta.textContent = (group ? group.name : 'ПРЕДМЕТ') + ' · ЗАМЕТКИ';
    }
    renderHwModalNotes();
    els.hwModal.hidden = false;
    document.body.classList.add('has-modal');
    if (els.hwInput) els.hwInput.focus();
  }

  function closeHwModal() {
    if (!els.hwModal || els.hwModal.hidden) return;
    els.hwModal.hidden = true;
    hwState.activeSubject = null;
    document.body.classList.remove('has-modal');
  }

  // ── Telegram Sync API ───────────────────────────────────────────

  function syncTelegramUI() {
    if (els.tgAuthBtn && els.tgAuthText) {
      var connected = !!(tgState.session && tgState.session.token);
      els.tgAuthBtn.classList.toggle('is-connected', connected);
      els.tgAuthText.textContent = connected
        ? ('@' + (tgState.session.username || tgState.session.firstName || 'Telegram'))
        : 'Telegram';
    }

    if (els.tgApiInput && document.activeElement !== els.tgApiInput) {
      els.tgApiInput.value = tgState.apiUrl || '';
    }

    if (els.tgStatusBox) {
      if (tgState.session && tgState.session.token) {
        els.tgStatusBox.innerHTML =
          'Статус: <b>Подключено</b> (' +
          escapeHtml(tgState.session.firstName || '') +
          (tgState.session.username ? ' · @' + escapeHtml(tgState.session.username) : '') +
          ')<br>Заметки и напоминания синхронизируются с ботом.';
      } else if (tgState.apiUrl) {
        els.tgStatusBox.innerHTML = 'Сервер настроен: <b>' + escapeHtml(tgState.apiUrl) + '</b><br>Нажмите «Войти через Telegram» для привязки аккаунта.';
      } else {
        els.tgStatusBox.innerHTML = 'Сервер бота ещё не привязан. Запустите сервер из папки <code>bot/</code> и вставьте его URL ниже, чтобы включить облачную синхронизацию и пуши в Telegram.';
      }
    }

    if (els.tgLoginAction) els.tgLoginAction.hidden = !!(tgState.session && tgState.session.token);
    if (els.tgLogoutAction) els.tgLogoutAction.hidden = !(tgState.session && tgState.session.token);
  }

  function openTgModal() {
    if (!els.tgModal) return;
    syncTelegramUI();
    els.tgModal.hidden = false;
    document.body.classList.add('has-modal');
  }

  function closeTgModal() {
    if (!els.tgModal || els.tgModal.hidden) return;
    els.tgModal.hidden = true;
    document.body.classList.remove('has-modal');
    if (tgState.pollTimer) {
      clearInterval(tgState.pollTimer);
      tgState.pollTimer = null;
    }
  }

  function fetchCloudNotes() {
    if (!tgState.apiUrl || !tgState.session || !tgState.session.token) return;
    if (els.hwSyncBtn) els.hwSyncBtn.textContent = '↻ …';
    fetch(tgState.apiUrl + '/api/notes', {
      headers: { 'Authorization': 'Bearer ' + tgState.session.token },
    }).then(function (res) {
      if (res.status === 401) {
        tgState.session = null;
        try { window.localStorage.removeItem(TG_SESSION_STORAGE_KEY); } catch (e) {}
        syncTelegramUI();
        return null;
      }
      return res.ok ? res.json() : null;
    }).then(function (data) {
      if (els.hwSyncBtn) els.hwSyncBtn.textContent = '↻ Обновить';
      if (!data || !data.notes) return;
      hwState.notes = data.notes;
      try {
        window.localStorage.setItem(HW_STORAGE_KEY, JSON.stringify(hwState.notes));
      } catch (e) {}
      if (data.group && data.group !== state.group) {
        applyGroup(data.group);
        saveSelection();
        renderSchedule();
      }
      renderHomework();
      renderHwModalNotes();
    }).catch(function () {
      if (els.hwSyncBtn) els.hwSyncBtn.textContent = '↻ Обновить';
    });
  }

  function pushNotesToCloud() {
    if (!tgState.apiUrl || !tgState.session || !tgState.session.token) return;
    fetch(tgState.apiUrl + '/api/notes', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + tgState.session.token,
      },
      body: JSON.stringify({
        group: state.group,
        notes: hwState.notes,
      }),
    }).catch(function () {});
  }

  function startTelegramLogin() {
    if (!tgState.apiUrl) {
      if (els.tgStatusBox) {
        els.tgStatusBox.innerHTML = '<b>Сначала укажите URL сервера бота</b> в поле выше и нажмите «Сохранить».';
      }
      if (els.tgApiInput) els.tgApiInput.focus();
      return;
    }

    if (els.tgLoginAction) {
      els.tgLoginAction.disabled = true;
      els.tgLoginAction.textContent = 'Генерируем ссылку…';
    }

    fetch(tgState.apiUrl + '/api/auth/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ group: state.group, notes: hwState.notes }),
    }).then(function (res) {
      if (!res.ok) throw new Error('Auth init failed');
      return res.json();
    }).then(function (data) {
      if (!data.botUrl || !data.code) throw new Error('Invalid response');
      window.open(data.botUrl, '_blank', 'noopener');
      if (els.tgStatusBox) {
        els.tgStatusBox.innerHTML =
          'Нажмите кнопку ниже, чтобы открыть бота и нажать <b>Start</b>:<br><br>' +
          '<a class="btn btn--solid btn--sm" href="' + escapeHtml(data.botUrl) + '" target="_blank" rel="noopener">Открыть @timemanager_agent</a><br><br>' +
          '<span style="font-size:12px;color:var(--text-muted);">Ожидаем подтверждения…</span>';
      }

      if (tgState.pollTimer) clearInterval(tgState.pollTimer);
      tgState.pollTimer = setInterval(function () {
        fetch(tgState.apiUrl + '/api/auth/status?code=' + encodeURIComponent(data.code))
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (st) {
            if (st && st.authenticated && st.session) {
              clearInterval(tgState.pollTimer);
              tgState.pollTimer = null;
              tgState.session = st.session;
              try {
                window.localStorage.setItem(TG_SESSION_STORAGE_KEY, JSON.stringify(st.session));
              } catch (e) {}
              if (st.notes) {
                hwState.notes = st.notes;
                try {
                  window.localStorage.setItem(HW_STORAGE_KEY, JSON.stringify(hwState.notes));
                } catch (e) {}
              }
              syncTelegramUI();
              renderHomework();
              if (els.tgLoginAction) {
                els.tgLoginAction.disabled = false;
                els.tgLoginAction.textContent = 'Войти через Telegram';
              }
            }
          }).catch(function () {});
      }, 2000);
    }).catch(function () {
      if (els.tgStatusBox) {
        els.tgStatusBox.innerHTML = 'Не удалось подключиться к серверу <b>' + escapeHtml(tgState.apiUrl) + '</b>. Проверьте адрес и работу бота.';
      }
      if (els.tgLoginAction) {
        els.tgLoginAction.disabled = false;
        els.tgLoginAction.textContent = 'Войти через Telegram';
      }
    });
  }

  // ── Обработчики событий ──────────────────────────────────────────

  els.changeGroup.addEventListener('click', openSetup);
  els.emptyChoose.addEventListener('click', openSetup);

  els.setupModal.addEventListener('click', function (event) {
    if (event.target.closest('[data-setup-close]')) {
      closeSetup();
      return;
    }

    var facultyBtn = event.target.closest('[data-faculty]');
    if (facultyBtn) {
      var facultyId = facultyBtn.dataset.faculty;
      if (draft.faculty !== facultyId) {
        draft.course = null;
        draft.group = null;
      }
      draft.faculty = facultyId;
      renderSetup();
      focusOption(els.setupFaculties, 'faculty', facultyId);
      return;
    }

    var courseBtn = event.target.closest('[data-course]');
    if (courseBtn) {
      var number = Number(courseBtn.dataset.course);
      var faculty = facultyById(draft.faculty);
      var course = courseByNumber(faculty, number);

      draft.course = number;
      if (!course || course.groups.indexOf(draft.group) === -1) draft.group = null;

      renderSetup();
      focusOption(els.setupCourses, 'course', String(number));
      return;
    }

    var groupBtn = event.target.closest('[data-group]');
    if (groupBtn) {
      draft.group = groupBtn.dataset.group;
      markActive(els.setupGroups, 'group', draft.group);
      els.setupApply.disabled = false;
    }
  });

  els.setupApply.addEventListener('click', function () {
    if (!draft.group) return;

    state.faculty = draft.faculty;
    state.course = draft.course;
    state.group = draft.group;

    saveSelection();
    writeHash();
    closeSetup();
    render();
  });

  els.weekSwitch.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-week]');
    if (!btn) return;
    state.week = btn.dataset.week;
    state.weekAuto = false;
    writeHash();
    render();
  });

  els.autoWeek.addEventListener('click', function () {
    if (state.weekAuto) {
      state.week = currentWeek();
      state.weekAuto = false;
    } else {
      state.weekAuto = true;
    }
    writeHash();
    render();
  });

  els.tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      state.view = tab.dataset.view;
      writeHash();
      syncControls();
      if (state.view === 'homework') {
        fetchCloudNotes();
      }
    });
  });

  if (els.hwSyncBtn) {
    els.hwSyncBtn.addEventListener('click', fetchCloudNotes);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      fetchCloudNotes();
    }
  });

  window.addEventListener('focus', fetchCloudNotes);

  // Mobile day filter clicks
  if (els.mobileDayFilter) {
    els.mobileDayFilter.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-day]');
      if (!btn) return;
      state.mobileDay = btn.dataset.day;
      writeHash();
      syncControls();
      renderMobileDayStack();
    });
  }

  window.addEventListener('hashchange', function () {
    readHash();
    render();
  });

  els.spinWheel.addEventListener('click', spinWheel);
  els.installBtn.addEventListener('click', openInstall);

  if (els.reminderToggleBtn) {
    els.reminderToggleBtn.addEventListener('click', toggleReminders);
  }
  if (els.reminderTestBtn) {
    els.reminderTestBtn.addEventListener('click', triggerTestReminder);
  }
  if (els.reminderModal) {
    els.reminderModal.addEventListener('click', function (event) {
      if (event.target.closest('[data-reminder-close]')) closeReminderModal();
    });
  }

  els.installModal.addEventListener('click', function (event) {
    if (event.target.closest('[data-install-close]')) closeInstall();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeInstall();
      closeSetup();
      closeReminderModal();
      closeHwModal();
      closeTgModal();
    }
  });

  if (els.hwChooseGroup) {
    els.hwChooseGroup.addEventListener('click', openSetup);
  }

  if (els.hwFilter) {
    els.hwFilter.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-hw-filter]');
      if (!btn) return;
      hwState.filter = btn.dataset.hwFilter;
      renderHomework();
    });
  }

  if (els.hwSubjectsGrid) {
    els.hwSubjectsGrid.addEventListener('click', function (event) {
      var card = event.target.closest('[data-hw-subject]');
      if (!card) return;
      openHwModal(card.dataset.hwSubject);
    });
  }

  if (els.hwModal) {
    els.hwModal.addEventListener('click', function (event) {
      if (event.target.closest('[data-hw-close]')) {
        closeHwModal();
      }
    });
  }

  if (els.hwAddForm) {
    els.hwAddForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!hwState.activeSubject || !els.hwInput) return;
      var text = els.hwInput.value.trim();
      if (!text) return;

      if (!Array.isArray(hwState.notes[hwState.activeSubject])) {
        hwState.notes[hwState.activeSubject] = [];
      }
      hwState.notes[hwState.activeSubject].unshift({
        id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 6),
        text: text,
        done: false,
        createdAt: Date.now(),
      });
      els.hwInput.value = '';
      saveHomeworkNotes();
      renderHwModalNotes();
      renderHomework();
    });
  }

  if (els.hwNotesList) {
    els.hwNotesList.addEventListener('click', function (event) {
      var itemEl = event.target.closest('[data-note-id]');
      if (!itemEl || !hwState.activeSubject) return;
      var noteId = itemEl.dataset.noteId;
      var list = getSubjectNotes(hwState.activeSubject);

      if (event.target.closest('.hw-note-delete')) {
        hwState.notes[hwState.activeSubject] = list.filter(function (n) { return n.id !== noteId; });
        saveHomeworkNotes();
        renderHwModalNotes();
        renderHomework();
        return;
      }

      if (event.target.classList.contains('hw-note-check')) {
        list.forEach(function (n) {
          if (n.id === noteId) n.done = !n.done;
        });
        saveHomeworkNotes();
        renderHwModalNotes();
        renderHomework();
      }
    });
  }

  if (els.sessionChooseGroup) {
    els.sessionChooseGroup.addEventListener('click', openSetup);
  }

  if (els.sessionCalendar) {
    els.sessionCalendar.addEventListener('click', function (event) {
      var dayBtn = event.target.closest('[data-session-date]');
      if (!dayBtn) return;
      var dateStr = dayBtn.dataset.sessionDate;
      selectedSessionDate = (selectedSessionDate === dateStr) ? null : dateStr;
      renderSession();
      if (selectedSessionDate && els.sessionList) {
        var target = els.sessionList.querySelector('[data-event-date="' + selectedSessionDate + '"]');
        if (target && target.scrollIntoView) {
          target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    });
  }

  if (els.tgAuthBtn) {
    els.tgAuthBtn.addEventListener('click', openTgModal);
  }

  if (els.tgModal) {
    els.tgModal.addEventListener('click', function (event) {
      if (event.target.closest('[data-tg-close]')) closeTgModal();
    });
  }

  if (els.tgSaveApi) {
    els.tgSaveApi.addEventListener('click', function () {
      if (!els.tgApiInput) return;
      tgState.apiUrl = els.tgApiInput.value.trim().replace(/\/+$/, '');
      try {
        window.localStorage.setItem(TG_API_STORAGE_KEY, tgState.apiUrl);
      } catch (e) {}
      syncTelegramUI();
    });
  }

  if (els.tgLoginAction) {
    els.tgLoginAction.addEventListener('click', startTelegramLogin);
  }

  if (els.tgLogoutAction) {
    els.tgLogoutAction.addEventListener('click', function () {
      tgState.session = null;
      try {
        window.localStorage.removeItem(TG_SESSION_STORAGE_KEY);
      } catch (e) {}
      syncTelegramUI();
    });
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installPrompt = event;
    if (els.installNative) els.installNative.hidden = false;
    if (els.installBtn) {
      els.installBtn.hidden = false;
      els.installBtn.classList.add('is-ready');
    }
  });

  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    if (els.installNative) els.installNative.hidden = true;
    if (els.installBtn) els.installBtn.hidden = true;
    closeInstall();
  });

  if (els.installNative) {
    els.installNative.addEventListener('click', function () {
      if (!installPrompt) return;
      var prompt = installPrompt;
      els.installNative.hidden = true;
      installPrompt = null;
      prompt.prompt();
      if (prompt.userChoice && typeof prompt.userChoice.then === 'function') {
        prompt.userChoice.then(function (res) {
          if (res && res.outcome === 'accepted' && els.installBtn) {
            els.installBtn.hidden = true;
          }
          closeInstall();
        });
      } else {
        closeInstall();
      }
    });
  }

  // ── Инициализация ────────────────────────────────────────────────

  loadHomeworkNotes();
  loadTelegramState();
  readHash();

  if (!state.mobileDay) {
    state.mobileDay = isMobileViewport() ? (todayId() || 'mon') : 'all';
  }

  if (!state.group) readStored();

  window.addEventListener('resize', function () {
    renderMobileDayStack();
  });

  if (state.group) {
    saveSelection();
    writeHash();
  }

  renderHeader();
  renderClockTicks();
  renderWheel();
  updateClock();
  setInterval(updateClock, 1000);

  // Каждую минуту проверяем, не сменилась ли текущая пара
  setInterval(function () {
    if (state.view === 'schedule') renderScheduleTable();
    if (state.view === 'bells') renderBells();
  }, 60000);

  // Каждые 10 секунд проверяем статус напоминалки за 5 минут
  setInterval(updateReminderStatus, 10000);

  render();
  fetchCloudNotes();
  syncInstallButton();

  if (!state.group) openSetup();

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
