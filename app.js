(function () {
  "use strict";

  var L = globalThis.LaborLogic;
  var KEY = "olivia-contracciones-v1";
  var state = null;
  var ui = {
    tab: "medir",
    settings: false,
    testOpen: false,
    intensityFor: null,
    editing: null,
    confirmDelete: null,
    confirmEvent: null,
    askArchive: false,
    draft: blankDraft(),
    result: null,
    savedEventId: null,
    toast: null,
    exportText: null,
    renderedMet: false,
    renderedApproach: false,
    long: false,
    pendingRender: false
  };
  var toastTimer = null;
  var alarmTimer = null;
  var audioCtx = null;
  var wakeLock = null;

  function uid() {
    if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function blankDraft() {
    return {
      waters: false,
      waterColor: null,
      waterAmount: null,
      waterSmell: null,
      waterAt: null,
      waterDay: 0,
      bleeding: null,
      mucus: false,
      movement: null,
      constantPain: false,
      fever: false,
      headache: false,
      vision: false,
      swelling: false,
      upperPain: false,
      cord: false,
      contractionsNow: null
    };
  }

  function blankSession() {
    return {
      id: uid(),
      startedAt: Date.now(),
      contractions: [],
      events: [],
      water: null,
      demo: false,
      alertSilenced: false,
      approachChimed: false
    };
  }

  function blankState() {
    return {
      version: 1,
      settings: {
        rule: { intervalMin: 5, durationSec: 60, windowMin: 60 },
        doctorPhone: "",
        doctorName: "",
        sound: true,
        vibrate: true,
        wake: true,
        breathe: true
      },
      session: blankSession(),
      archive: []
    };
  }

  function migrate(data) {
    var next = blankState();
    if (!data || typeof data !== "object") return next;
    if (data.settings) {
      next.settings.rule = L.sanitizeRule(data.settings.rule || next.settings.rule);
      next.settings.doctorPhone = data.settings.doctorPhone || "";
      next.settings.doctorName = data.settings.doctorName || "";
      ["sound", "vibrate", "wake", "breathe"].forEach(function (key) {
        if (typeof data.settings[key] === "boolean") next.settings[key] = data.settings[key];
      });
    }
    if (data.session) next.session = Object.assign(blankSession(), data.session);
    if (!Array.isArray(next.session.contractions)) next.session.contractions = [];
    if (!Array.isArray(next.session.events)) next.session.events = [];
    next.archive = Array.isArray(data.archive) ? data.archive : [];
    return next;
  }

  function persist() {
    var json = JSON.stringify(state);
    try { localStorage.setItem(KEY, json); } catch (e) { /* private mode */ }
    idbPut(json);
  }

  function loadLocal() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? migrate(JSON.parse(raw)) : null;
    } catch (e) {
      return null;
    }
  }

  function idbPut(json) {
    try {
      var req = indexedDB.open("olivia-contracciones", 1);
      req.onupgradeneeded = function () { req.result.createObjectStore("kv"); };
      req.onsuccess = function () {
        var tx = req.result.transaction("kv", "readwrite");
        tx.objectStore("kv").put(json, KEY);
      };
    } catch (e) { /* ignore */ }
  }

  function idbGet() {
    return new Promise(function (resolve) {
      var done = false;
      function finish(value) {
        if (done) return;
        done = true;
        resolve(value);
      }
      setTimeout(function () { finish(null); }, 800);
      try {
        var req = indexedDB.open("olivia-contracciones", 1);
        req.onupgradeneeded = function () { req.result.createObjectStore("kv"); };
        req.onerror = function () { finish(null); };
        req.onsuccess = function () {
          var tx = req.result.transaction("kv", "readonly");
          var get = tx.objectStore("kv").get(KEY);
          get.onsuccess = function () {
            try { finish(get.result ? migrate(JSON.parse(get.result)) : null); }
            catch (e) { finish(null); }
          };
          get.onerror = function () { finish(null); };
        };
      } catch (e) { finish(null); }
    });
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function telHref(phone) {
    var cleaned = String(phone || "").replace(/[^\d+]/g, "");
    if (cleaned.replace(/\D/g, "").length < 3) return "";
    return "tel:" + cleaned;
  }

  function getOpen() {
    return state.session.contractions.find(function (c) { return c && c.end == null && c.start != null; }) || null;
  }

  function lastCompleted() {
    var list = L.completed(state.session.contractions);
    return list.length ? list[list.length - 1] : null;
  }

  function statusNow() {
    return L.ruleStatus(state.session.contractions, state.settings.rule, Date.now());
  }

  function ctxNow() {
    var status = statusNow();
    return {
      now: Date.now(),
      ruleMet: status.met,
      recentCount: L.recentCount(state.session.contractions, Date.now(), 2),
      ruleLabel: status.label
    };
  }

  function whenShort(ms) {
    var now = Date.now();
    var a = L.bogotaParts(ms);
    var b = L.bogotaParts(now);
    if (a.year === b.year && a.month === b.month && a.day === b.day) return L.formatClock(ms);
    return L.formatWhen(ms);
  }

  function bar(label, value, caption) {
    var pct = Math.round(Math.max(0, Math.min(1, value || 0)) * 100);
    return '<div class="bar"><div class="bar-top"><span>' + esc(label) + '</span><span>' + esc(caption) + '</span></div><div class="track" aria-hidden="true"><div class="fill" style="width:' + pct + '%"></div></div></div>';
  }

  function chartSvg(contractions) {
    var all = L.completed(contractions).slice(-8);
    if (!all.length) return '<p class="muted">El gráfico aparece con la primera contracción.</p>';
    var w = 328;
    var h = 108;
    var maxDur = 60000;
    all.forEach(function (c) { maxDur = Math.max(maxDur, c.end - c.start); });
    var gap = 8;
    var bw = (w - 8 - gap * (all.length - 1)) / all.length;
    var shapes = all.map(function (c, i) {
      var bh = Math.max(6, ((c.end - c.start) / maxDur) * (h - 8));
      var x = 4 + i * (bw + gap);
      var y = h - bh;
      var fill = c.intensity >= 3 ? "#ffb088" : "#e07848";
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="6" fill="' + fill + '"></rect>';
    }).join("");
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Duración de las últimas contracciones">' + shapes + '</svg>';
  }

  function heroBlock(status) {
    var open = getOpen();
    var last = lastCompleted();
    var kicker = open ? "Duración" : (last ? "Descanso" : "Lista");
    var breath = open && state.settings.breathe ? '<p class="breath" id="breath">Inhala</p>' : '<p class="breath" id="breath"></p>';
    var long = open && Date.now() - open.start > 150000
      ? '<div class="long-banner"><strong>Lleva más de 2 min 30 s.</strong><p class="muted">Si ya pasó, termina y corrige la duración. Pasa seguido cuando uno se distrae.</p></div>'
      : "";
    return long + '<section class="hero" aria-live="polite"><p class="kicker">' + kicker + '</p><p class="clock" id="live-clock">00:00</p><p class="subclock" id="live-sub"></p>' + breath + '</section>';
  }

  function barsBlock(status) {
    var avg = status.averages;
    var rule = status.rule;
    var durCaption = avg.avgDurationMs == null ? "sin datos" : L.formatDuration(avg.avgDurationMs) + " · meta " + L.formatDuration(rule.durationSec * 1000);
    var gapCaption = avg.avgIntervalMs == null ? "sin datos" : "cada " + L.formatDuration(avg.avgIntervalMs) + " · meta " + rule.intervalMin + " min";
    var timeCaption = L.formatDuration(status.current ? status.spanMs : 0) + " de " + rule.windowMin + " min";
    return '<div class="bars" aria-label="Progreso hacia la regla">' +
      bar("Frecuencia, última hora", status.bars.interval, gapCaption) +
      bar("Duración, última hora", status.bars.duration, durCaption) +
      bar("Tiempo con el patrón", status.bars.window, timeCaption) +
      '</div>';
  }

  function recentBits() {
    var list = L.completed(state.session.contractions);
    if (!list.length) return "";
    var view = list.slice(-3).reverse();
    return '<section class="card"><h2>Las últimas</h2>' + view.map(function (c) {
      var idx = list.indexOf(c);
      var interval = idx <= 0 ? "primera" : "cada " + L.formatDuration(c.start - list[idx - 1].start);
      return '<div class="log-item"><h3>' + esc(whenShort(c.start)) + '</h3><p class="muted">' + esc(L.formatDuration(c.end - c.start)) + ' · ' + esc(interval) + (c.intensity ? ' · ' + esc(L.intensityLabel(c.intensity)) : '') + '</p></div>';
    }).join("") + '<button class="text-btn" data-act="tab" data-tab="registro">Ver el registro</button></section>';
  }

  function intensityCard() {
    if (!ui.intensityFor) return "";
    var buttons = [1, 2, 3, 4].map(function (n) {
      return '<button class="choice" data-act="intensity" data-intensity="' + n + '">' + esc(L.intensityLabel(n)) + '</button>';
    }).join("");
    return '<section class="card intensity"><h2>¿Qué tan fuerte fue?</h2><div class="choice-grid">' + buttons + '</div><label class="field">Nota opcional<input id="quick-note" data-field="quick-note" maxlength="140" placeholder="Espalda, baja, tuve que parar…"></label><button class="ghost" data-act="skip-intensity">Ahora no</button></section>';
  }

  function medir(status) {
    var pattern = L.describePattern(state.session.contractions, Date.now());
    var avg = status.averages;
    var summary = avg.count
      ? avg.count + ' en la última hora' + (avg.avgDurationMs != null ? ' · ' + L.formatDuration(avg.avgDurationMs) : '') + (avg.avgIntervalMs != null ? ' · cada ' + L.formatDuration(avg.avgIntervalMs) : '')
      : 'Todavía no hay una hora de datos.';
    var water = "";
    if (state.session.water && state.session.water.at) {
      var w = state.session.water;
      water = '<button class="card" data-act="open-waters" style="width:100%;text-align:left"><strong>Fuente rota</strong><p class="muted">' + esc(whenShort(w.at)) + (w.color ? ' · ' + esc(colorName(w.color)) : '') + (w.amount ? ' · ' + esc(amountName(w.amount)) : '') + '</p></button>';
    }
    var approach = "";
    if (status.met && state.session.alertSilenced) {
      approach = '<div class="met-banner"><strong>Es hora de ir al hospital</strong><p>La regla ' + esc(status.label) + ' se sigue cumpliendo. El sonido está en silencio.</p><button class="ghost" data-act="unsilence">Volver a sonar</button></div>';
    } else if (status.approaching) {
      approach = '<div class="approach" role="status"><strong>Se está acercando</strong><p>Llevan ' + esc(L.formatDuration(status.spanMs)) + ' de ' + esc(String(status.rule.windowMin)) + ' min con contracciones que cumplen la regla ' + esc(status.label) + '.</p></div>';
    } else if (status.paused) {
      approach = '<div class="approach" role="status"><strong>El patrón se pausó</strong><p>Las últimas se separaron más de la cuenta. Sigue midiendo.</p></div>';
    }
    return approach + heroBlock(status) +
      '<p class="muted">' + esc(summary) + ' · intervalo de inicio a inicio</p>' +
      barsBlock(status) +
      '<section class="pattern"><h2>' + esc(pattern.label) + '</h2><div class="chart">' + chartSvg(state.session.contractions) + '</div><p class="muted">' + esc(pattern.detail) + '</p></section>' +
      water + intensityCard() + recentBits() +
      '<section class="info"><h2>Cuándo no esperar el reloj</h2><p class="muted">Se rompió la fuente, hay sangrado, Olivia se mueve menos, el dolor no da tregua, hay fiebre, o duele la cabeza y cambia la vista. Abre ¿Qué está sintiendo? No es un consejo médico.</p><button class="ghost" data-act="tab" data-tab="sintomas">¿Qué está sintiendo?</button></section>';
  }

  function colorName(color) {
    return { clear: "claro", pink: "rosado", green: "verde", brown: "café", bloody: "rojo" }[color] || color || "";
  }
  function amountName(amount) {
    return { gush: "chorro", trickle: "goteo" }[amount] || "";
  }

  function choice(act, key, value, label, current) {
    var on = current === value;
    return '<button class="choice" data-act="' + act + '" data-key="' + key + '" data-value="' + value + '" aria-pressed="' + on + '">' + label + '</button>';
  }

  function symptomForm(status) {
    var d = ui.draft;
    var ruleLine = status.met
      ? 'Con los tiempos de ahora, la regla ' + esc(status.label) + ' se cumple.'
      : (status.approaching
        ? 'Se está acercando a la regla ' + esc(status.label) + ', todavía no se cumple.'
        : 'La regla ' + esc(status.label) + ' todavía no se cumple.');
    var waters = "";
    if (d.waters) {
      var parts = d.waterAt ? L.bogotaParts(d.waterAt) : L.bogotaParts(Date.now());
      var recent = L.recentCount(state.session.contractions, Date.now(), 2);
      var askContractions = recent === 0 && !status.met
        ? '<p class="muted">No hay contracciones en el registro de las últimas 2 horas.</p><div class="choice-grid">' +
          choice("symptom-set", "contractionsNow", "yes", "Sí hay contracciones ahora", d.contractionsNow) +
          choice("symptom-set", "contractionsNow", "no", "No, todavía no", d.contractionsNow) +
          '</div>'
        : "";
      waters = '<div class="expander"><p class="muted">Color del líquido</p><div class="choice-grid">' +
        choice("symptom-set", "waterColor", "clear", "Claro", d.waterColor) +
        choice("symptom-set", "waterColor", "pink", "Rosado, apenas manchado", d.waterColor) +
        choice("symptom-set", "waterColor", "green", "Verde", d.waterColor) +
        choice("symptom-set", "waterColor", "brown", "Café o marrón", d.waterColor) +
        choice("symptom-set", "waterColor", "bloody", "Rojo o con sangre", d.waterColor) +
        '</div><p class="muted">Cantidad</p><div class="choice-grid">' +
        choice("symptom-set", "waterAmount", "gush", "Chorro", d.waterAmount) +
        choice("symptom-set", "waterAmount", "trickle", "Goteo", d.waterAmount) +
        '</div><p class="muted">Olor</p><div class="choice-grid">' +
        choice("symptom-set", "waterSmell", "normal", "Sin olor raro", d.waterSmell) +
        choice("symptom-set", "waterSmell", "foul", "Huele mal", d.waterSmell) +
        '</div><p class="muted">Hora en Bogotá</p><div class="clock-inputs"><input id="water-hour" data-field="water-hour" inputmode="numeric" min="0" max="23" value="' + parts.hour + '" aria-label="Hora"><span>:</span><input id="water-minute" data-field="water-minute" inputmode="numeric" min="0" max="59" value="' + String(parts.minute).padStart(2, "0") + '" aria-label="Minutos"></div><div class="chips" style="margin-top:8px"><button class="chip" data-act="water-day" data-offset="0" aria-pressed="' + (d.waterDay === 0) + '">Hoy</button><button class="chip" data-act="water-day" data-offset="-1" aria-pressed="' + (d.waterDay === -1) + '">Ayer</button></div>' +
        askContractions +
        (d.waterColor === "green" || d.waterColor === "brown" || d.waterColor === "bloody" || d.waterSmell === "foul" ? '<p class="cord-now">Ese líquido es para ir ya. Toca el botón de abajo.</p>' : '') +
        '</div>';
    }
    var bleedBox = "";
    if (d.bleeding) {
      bleedBox = '<div class="expander"><div class="choice-grid">' +
        choice("symptom-set", "bleeding", "show", "Solo manchado, o moco con un poco de sangre", d.bleeding) +
        choice("symptom-set", "bleeding", "heavy", "Como una regla, o empapa una toalla", d.bleeding) +
        '</div></div>';
    }
    var moveBox = "";
    if (d.movement) {
      moveBox = '<div class="expander"><div class="choice-grid">' +
        choice("symptom-set", "movement", "less", "Se mueve menos de lo habitual", d.movement) +
        choice("symptom-set", "movement", "none", "No la siento moverse", d.movement) +
        '</div></div>';
    }
    var preBox = "";
    if (d.headache || d.vision || d.swelling || d.upperPain || ui.preOpen) {
      preBox = '<div class="expander"><div class="choice-grid">' +
        toggleChoice("headache", "Dolor de cabeza fuerte que no se quita", d.headache) +
        toggleChoice("vision", "Luces, manchas o visión borrosa", d.vision) +
        toggleChoice("swelling", "Hinchazón súbita de cara o manos", d.swelling) +
        toggleChoice("upperPain", "Dolor arriba del abdomen o en el hombro", d.upperPain) +
        '</div></div>';
    }
    var cord = d.cord ? '<div class="cord-now"><strong>No esperes el resultado.</strong><p>Llama al 123. Di que estás embarazada y que se ve o se siente el cordón. De rodillas, pecho al piso, cadera arriba. No lo toques.</p><a class="call emergency" href="tel:123">Llamar al 123</a></div>' : "";
    return '<p class="kicker">¿Qué está sintiendo?</p><h2 class="section-title" style="font-size:1.7rem;letter-spacing:-0.03em">Toca lo que esté pasando. Puedes marcar varias.</h2><p class="muted">' + ruleLine + ' Las contracciones salen del reloj; no hace falta volver a marcarlas.</p>' +
      '<div class="choice-grid">' +
      toggleChoice("waters", "Se rompió la fuente", d.waters) +
      waters +
      '<button class="choice" data-act="toggle-bleed" aria-pressed="' + (!!d.bleeding) + '">Sangrado o manchado</button>' +
      bleedBox +
      toggleChoice("mucus", "Salió el tapón mucoso", d.mucus) +
      '<button class="choice" data-act="toggle-move" aria-pressed="' + (!!d.movement) + '">Olivia se mueve menos, o no se mueve</button>' +
      moveBox +
      toggleChoice("constantPain", "Dolor fuerte y constante, sin pausa", d.constantPain) +
      toggleChoice("fever", "Fiebre de 38°C o más", d.fever) +
      '<button class="choice" data-act="toggle-pre" aria-pressed="' + (d.headache || d.vision || d.swelling || d.upperPain) + '">Dolor de cabeza, vista o hinchazón</button>' +
      preBox +
      toggleChoice("cord", "Se ve o se siente el cordón", d.cord) +
      cord +
      '</div>' + resultBlock() + sourcesBlock();
  }

  function toggleChoice(key, label, on) {
    return '<button class="choice" data-act="symptom-toggle" data-key="' + key + '" aria-pressed="' + !!on + '">' + label + '</button>';
  }

  function resultBlock() {
    var r = ui.result;
    if (!r) return "";
    var items = (r.reasons || []).map(function (reason) {
      return "<li><strong>" + esc(reason.short) + ".</strong> " + esc(reason.text) + "</li>";
    }).join("");
    var also = (r.also || []).length
      ? '<p>También marcaste: ' + esc(r.also.map(function (item) { return item.short; }).join(", ")) + '.</p>'
      : "";
    var steps = (r.steps || []).map(function (step) { return "<li>" + esc(step) + "</li>"; }).join("");
    var phone = telHref(state.settings.doctorPhone);
    var call = "";
    if (r.level === "go" || r.level === "call") {
      if (r.emergencyFirst) {
        call = '<a class="call emergency" href="tel:123">Llamar al 123</a>';
        if (phone) call += '<a class="call" href="' + esc(phone) + '">Llamar al médico</a>';
      } else if (phone) {
        call = '<a class="call" href="' + esc(phone) + '">Llamar' + (state.settings.doctorName ? " a " + esc(state.settings.doctorName) : " al médico") + '</a>';
        if (r.level === "go") call += '<a class="ghost" href="tel:123">Si no contestan: 123</a>';
      } else {
        call = '<button class="call" data-act="need-phone">Guardar el teléfono y llamar</button>';
        if (r.level === "go") call += '<a class="ghost" href="tel:123">Si no contestan: 123</a>';
      }
    }
    var saveLabel = ui.savedEventId ? "Guardado en el registro" : "Guardar en el registro";
    return '<section id="symptom-result" class="result ' + r.level + '" role="status"><p class="kicker">Qué hacer</p><h2>' + esc(r.title) + '</h2><p>' + esc(r.summary) + '</p>' +
      call +
      '<ul>' + items + '</ul>' + also +
      (steps ? '<ol class="steps">' + steps + '</ol>' : '') +
      '<button class="ghost" data-act="save-symptom"' + (ui.savedEventId ? " disabled" : "") + '>' + saveLabel + '</button>' +
      '<button class="ghost" data-act="triage">Volver a calcular</button>' +
      '<p>' + esc(r.disclaimer) + '</p></section>';
  }

  function sourcesBlock() {
    return '<details class="sources"><summary>De dónde sale esta guía</summary><p>ACOG, cómo saber si empezó el parto (FAQ004, revisión nov 2025) y preeclampsia. NHS, señales de que el parto empezó (revisión 9 nov 2023). Mayo Clinic, señales de parto (23 jul 2024). March of Dimes, contracciones y señales de parto. CDC, campaña HEAR HER (15 may 2024). RCOG, prolapso de cordón (actualización 2025). El corte de 12 horas con la fuente rota es un margen de esta app, no una regla publicada.</p><p>No reemplaza a tu médico.</p></details>';
  }

  function logList() {
    var list = L.completed(state.session.contractions);
    var intervalOf = {};
    list.forEach(function (c, i) {
      intervalOf[c.id] = i === 0 ? null : c.start - list[i - 1].start;
    });
    var items = list.map(function (c) { return { kind: "c", at: c.start, c: c }; });
    (state.session.events || []).forEach(function (event) { items.push({ kind: "e", at: event.at, e: event }); });
    items.sort(function (a, b) { return b.at - a.at; });
    if (!items.length) return '<p class="muted">Cuando termine la primera contracción, queda en esta lista. Un toque accidental se puede borrar.</p>';
    return '<div id="log-list">' + items.map(function (item) {
      if (item.kind === "e") return eventRow(item.e);
      return contractionRow(item.c, intervalOf[item.c.id]);
    }).join("") + '</div>';
  }

  function contractionRow(c, interval) {
    if (ui.editing && ui.editing.id === c.id) return editRow();
    var note = c.note ? '<p>' + esc(c.note) + '</p>' : '';
    var intense = c.intensity ? ' · ' + L.intensityLabel(c.intensity) : '';
    var confirm = ui.confirmDelete === c.id
      ? '<button class="mini danger" data-act="confirm-delete" data-id="' + esc(c.id) + '">Sí, borrar</button>'
      : '<button class="mini" data-act="delete" data-id="' + esc(c.id) + '">Borrar</button>';
    return '<article class="log-item"><h3>' + esc(whenShort(c.start)) + '</h3><p class="muted">' + esc(L.formatDuration(c.end - c.start)) + ' · ' + (interval == null ? 'primera' : 'cada ' + esc(L.formatDuration(interval)) + ' de inicio a inicio') + esc(intense) + '</p>' + note +
      '<div class="row-actions"><button class="mini" data-act="edit" data-id="' + esc(c.id) + '">Corregir</button>' + confirm + '</div></article>';
  }

  function editRow() {
    var e = ui.editing;
    return '<article class="log-item"><h3>Corregir</h3><div class="clock-inputs"><input data-field="edit-hour" inputmode="numeric" value="' + e.hour + '" aria-label="Hora"><span>:</span><input data-field="edit-minute" inputmode="numeric" value="' + String(e.minute).padStart(2, "0") + '" aria-label="Minutos"></div><p class="muted">Duración ' + esc(L.formatDuration(e.durSec * 1000)) + '</p><div class="chips"><button class="chip" data-act="dur" data-delta="-60">−1 min</button><button class="chip" data-act="dur" data-delta="-10">−10 s</button><button class="chip" data-act="dur" data-delta="10">+10 s</button><button class="chip" data-act="dur" data-delta="60">+1 min</button></div><div class="chips" style="margin-top:8px">' +
      [1, 2, 3, 4].map(function (n) {
        return '<button class="chip" data-act="edit-intensity" data-intensity="' + n + '" aria-pressed="' + (e.intensity === n) + '">' + L.intensityLabel(n) + '</button>';
      }).join("") +
      '</div><label class="field">Nota<textarea data-field="note" maxlength="200">' + esc(e.note || "") + '</textarea></label><button class="primary" data-act="save-edit" style="min-height:56px">Guardar</button><button class="ghost" data-act="cancel-edit">Cancelar</button></article>';
  }

  function eventRow(event) {
    var confirm = ui.confirmEvent === event.id
      ? '<button class="mini danger" data-act="confirm-event" data-id="' + esc(event.id) + '">Sí, borrar</button>'
      : '<button class="mini" data-act="delete-event" data-id="' + esc(event.id) + '">Borrar</button>';
    var phone = telHref(state.settings.doctorPhone);
    var call = (event.level === "go" || event.level === "call") && phone
      ? '<a class="mini" href="' + esc(phone) + '">Llamar</a>'
      : "";
    return '<article class="log-item"><span class="tag ' + esc(event.level) + '">' + esc(event.level === "go" ? "Ir ya" : event.level === "call" ? "Llamar" : "En casa") + '</span><h3>' + esc(whenShort(event.at)) + '</h3><p>' + esc(event.title) + '</p><p class="muted">' + esc((event.reasons || []).map(function (r) { return r.short; }).join(" · ")) + '</p><div class="row-actions">' + call + confirm + '</div></article>';
  }

  function registro() {
    var archive = (state.archive || []).length
      ? '<details class="sources"><summary>Sesiones anteriores (' + state.archive.length + ')</summary>' + state.archive.map(function (session) {
        return '<p>' + esc(L.formatWhen(session.startedAt || Date.now())) + ' · ' + (session.contractions || []).filter(function (c) { return c.end; }).length + ' contracciones' + (session.demo ? ' · simulación' : '') + '</p>';
      }).join("") + '</details>'
      : "";
    return '<div class="log-top"><h2 class="section-title">Registro</h2></div><div class="chips"><button class="chip" id="share" data-act="share">Compartir</button><button class="chip" id="copy" data-act="copy">Copiar texto</button></div><p class="faint">Para WhatsApp o para mostrárselo al médico. El intervalo es de inicio a inicio.</p>' +
      (ui.exportText ? '<textarea class="export-box" readonly>' + esc(ui.exportText) + '</textarea>' : '') +
      logList() + archive +
      '<button class="ghost" data-act="ask-archive">Nueva sesión</button>' +
      (ui.askArchive ? '<div class="card"><p>La de ahora se guarda en el teléfono y empiezas una lista limpia.</p><button class="primary" data-act="archive" style="min-height:56px">Empezar otra</button></div>' : '');
  }

  function settingsSheet() {
    if (!ui.settings) return "";
    var rule = state.settings.rule;
    var label = L.ruleLabel(rule);
    var presets = ["5-1-1", "4-1-1", "3-1-1"].map(function (name) {
      return '<button data-act="preset" data-preset="' + name + '" aria-pressed="' + (label === name) + '">' + name + '</button>';
    }).join("");
    return '<div class="sheet" role="dialog" aria-label="Ajustes"><div class="sheet-card"><div class="split"><h2>Ajustes</h2><button class="icon-btn" data-act="close-settings" aria-label="Cerrar">×</button></div>' +
      '<p class="muted">Regla para ir al hospital. El primer número es cada cuántos minutos empiezan, el segundo cuánto duran, el tercero por cuánto tiempo. La de tu médico manda.</p>' +
      '<div class="presets">' + presets + '</div>' +
      '<div class="field"><label>Cada cuántos minutos (inicio a inicio)</label><input data-rule="intervalMin" type="number" min="2" max="30" value="' + rule.intervalMin + '"></div>' +
      '<div class="field"><label>Duración mínima, en segundos</label><input data-rule="durationSec" type="number" min="20" max="300" value="' + rule.durationSec + '"></div>' +
      '<div class="field"><label>Durante cuántos minutos</label><input data-rule="windowMin" type="number" min="10" max="240" value="' + rule.windowMin + '"></div>' +
      '<p>Quedó en <strong>' + esc(label) + '</strong>.</p>' +
      '<div class="field"><label>Médico o clínica</label><input data-field="doctor" value="' + esc(state.settings.doctorName) + '" placeholder="Nombre"></div>' +
      '<div class="field"><label>Teléfono para el botón Llamar</label><input data-field="phone" inputmode="tel" value="' + esc(state.settings.doctorPhone) + '" placeholder="Ej. 601 555 1234"></div>' +
      toggleRow("sound", "Sonido de la alerta") +
      '<div class="sound-test"><button class="ghost" data-act="test-sound">Probar sonido</button><p class="muted" id="sound-test-note">Toca «Probar sonido» para oír la alerta. Sube el volumen del iPhone con los botones laterales. Si el iPhone está en modo silencio, puede que no suene: quita el silencio con el interruptor lateral o en el Centro de control.</p></div>' +
      toggleRow("vibrate", "Vibración (Android; el iPhone no la permite en la web)") +
      toggleRow("wake", "Mantener la pantalla encendida") +
      toggleRow("breathe", "Guía breve de respiración durante la contracción") +
      '<details ' + (ui.testOpen ? "open" : "") + '><summary>Modo prueba</summary><p class="muted">Mete contracciones falsas para ver la alerta. Bórralas antes del parto de verdad.</p><div class="choice-grid"><button class="choice" id="sim-511" data-act="sim-511">Simular 5-1-1 y disparar la alerta</button><button class="choice" id="sim-approach" data-act="sim-approach">Simular «se está acercando»</button><button class="choice" id="sim-sample" data-act="sim-sample">Llenar un ejemplo</button><button class="choice" data-act="sim-clear">Borrar simulación</button></div></details>' +
      '<p class="muted">En el iPhone: Compartir → Agregar a inicio. Así abre a pantalla completa y sigue funcionando sin señal. Los datos se quedan en este teléfono.</p>' +
      '<p class="sources">No es un dispositivo médico. Fuentes: ACOG, NHS, Mayo Clinic, March of Dimes, CDC HEAR HER y RCOG.</p></div></div>';
  }

  function toggleRow(key, label) {
    var on = !!state.settings[key];
    return '<div class="checkline"><span>' + label + '</span><button class="chip" data-act="toggle-setting" data-key="' + key + '" aria-pressed="' + on + '">' + (on ? "Sí" : "No") + '</button></div>';
  }

  function alertOverlay(status) {
    if (!status.met || state.session.alertSilenced) return "";
    var open = getOpen();
    var phone = telHref(state.settings.doctorPhone);
    var call = phone
      ? '<a class="call" href="' + esc(phone) + '">Llamar' + (state.settings.doctorName ? " a " + esc(state.settings.doctorName) : "") + '</a>'
      : '<button class="call" data-act="need-phone">Guardar el teléfono del médico</button>';
    var stop = open ? '<button class="ghost" data-act="toggle-contraction">Terminar la contracción</button>' : "";
    var nums = "";
    if (status.streakAvgIntervalMs && status.streakAvgDurationMs) {
      nums = "<p>Van cada " + esc(L.formatDuration(status.streakAvgIntervalMs)) + ", duran " + esc(L.formatDuration(status.streakAvgDurationMs)) + ", y así llevan " + esc(L.formatDuration(status.spanMs)) + ".</p>";
    }
    return '<div id="alert" class="alert" role="alertdialog" aria-modal="true" aria-labelledby="alert-title"><div class="alert-inner">' +
      (state.session.demo ? '<p class="eyebrow">Simulación</p>' : '<p class="eyebrow">Regla ' + esc(status.label) + '</p>') +
      '<h2 id="alert-title">Es hora de ir al hospital</h2>' + nums +
      '<p>Es la regla que configuraron, no un diagnóstico. Si tu médico dijo otra cosa, sigue lo que dijo tu médico.</p>' +
      call + stop +
      '<button class="ghost" id="silence" data-act="silence">Ya la vi, silenciar sonido</button></div></div>';
  }

  function toastHtml() {
    if (!ui.toast) return "";
    var undo = ui.toast.undo ? '<button class="toast-undo" data-act="undo">Deshacer</button>' : "";
    return '<div class="toast" role="status"><div class="toast-note"><span>' + esc(ui.toast.text) + '</span>' + undo + '</div></div>';
  }

  function demoBanner() {
    if (!state.session.demo) return "";
    return '<div class="demo"><span>Modo prueba. Estos tiempos no son el parto.</span><button data-act="sim-clear">Borrar</button></div>';
  }

  function render() {
    var status = statusNow();
    ui.renderedMet = status.met;
    ui.renderedApproach = status.approaching;
    ui.long = !!(getOpen() && Date.now() - getOpen().start > 150000);
    ui.pendingRender = false;
    var body = "";
    if (ui.tab === "sintomas") body = symptomForm(status);
    else if (ui.tab === "registro") body = registro();
    else body = medir(status);
    var dock = "";
    if (ui.tab === "medir") {
      var open = getOpen();
      dock = '<div class="dock"><button id="start-stop" class="big' + (open ? " is-on" : "") + '" data-act="toggle-contraction"><span class="big-kicker">Contracción</span><span class="big-label">' + (open ? "Terminar" : "Empezar") + '</span></button></div>';
    } else if (ui.tab === "sintomas" && !ui.result) {
      dock = '<div class="dock"><button class="big" id="triage" data-act="triage"><span class="big-kicker">Qué hacer</span><span class="big-label">Ver qué hacer</span></button></div>';
    }
    var root = document.getElementById("app");
    root.innerHTML =
      '<header class="top"><div class="brand-row"><div><h1 class="brand">Olivia</h1><p class="brand-sub">37 semanas o más · 10–27 dic 2026</p></div><div class="now"><span class="now-clock" id="now-clock"></span><span class="now-city">Bogotá</span><button class="icon-btn" data-act="open-settings" aria-label="Ajustes">⚙</button></div></div>' +
      '<div class="tabs" role="tablist"><button id="tab-medir" role="tab" data-act="tab" data-tab="medir" aria-selected="' + (ui.tab === "medir") + '">Medir</button><button id="tab-sintomas" role="tab" data-act="tab" data-tab="sintomas" aria-selected="' + (ui.tab === "sintomas") + '">Síntomas</button><button id="tab-registro" role="tab" data-act="tab" data-tab="registro" aria-selected="' + (ui.tab === "registro") + '">Registro</button></div></header>' +
      '<main class="scroll' + (dock ? " has-dock" : "") + '">' + demoBanner() + body + '</main>' +
      dock + settingsSheet() + alertOverlay(status) + toastHtml();
    patchClocks();
    syncAlert(status);
    syncWake();
    if (ui.scrollResult) {
      ui.scrollResult = false;
      var node = document.getElementById("symptom-result");
      if (node) node.scrollIntoView({ block: "start" });
    }
  }

  function patchClocks() {
    var now = Date.now();
    var nowEl = document.getElementById("now-clock");
    if (nowEl) nowEl.textContent = L.formatClock(now);
    var clock = document.getElementById("live-clock");
    var sub = document.getElementById("live-sub");
    if (!clock) return;
    var open = getOpen();
    if (open) {
      clock.textContent = L.formatClockMMSS(now - open.start);
      var prev = null;
      L.completed(state.session.contractions).forEach(function (c) {
        if (c.start < open.start) prev = c;
      });
      if (sub) sub.textContent = prev ? "Van " + L.formatDuration(now - prev.start) + " de inicio a inicio" : "Es la primera";
    } else {
      var last = lastCompleted();
      if (!last) {
        clock.textContent = "00:00";
        if (sub) sub.textContent = "Un toque al empezar, otro al terminar.";
      } else {
        clock.textContent = L.formatClockMMSS(now - last.end);
        if (sub) sub.textContent = "Van " + L.formatDuration(now - last.start) + " desde que empezó la última";
      }
    }
    var breath = document.getElementById("breath");
    if (breath && open && state.settings.breathe) {
      breath.textContent = ((now / 1000) % 10) < 4 ? "Inhala" : "Exhala";
    }
  }

  function canFullRender() {
    var active = document.activeElement;
    if (!active) return true;
    var tag = active.tagName;
    return tag !== "INPUT" && tag !== "TEXTAREA";
  }

  function tick() {
    var open = getOpen();
    var long = !!(open && Date.now() - open.start > 150000);
    var status = statusNow();
    var metFlip = status.met !== ui.renderedMet;
    var approachFlip = status.approaching !== ui.renderedApproach;
    if (metFlip && !status.met && state.session.alertSilenced) {
      state.session.alertSilenced = false;
      persist();
    }
    if (long !== ui.long || metFlip || approachFlip) {
      if (canFullRender() || status.met || long) render();
      else ui.pendingRender = true;
    }
    if (status.approaching && !status.met && !state.session.approachChimed) {
      state.session.approachChimed = true;
      persist();
      ring(false);
    }
    if (!status.approaching && !status.met && state.session.approachChimed && status.bars.window < 0.35) {
      state.session.approachChimed = false;
      persist();
    }
    patchClocks();
    syncAlert(status);
  }

  // --- Sonido -------------------------------------------------------------
  // iOS solo deja sonar audio si el AudioContext se crea/reanuda dentro de un
  // toque del usuario. Guardamos un único contexto, lo "desbloqueamos" con un
  // buffer silencioso en el primer toque y esperamos a resume() antes de
  // programar los pitidos (si no, quedan programados en el pasado y no suenan).
  var audioUnlocked = false;
  var silentLoop = null;

  function preferPlaybackSession() {
    // Safari 16.4+: "playback" hace que el audio web suene aunque el iPhone
    // esté en modo silencio. Donde no existe, no pasa nada.
    try {
      if (navigator.audioSession && navigator.audioSession.type !== "playback") {
        navigator.audioSession.type = "playback";
      }
    } catch (e) { /* no soportado */ }
  }

  function getAudioContext() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch (e) { return null; }
    }
    return audioCtx;
  }

  function playSilentBuffer(ctx) {
    try {
      var buf = ctx.createBuffer(1, 1, 22050);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) { /* ignore */ }
  }

  function unlockAudio() {
    preferPlaybackSession();
    var ctx = getAudioContext();
    if (!ctx) return Promise.resolve(null);
    var resumed = Promise.resolve();
    if (ctx.state !== "running" && ctx.state !== "closed") {
      try { resumed = Promise.resolve(ctx.resume()); } catch (e) { /* ignore */ }
    }
    if (!audioUnlocked) {
      audioUnlocked = true;
      playSilentBuffer(ctx);
      startSilentLoop();
    }
    return resumed.then(function () { return ctx; }, function () { return ctx; });
  }

  // Respaldo para iPhone viejos sin Audio Session API: un <audio> en bucle con
  // silencio hace que iOS trate la página como "reproducción" y no la silencie
  // con el interruptor lateral. Se arranca dentro del primer toque.
  function silentWavUrl() {
    var sampleRate = 8000;
    var samples = 800; // 0,1 s
    var bytes = 44 + samples * 2;
    var buf = new ArrayBuffer(bytes);
    var v = new DataView(buf);
    function str(off, t) { for (var i = 0; i < t.length; i++) v.setUint8(off + i, t.charCodeAt(i)); }
    str(0, "RIFF"); v.setUint32(4, bytes - 8, true); str(8, "WAVE");
    str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, "data"); v.setUint32(40, samples * 2, true);
    var bin = "";
    var u8 = new Uint8Array(buf);
    for (var i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    return "data:audio/wav;base64," + btoa(bin);
  }

  function startSilentLoop() {
    if (silentLoop || typeof Audio === "undefined") return;
    try {
      silentLoop = new Audio(silentWavUrl());
      silentLoop.loop = true;
      silentLoop.setAttribute("playsinline", "");
      silentLoop.volume = 0.01;
      var p = silentLoop.play();
      if (p && p.catch) p.catch(function () { silentLoop = null; });
    } catch (e) { silentLoop = null; }
  }

  function beep(freq, at, dur, peak) {
    if (!audioCtx) return;
    var level = peak || 0.9;
    var osc = audioCtx.createOscillator();
    var overtone = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    overtone.type = "sine";
    overtone.frequency.value = freq * 2;
    var overtoneGain = audioCtx.createGain();
    overtoneGain.gain.value = 0.35;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.015);
    gain.gain.setValueAtTime(level, at + Math.max(0.02, dur - 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(at);
    overtone.start(at);
    osc.stop(at + dur + 0.02);
    overtone.stop(at + dur + 0.02);
  }

  function schedulePattern(alarm) {
    var t = audioCtx.currentTime + 0.05;
    if (alarm) {
      // Cinco pitidos fuertes, ~2,4 s en total.
      beep(880, t, 0.32);
      beep(880, t + 0.42, 0.32);
      beep(1175, t + 0.84, 0.32);
      beep(880, t + 1.26, 0.32);
      beep(1175, t + 1.68, 0.7);
    } else {
      beep(660, t, 0.25, 0.7);
      beep(880, t + 0.32, 0.35, 0.7);
    }
  }

  function playPattern(alarm) {
    return unlockAudio().then(function (ctx) {
      if (!ctx) return false;
      if (ctx.state !== "running") {
        // Reintento: algunos iPhone dejan el contexto "interrupted".
        try {
          return Promise.resolve(ctx.resume()).then(function () {
            if (ctx.state !== "running") return false;
            schedulePattern(alarm);
            return true;
          }, function () { return false; });
        } catch (e) { return false; }
      }
      schedulePattern(alarm);
      return true;
    }).catch(function () { return false; });
  }

  function ring(alarm) {
    try {
      if (state.settings.sound) playPattern(alarm);
    } catch (e) { /* autoplay */ }
    if (alarm && state.settings.vibrate && navigator.vibrate) {
      // iPhone no tiene navigator.vibrate: se ignora sin error.
      try { navigator.vibrate([400, 150, 400, 150, 700]); } catch (e) { /* iOS */ }
    }
  }

  function syncAlert(status) {
    var on = status.met && !state.session.alertSilenced && (state.settings.sound || state.settings.vibrate);
    if (on && !alarmTimer) {
      ring(true);
      alarmTimer = setInterval(function () { ring(true); }, 3400);
    }
    if (!on && alarmTimer) {
      clearInterval(alarmTimer);
      alarmTimer = null;
    }
  }

  function syncWake() {
    var open = getOpen();
    var recent = L.recentCount(state.session.contractions, Date.now(), 3) > 0;
    var want = state.settings.wake && document.visibilityState === "visible" && (open || recent);
    if (!navigator.wakeLock) return;
    if (!want) {
      if (wakeLock) {
        wakeLock.release().catch(function () {});
        wakeLock = null;
      }
      return;
    }
    if (wakeLock && !wakeLock.released) return;
    navigator.wakeLock.request("screen").then(function (lock) {
      wakeLock = lock;
    }).catch(function () {});
  }

  function toast(text, undo) {
    ui.toast = { text: text, undo: undo || null };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      ui.toast = null;
      render();
    }, 4000);
    render();
  }

  function applyWaterClock() {
    var hourEl = document.getElementById("water-hour");
    var minEl = document.getElementById("water-minute");
    if (!hourEl || !minEl) return;
    var hour = Number(hourEl.value);
    var minute = Number(minEl.value);
    if (!isFinite(hour) || !isFinite(minute)) return;
    var base = Date.now() + ui.draft.waterDay * 86400000;
    var parts = L.bogotaParts(base);
    ui.draft.waterAt = L.partsToEpoch({
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: Math.min(23, Math.max(0, hour)),
      minute: Math.min(59, Math.max(0, minute))
    });
  }

  function draftToInput() {
    applyWaterClock();
    return {
      waters: ui.draft.waters,
      waterColor: ui.draft.waterColor,
      waterAmount: ui.draft.waterAmount,
      waterSmell: ui.draft.waterSmell,
      waterAt: ui.draft.waterAt,
      contractionsNow: ui.draft.contractionsNow,
      bleeding: ui.draft.bleeding,
      mucus: ui.draft.mucus,
      movement: ui.draft.movement,
      constantPain: ui.draft.constantPain,
      fever: ui.draft.fever,
      headache: ui.draft.headache,
      vision: ui.draft.vision,
      swelling: ui.draft.swelling,
      upperPain: ui.draft.upperPain,
      cord: ui.draft.cord
    };
  }

  function anySymptom(input) {
    return input.waters || input.bleeding || input.mucus || input.movement || input.constantPain || input.fever || input.headache || input.vision || input.swelling || input.upperPain || input.cord;
  }

  function toggleContraction() {
    unlockAudio();
    var open = getOpen();
    if (!open) {
      state.session.contractions.push({ id: uid(), start: Date.now(), end: null, intensity: null, note: "" });
      persist();
      try { if (navigator.vibrate && state.settings.vibrate) navigator.vibrate(18); } catch (e) {}
      render();
      return;
    }
    var end = Date.now();
    var dur = end - open.start;
    if (dur < 5000) {
      state.session.contractions = state.session.contractions.filter(function (c) { return c.id !== open.id; });
      persist();
      var keep = { id: open.id, start: open.start, end: end, intensity: null, note: "" };
      toast("Toque muy corto. No se guardó.", function () {
        state.session.contractions.push(keep);
        persist();
      });
      return;
    }
    open.end = end;
    ui.intensityFor = open.id;
    persist();
    try { if (navigator.vibrate && state.settings.vibrate) navigator.vibrate(22); } catch (e) {}
    render();
  }

  function loadDemo(series) {
    state.session.contractions = series;
    state.session.demo = true;
    state.session.alertSilenced = false;
    state.session.approachChimed = false;
    ui.settings = false;
    ui.tab = "medir";
    ui.intensityFor = null;
    persist();
    render();
  }

  function onClick(event) {
    var btn = event.target.closest("[data-act]");
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    if (act === "tab") {
      ui.tab = btn.getAttribute("data-tab");
      render();
      return;
    }
    if (act === "toggle-contraction") { toggleContraction(); return; }
    if (act === "open-settings") { ui.settings = true; render(); return; }
    if (act === "close-settings") { ui.settings = false; render(); return; }
    if (act === "preset") {
      state.settings.rule = Object.assign({}, L.PRESETS[btn.getAttribute("data-preset")]);
      persist();
      render();
      return;
    }
    if (act === "toggle-setting") {
      var key = btn.getAttribute("data-key");
      state.settings[key] = !state.settings[key];
      persist();
      render();
      return;
    }
    if (act === "test-sound") {
      var note = document.getElementById("sound-test-note");
      if (!state.settings.sound) {
        if (note) note.textContent = "El sonido de la alerta está apagado. Actívalo arriba y vuelve a probar.";
        return;
      }
      playPattern(true).then(function (ok) {
        var n = document.getElementById("sound-test-note");
        if (!n) return;
        n.textContent = ok
          ? "Sonó la alerta. ¿No la oíste? Sube el volumen del iPhone y revisa que no esté en modo silencio (interruptor lateral o Centro de control)."
          : "El teléfono no dejó reproducir el sonido. Toca la pantalla una vez y vuelve a probar; sube el volumen y revisa el modo silencio.";
      });
      return;
    }
    if (act === "silence") {
      state.session.alertSilenced = true;
      persist();
      render();
      return;
    }
    if (act === "unsilence") {
      state.session.alertSilenced = false;
      persist();
      render();
      return;
    }
    if (act === "intensity") {
      var found = state.session.contractions.find(function (c) { return c.id === ui.intensityFor; });
      if (found) found.intensity = Number(btn.getAttribute("data-intensity"));
      var note = document.getElementById("quick-note");
      if (found && note && note.value) found.note = note.value.slice(0, 140);
      ui.intensityFor = null;
      persist();
      render();
      return;
    }
    if (act === "skip-intensity") { ui.intensityFor = null; render(); return; }
    if (act === "undo" && ui.toast && ui.toast.undo) {
      ui.toast.undo();
      ui.toast = null;
      render();
      return;
    }
    if (act === "share") { shareExport(); return; }
    if (act === "copy") { copyExport(); return; }
    if (act === "sim-511") {
      loadDemo(L.demoSeries({ n: 13, intervalMin: 5, durationSec: 70, now: Date.now(), endAgoSec: 20 }));
      return;
    }
    if (act === "sim-approach") {
      loadDemo(L.demoSeries({ n: 7, intervalMin: 5, durationSec: 70, now: Date.now(), endAgoSec: 20 }));
      return;
    }
    if (act === "sim-sample") {
      loadDemo(L.demoSeries({ n: 5, intervalMin: 8, durationSec: 45, now: Date.now(), endAgoSec: 40 }));
      return;
    }
    if (act === "sim-clear") {
      state.session = blankSession();
      ui.result = null;
      ui.draft = blankDraft();
      persist();
      render();
      return;
    }
    if (act === "ask-archive") { ui.askArchive = true; render(); return; }
    if (act === "archive") {
      if (state.session.contractions.length || state.session.events.length) {
        state.archive.unshift(state.session);
        state.archive = state.archive.slice(0, 8);
      }
      state.session = blankSession();
      ui.askArchive = false;
      persist();
      render();
      return;
    }
    if (act === "symptom-toggle") {
      var toggleKey = btn.getAttribute("data-key");
      ui.draft[toggleKey] = !ui.draft[toggleKey];
      if (toggleKey === "waters" && ui.draft.waters && !ui.draft.waterAt) {
        ui.draft.waterAt = Date.now();
        ui.draft.waterDay = 0;
      }
      ui.result = null;
      ui.savedEventId = null;
      render();
      return;
    }
    if (act === "symptom-set") {
      var setKey = btn.getAttribute("data-key");
      var value = btn.getAttribute("data-value");
      ui.draft[setKey] = ui.draft[setKey] === value ? null : value;
      ui.result = null;
      ui.savedEventId = null;
      render();
      return;
    }
    if (act === "toggle-bleed") {
      if (ui.draft.bleeding) ui.draft.bleeding = null;
      else ui.draft.bleeding = "show";
      ui.result = null;
      render();
      return;
    }
    if (act === "toggle-move") {
      if (ui.draft.movement) ui.draft.movement = null;
      else ui.draft.movement = "less";
      ui.result = null;
      render();
      return;
    }
    if (act === "toggle-pre") {
      ui.preOpen = !ui.preOpen;
      if (!ui.preOpen) {
        ui.draft.headache = false;
        ui.draft.vision = false;
        ui.draft.swelling = false;
        ui.draft.upperPain = false;
      }
      render();
      return;
    }
    if (act === "water-day") {
      applyWaterClock();
      ui.draft.waterDay = Number(btn.getAttribute("data-offset"));
      var parts = L.bogotaParts(ui.draft.waterAt || Date.now());
      var base = Date.now() + ui.draft.waterDay * 86400000;
      var day = L.bogotaParts(base);
      ui.draft.waterAt = L.partsToEpoch({
        year: day.year, month: day.month, day: day.day, hour: parts.hour, minute: parts.minute
      });
      render();
      return;
    }
    if (act === "triage") {
      var input = draftToInput();
      var ctx = ctxNow();
      if (!anySymptom(input) && !ctx.ruleMet) {
        ui.result = L.triageSymptoms({}, ctx);
      } else {
        ui.result = L.triageSymptoms(input, ctx);
      }
      ui.savedEventId = null;
      ui.scrollResult = true;
      render();
      return;
    }
    if (act === "save-symptom") { saveSymptom(); return; }
    if (act === "open-waters") {
      ui.tab = "sintomas";
      ui.draft.waters = true;
      if (!ui.draft.waterAt) ui.draft.waterAt = state.session.water ? state.session.water.at : Date.now();
      if (state.session.water) {
        ui.draft.waterColor = state.session.water.color;
        ui.draft.waterAmount = state.session.water.amount;
        ui.draft.waterSmell = state.session.water.smell;
      }
      render();
      return;
    }
    if (act === "need-phone") { ui.settings = true; render(); return; }
    if (act === "edit") { beginEdit(btn.getAttribute("data-id")); return; }
    if (act === "cancel-edit") { ui.editing = null; render(); return; }
    if (act === "save-edit") { saveEdit(); return; }
    if (act === "dur") {
      if (!ui.editing) return;
      ui.editing.durSec = Math.max(5, ui.editing.durSec + Number(btn.getAttribute("data-delta")));
      render();
      return;
    }
    if (act === "edit-intensity") {
      if (!ui.editing) return;
      ui.editing.intensity = Number(btn.getAttribute("data-intensity"));
      render();
      return;
    }
    if (act === "delete") { ui.confirmDelete = btn.getAttribute("data-id"); render(); return; }
    if (act === "confirm-delete") {
      var id = btn.getAttribute("data-id");
      state.session.contractions = state.session.contractions.filter(function (c) { return c.id !== id; });
      ui.confirmDelete = null;
      persist();
      render();
      return;
    }
    if (act === "delete-event") { ui.confirmEvent = btn.getAttribute("data-id"); render(); return; }
    if (act === "confirm-event") {
      var eventId = btn.getAttribute("data-id");
      state.session.events = state.session.events.filter(function (item) { return item.id !== eventId; });
      ui.confirmEvent = null;
      persist();
      render();
      return;
    }
  }

  function onInput(event) {
    var target = event.target;
    if (!target || !target.dataset) return;
    if (target.dataset.field === "phone") {
      state.settings.doctorPhone = target.value;
      persist();
      return;
    }
    if (target.dataset.field === "doctor") {
      state.settings.doctorName = target.value;
      persist();
      return;
    }
    if (target.dataset.field === "note" && ui.editing) {
      ui.editing.note = target.value;
      return;
    }
    if (target.dataset.field === "quick-note") return;
    if (target.dataset.field === "water-hour" || target.dataset.field === "water-minute") {
      applyWaterClock();
      return;
    }
    if (target.dataset.field === "edit-hour" && ui.editing) ui.editing.hour = Number(target.value);
    if (target.dataset.field === "edit-minute" && ui.editing) ui.editing.minute = Number(target.value);
    if (target.dataset.rule) {
      if (event.type !== "change") return;
      state.settings.rule[target.dataset.rule] = Number(target.value);
      state.settings.rule = L.sanitizeRule(state.settings.rule);
      persist();
      render();
    }
  }

  function beginEdit(id) {
    var contraction = state.session.contractions.find(function (c) { return c.id === id; });
    if (!contraction || contraction.end == null) return;
    var parts = L.bogotaParts(contraction.start);
    ui.editing = {
      id: id,
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: parts.hour,
      minute: parts.minute,
      durSec: Math.max(5, Math.round((contraction.end - contraction.start) / 1000)),
      intensity: contraction.intensity || null,
      note: contraction.note || ""
    };
    ui.tab = "registro";
    render();
  }

  function saveEdit() {
    var editing = ui.editing;
    if (!editing) return;
    var contraction = state.session.contractions.find(function (c) { return c.id === editing.id; });
    if (!contraction) return;
    var hour = Number(editing.hour);
    var minute = Number(editing.minute);
    if (!isFinite(hour) || !isFinite(minute)) return;
    contraction.start = L.partsToEpoch({
      year: editing.year,
      month: editing.month,
      day: editing.day,
      hour: Math.min(23, Math.max(0, hour)),
      minute: Math.min(59, Math.max(0, minute))
    });
    contraction.end = contraction.start + editing.durSec * 1000;
    contraction.intensity = editing.intensity;
    contraction.note = (editing.note || "").slice(0, 200);
    ui.editing = null;
    state.session.alertSilenced = false;
    persist();
    render();
  }

  function saveSymptom() {
    if (!ui.result || ui.result.level === "none" || ui.savedEventId) return;
    var input = draftToInput();
    var event = {
      id: uid(),
      at: Date.now(),
      level: ui.result.level,
      title: ui.result.title,
      summary: ui.result.summary,
      reasons: ui.result.reasons,
      also: (ui.result.also || []).map(function (item) { return item.short; })
    };
    state.session.events.push(event);
    if (input.waters && input.waterAt) {
      state.session.water = {
        at: Number(input.waterAt),
        color: input.waterColor,
        amount: input.waterAmount,
        smell: input.waterSmell
      };
    }
    ui.savedEventId = event.id;
    persist();
    toast("Quedó en el registro, con la hora.");
  }

  function exportText() {
    return L.buildExport(state.session, state.settings, Date.now());
  }

  function copyExport() {
    var text = exportText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast("Resumen copiado. Pégalo en WhatsApp.");
      }).catch(function () {
        ui.exportText = text;
        ui.tab = "registro";
        render();
      });
      return;
    }
    ui.exportText = text;
    ui.tab = "registro";
    render();
  }

  function shareExport() {
    var text = exportText();
    if (navigator.share) {
      navigator.share({ title: "Contracciones de Olivia", text: text }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        copyExport();
      });
      return;
    }
    copyExport();
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol === "file:") return;
    var reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      // Una versión nueva tomó el control. El service worker nuevo ya recarga
      // las ventanas abiertas al activarse; esto es solo un respaldo, y nunca
      // recarga dos veces en la misma sesión (evita bucles).
      try {
        if (sessionStorage.getItem("olivia-sw-reloaded") === "1") return;
      } catch (e) { /* ignore */ }
      if (reloading) return;
      if (getOpen() || ui.settings) {
        // No interrumpir una contracción en curso ni los ajustes abiertos:
        // la versión nueva se usa la próxima vez que se abra la app.
        return;
      }
      reloading = true;
      try { sessionStorage.setItem("olivia-sw-reloaded", "1"); } catch (e) { /* ignore */ }
      location.reload();
    });
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(function (reg) {
      if (reg && reg.update) reg.update().catch(function () {});
    }).catch(function () {});
  }

  function start() {
    var root = document.getElementById("app");
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    root.addEventListener("change", onInput);
    document.addEventListener("visibilitychange", syncWake);
    document.addEventListener("pointerdown", unlockAudio);
    document.addEventListener("focusout", function () {
      if (ui.pendingRender) render();
    });
    if (location.search.indexOf("prueba=1") !== -1) {
      ui.settings = true;
      ui.testOpen = true;
    }
    render();
    setInterval(tick, 500);
    registerSW();
  }

  function boot() {
    var local = loadLocal();
    if (local) {
      state = local;
      start();
      return;
    }
    idbGet().then(function (saved) {
      state = saved || blankState();
      start();
    });
  }

  boot();
})();
