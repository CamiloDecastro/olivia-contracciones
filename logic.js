/* global globalThis, module */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.LaborLogic = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var ROM_GO_AFTER_MS = 12 * 60 * 60 * 1000;
  var GAP_GRACE_MS = 2000;

  var PRESETS = {
    "5-1-1": { intervalMin: 5, durationSec: 60, windowMin: 60 },
    "4-1-1": { intervalMin: 4, durationSec: 60, windowMin: 60 },
    "3-1-1": { intervalMin: 3, durationSec: 60, windowMin: 60 }
  };

  var TITLES = {
    go: "Ve al hospital / urgencias ahora",
    call: "Llama al médico",
    home: "Puedes esperar en casa y seguir midiendo",
    none: "Elige lo que está sintiendo"
  };

  var LEVEL_RANK = { none: 0, home: 1, call: 2, go: 3 };

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function sanitizeRule(rule) {
    rule = rule || {};
    return {
      intervalMin: clamp(Math.round(Number(rule.intervalMin) || 5), 2, 30),
      durationSec: clamp(Math.round(Number(rule.durationSec) || 60), 20, 300),
      windowMin: clamp(Math.round(Number(rule.windowMin) || 60), 10, 240)
    };
  }

  function ruleLabel(rule) {
    rule = sanitizeRule(rule);
    if (rule.durationSec % 60 === 0 && rule.windowMin % 60 === 0) {
      return rule.intervalMin + "-" + rule.durationSec / 60 + "-" + rule.windowMin / 60;
    }
    return "cada " + rule.intervalMin + " min, " + rule.durationSec + " s, por " + rule.windowMin + " min";
  }

  function mean(nums) {
    if (!nums.length) return null;
    var s = 0;
    for (var i = 0; i < nums.length; i++) s += nums[i];
    return s / nums.length;
  }

  function asMs(value) {
    if (value == null || value === "") return null;
    if (typeof value === "number") return value;
    var t = new Date(value).getTime();
    return isNaN(t) ? null : t;
  }

  function completed(contractions) {
    var out = [];
    (contractions || []).forEach(function (c) {
      if (!c) return;
      var start = asMs(c.start);
      var end = asMs(c.end);
      if (start == null || end == null || end < start) return;
      out.push({
        id: c.id,
        start: start,
        end: end,
        intensity: c.intensity,
        note: c.note || ""
      });
    });
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  // An open contraction already long enough counts toward the pattern
  // so the alert can fire before the stop tap.
  function considerOpen(contractions, now, durationMs) {
    return (contractions || []).map(function (c) {
      if (!c || c.end != null || c.start == null) return c;
      var start = asMs(c.start);
      if (start == null) return c;
      if (now - start >= durationMs) return Object.assign({}, c, { end: now });
      return c;
    });
  }

  function qualifyingSuffix(done, intervalMs, durationMs) {
    var out = [];
    for (var i = done.length - 1; i >= 0; i--) {
      var dur = done[i].end - done[i].start;
      if (dur < durationMs) break;
      if (out.length) {
        var gap = out[0].start - done[i].start;
        if (gap > intervalMs + GAP_GRACE_MS) break;
      }
      out.unshift(done[i]);
    }
    return out;
  }

  function averagesInWindow(contractions, now, windowMin) {
    var all = completed(contractions);
    var windowMs = (windowMin || 60) * 60 * 1000;
    var from = now - windowMs;
    var inWin = all.filter(function (c) { return c.end >= from || c.start >= from; });
    var intervals = [];
    for (var i = 1; i < all.length; i++) {
      if (all[i].start >= from) intervals.push(all[i].start - all[i - 1].start);
    }
    return {
      count: inWin.length,
      avgDurationMs: mean(inWin.map(function (c) { return c.end - c.start; })),
      avgIntervalMs: mean(intervals)
    };
  }

  function recentCount(contractions, now, hours) {
    var from = now - (hours || 2) * 60 * 60 * 1000;
    return (contractions || []).filter(function (c) {
      var start = asMs(c && c.start);
      return start != null && start >= from;
    }).length;
  }

  function ruleStatus(contractions, rule, now) {
    rule = sanitizeRule(rule);
    now = now || Date.now();
    var intervalMs = rule.intervalMin * 60 * 1000;
    var durationMs = rule.durationSec * 1000;
    var windowMs = rule.windowMin * 60 * 1000;
    var open = (contractions || []).some(function (c) {
      return c && c.start != null && c.end == null;
    });
    var prepared = considerOpen(contractions, now, durationMs);
    var done = completed(prepared);
    var last = done.length ? done[done.length - 1] : null;
    var current = open || (!!last && now - last.start <= intervalMs * 1.2);
    var suffix = qualifyingSuffix(done, intervalMs, durationMs);
    var spanMs = suffix.length >= 2 ? suffix[suffix.length - 1].start - suffix[0].start : 0;
    var met = current && suffix.length >= 2 && spanMs >= windowMs;
    var approaching = current && !met && suffix.length >= 3 && spanMs >= windowMs * 0.5;
    var avg = averagesInWindow(contractions, now, rule.windowMin);
    var gaps = [];
    for (var i = 1; i < suffix.length; i++) gaps.push(suffix[i].start - suffix[i - 1].start);
    return {
      met: met,
      approaching: approaching,
      current: current,
      paused: !current && spanMs >= windowMs * 0.5,
      spanMs: spanMs,
      streak: suffix.length,
      streakAvgDurationMs: mean(suffix.map(function (c) { return c.end - c.start; })),
      streakAvgIntervalMs: mean(gaps),
      averages: avg,
      bars: {
        duration: avg.avgDurationMs == null ? 0 : Math.min(1, avg.avgDurationMs / durationMs),
        interval: avg.avgIntervalMs == null ? 0 : Math.min(1, intervalMs / avg.avgIntervalMs),
        window: Math.min(1, (current ? spanMs : 0) / windowMs)
      },
      rule: rule,
      label: ruleLabel(rule)
    };
  }

  function describePattern(contractions, now) {
    var avg = averagesInWindow(contractions, now, 60);
    if (avg.count < 3 || avg.avgIntervalMs == null || avg.avgDurationMs == null) {
      return {
        id: "unclear",
        label: "Sin patrón todavía",
        detail: "Con tres contracciones o más en la última hora se puede leer el ritmo. Sigue midiendo."
      };
    }
    var intervalMin = avg.avgIntervalMs / 60000;
    var durSec = avg.avgDurationMs / 1000;
    if (intervalMin <= 3 && durSec >= 60) {
      return {
        id: "close",
        label: "Muy seguidas",
        detail: "En la última hora van cerca de cada 3 minutos o menos, y duran alrededor de un minuto o más. Es una lectura de los tiempos, no una fase confirmada."
      };
    }
    if (intervalMin <= 5 && durSec >= 50) {
      return {
        id: "regular",
        label: "Regulares",
        detail: "Se parecen a lo que Mayo describe en el trabajo de parto: cada 2 a 5 minutos y cerca de 60 a 90 segundos. Solo un examen dice la fase."
      };
    }
    return {
      id: "spaced",
      label: "Espaciadas",
      detail: "Van más separadas o más cortas. Puede ser el comienzo, si no hay otra señal."
    };
  }

  function formatClockMMSS(ms) {
    var s = Math.max(0, Math.round((ms || 0) / 1000));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function formatDuration(ms) {
    if (ms == null || !isFinite(ms) || ms < 0) return "—";
    var s = Math.round(ms / 1000);
    var m = Math.floor(s / 60);
    var r = s % 60;
    if (m <= 0) return r + " s";
    if (r === 0) return m + " min";
    return m + " min " + String(r).padStart(2, "0") + " s";
  }

  function formatClock(ms) {
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: "America/Bogota",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(new Date(ms)).replace(/([ap])\.\s+m\./gi, "$1.\u00a0m.");
  }

  function formatWhen(ms) {
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: "America/Bogota",
      day: "numeric",
      month: "long",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(new Date(ms));
  }

  function bogotaParts(ms) {
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
    var map = {};
    fmt.formatToParts(new Date(ms)).forEach(function (p) {
      if (p.type !== "literal") map[p.type] = p.value;
    });
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour: Number(map.hour === "24" ? "0" : map.hour),
      minute: Number(map.minute)
    };
  }

  function partsToEpoch(parts) {
    return Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour) + 5,
      Number(parts.minute),
      0,
      0
    );
  }

  var INTENSITY = {
    1: "Leve",
    2: "Moderada",
    3: "Fuerte",
    4: "Muy fuerte"
  };

  function intensityLabel(value) {
    return INTENSITY[value] || "";
  }

  var COLOR_NAME = {
    clear: "claro",
    pink: "rosado",
    green: "verde",
    brown: "café o marrón",
    bloody: "rojo o con sangre"
  };

  var AMOUNT_NAME = { gush: "chorro", trickle: "goteo" };

  function demoSeries(opts) {
    var n = opts.n;
    var interval = opts.intervalMin * 60 * 1000;
    var dur = opts.durationSec * 1000;
    var lastStart = opts.now - opts.endAgoSec * 1000 - dur;
    var out = [];
    for (var i = 0; i < n; i++) {
      var start = lastStart - (n - 1 - i) * interval;
      out.push({
        id: "demo-" + i + "-" + start,
        start: start,
        end: start + dur,
        intensity: i > n - 4 ? 3 : 2,
        note: ""
      });
    }
    return out;
  }

  function bump(list, level, short, text, source) {
    list.push({ level: level, short: short, text: text, source: source });
  }

  function triageSymptoms(input, ctx) {
    input = input || {};
    ctx = ctx || {};
    var now = ctx.now || Date.now();
    var ruleMet = !!ctx.ruleMet;
    var recent = ctx.recentCount || 0;
    var label = ctx.ruleLabel || "5-1-1";
    var reasons = [];

    if (input.cord) {
      bump(
        reasons,
        "go",
        "Cordón umbilical",
        "Se ve o se siente el cordón en la vagina. Es una emergencia: el cordón puede quedar apretado y Olivia recibir menos oxígeno. Llama al 123 ya. No toques el cordón ni intentes meterlo. No comas ni bebas. Ponte de rodillas, con el pecho hacia el piso y la cadera arriba, y quédate así hasta que llegue la ambulancia. En la ambulancia, de lado con una almohada bajo la cadera es más seguro.",
        "RCOG, prolapso de cordón, actualización 2025. En Colombia la línea de emergencias es el 123, no el 999 del folleto."
      );
    }

    if (input.movement === "none") {
      bump(
        reasons,
        "go",
        "Sin movimientos",
        "No la sientes moverse. Ve a que la monitoreen ahora. ACOG incluye «el bebé se mueve menos» entre los motivos para ir al hospital. Los CDC piden atención inmediata si los movimientos paran o bajan. El NHS dice no esperar al día siguiente.",
        "ACOG FAQ004; CDC HEAR HER, mayo 2024; NHS, revisión nov 2023"
      );
    } else if (input.movement === "less") {
      bump(
        reasons,
        "go",
        "Se mueve menos",
        "Se mueve menos de lo habitual para ella. No hay un número fijo de patadas que sirva para todas. Lo que importa es el cambio. Ve a urgencias de maternidad para que la escuchen. Si ibas a llamar primero, que sea ahora, y si no contestan no esperes.",
        "ACOG FAQ004; CDC HEAR HER; NHS"
      );
    }

    if (input.constantPain) {
      bump(
        reasons,
        "go",
        "Dolor sin pausa",
        "Dolor fuerte que no afloja entre una contracción y otra. ACOG dice ir al hospital cuando el dolor severo no da tregua. Los CDC incluyen el dolor abdominal severo que no se quita como señal de alarma.",
        "ACOG FAQ004; CDC HEAR HER"
      );
    }

    if (input.bleeding === "heavy") {
      bump(
        reasons,
        "go",
        "Sangrado abundante",
        "Sangrado como una regla, o que empapa una toalla. ACOG: ve al hospital si sangras mucho. Mayo: un sangrado como una menstruación hay que avisarlo de inmediato. CDC: sangrado más que un manchado, busca atención ya.",
        "ACOG FAQ004; Mayo Clinic, 23 jul 2024; CDC HEAR HER"
      );
    }

    if (input.fever) {
      var feverText = input.waters
        ? "Fiebre de 38°C (100.4°F) o más, y además se rompió la fuente. Los CDC listan esa fiebre como señal para buscar atención de inmediato. El NHS pide avisar si la temperatura sube después de romper fuente (usan cerca de 37.5°C como referencia) porque sube el riesgo de infección."
        : "Fiebre de 38°C (100.4°F) o más. Los CDC la listan como señal de alarma para buscar atención médica de inmediato, en el embarazo y no solo en el parto.";
      bump(reasons, "go", "Fiebre", feverText, "CDC HEAR HER; NHS si hay fuente rota");
    }

    if (input.headache) {
      bump(
        reasons,
        "go",
        "Dolor de cabeza",
        "Dolor de cabeza fuerte que no se quita. Puede ser una señal de preeclampsia. ACOG pide llamar a la obstetra de inmediato. Los CDC dicen buscar atención ya si es el peor dolor de tu vida, no cede, o viene con la vista rara.",
        "ACOG, preeclampsia; CDC HEAR HER"
      );
    }
    if (input.vision) {
      bump(
        reasons,
        "go",
        "Cambios en la vista",
        "Luces, manchas, visión borrosa o doble. ACOG lo incluye en la preeclampsia y pide llamar de inmediato. Los CDC dicen buscar atención ya.",
        "ACOG, preeclampsia; CDC HEAR HER"
      );
    }
    if (input.swelling) {
      bump(
        reasons,
        "go",
        "Hinchazón súbita",
        "Hinchazón súbita de la cara o de las manos, distinta a la hinchazón leve de los pies al final del embarazo. CDC: busca atención ya. ACOG: llama de inmediato, puede ser preeclampsia.",
        "CDC HEAR HER; ACOG, preeclampsia"
      );
    }
    if (input.upperPain) {
      bump(
        reasons,
        "go",
        "Dolor alto en el abdomen",
        "Dolor fuerte arriba del abdomen o en el hombro, que no es una contracción que va y viene. ACOG lo lista entre los síntomas de preeclampsia. Los CDC piden atención inmediata si el dolor severo no se quita.",
        "ACOG, preeclampsia; CDC HEAR HER"
      );
    }

    if (input.waters) {
      var color = input.waterColor;
      var foul = input.waterSmell === "foul";
      var bad = color === "green" || color === "brown" || color === "bloody";
      var elapsed = input.waterAt ? Math.max(0, now - Number(input.waterAt)) : 0;
      var amountBit = input.waterAmount ? " Fue un " + AMOUNT_NAME[input.waterAmount] + "." : "";
      var timeBit = input.waterAt ? " Hora que anotaron: " + formatClock(Number(input.waterAt)) : "";
      if (foul || bad) {
        var why = foul && bad
          ? "El líquido huele mal y además está " + COLOR_NAME[color] + "."
          : foul
            ? "El líquido huele mal."
            : "El líquido está " + COLOR_NAME[color] + ".";
        var extra = color === "green" || color === "brown"
          ? " Un líquido verde o café puede ser meconio (que Olivia hizo popó dentro del útero). "
          : color === "bloody"
            ? " Sangre franca en el líquido no es el manchado rosado normal del tapón. "
            : " ";
        bump(
          reasons,
          "go",
          "Líquido de la fuente",
          why + extra + "El NHS dice avisar de inmediato si las aguas tienen color o huelen mal: pueden necesitar atención urgente. Los CDC incluyen el líquido que se sale y el flujo con mal olor como señales para buscar atención ya." + amountBit + timeBit,
          "NHS, revisión nov 2023; CDC HEAR HER"
        );
      } else if (color !== "clear" && color !== "pink") {
        bump(
          reasons,
          "call",
          "Fuente, falta el color",
          "Se rompió la fuente y todavía no quedó anotado el color. Llama ahora y dilo: claro, rosado, verde, café o con sangre, y si fue chorro o goteo." + amountBit + timeBit,
          "ACOG FAQ004; NHS"
        );
      } else {
        var contracting = ruleMet || recent > 0 || input.contractionsNow === "yes";
        if (ruleMet) {
          bump(
            reasons,
            "go",
            "Fuente y contracciones",
            "El líquido está " + COLOR_NAME[color] + " y las contracciones ya cumplen la regla " + label + ". No sigas en casa: ve al hospital. Mayo pide avisar e ir cuando se rompe la fuente. El NHS pide llamar de inmediato, de día o de noche." + amountBit + timeBit,
            "Mayo Clinic, 23 jul 2024; NHS; regla configurada"
          );
        } else if (!contracting) {
          bump(
            reasons,
            "go",
            "Fuente sin contracciones",
            "Líquido " + COLOR_NAME[color] + " y sin contracciones en curso. ACOG dice ir al hospital si se rompió la fuente y no hay contracciones. Mayo dice avisar al equipo e ir al hospital o a la casa de parto, aunque no estés segura de que sea líquido amniótico." + amountBit + timeBit,
            "ACOG FAQ004, revisión nov 2025; Mayo Clinic, 23 jul 2024"
          );
        } else {
          bump(
            reasons,
            "call",
            "Fuente clara o rosada",
            "Líquido " + COLOR_NAME[color] + ". Hay contracciones, pero todavía no cumplen la regla " + label + ". No te quedes sin llamar. ACOG: llama a tu obstetra y sigue lo que te indique. El NHS: llama a la maternidad de inmediato, aunque sea de madrugada. Mayo: avisa e ve al hospital o casa de parto. Si no contestan, ve." + amountBit + timeBit + " Usa una toalla higiénica, no un tampón.",
            "ACOG FAQ004; NHS; Mayo Clinic"
          );
        }
      }
      if (elapsed >= ROM_GO_AFTER_MS) {
        bump(
          reasons,
          "go",
          "Muchas horas con la fuente rota",
          "Llevan " + formatDuration(elapsed) + " desde que se rompió la fuente. Mayo advierte que el riesgo de infección sube mientras más tiempo pase sin que empiece el parto. El NHS comenta que lo habitual es entrar en parto en 24 horas y que ofrecen inducción si no empieza, por ese riesgo. Esta app sube el aviso a «ve ahora» a las 12 horas si todavía no las han valorado: es un margen de seguridad nuestro, no un número publicado como regla única.",
          "Mayo Clinic; NHS. El corte de 12 horas es de esta app."
        );
      }
    }

    if (ruleMet && !(input.waters && (input.waterColor === "clear" || input.waterColor === "pink") && input.waterSmell !== "foul" && input.waterColor !== "green" && input.waterColor !== "brown" && input.waterColor !== "bloody")) {
      bump(
        reasons,
        "go",
        "Regla de contracciones",
        "Las contracciones cumplen la regla " + label + ": intervalo de inicio a inicio, duración y tiempo sostenido. El NHS sugiere llamar cuando vienen cada 5 minutos o más seguidas. Si tu médico te dio otra pauta, vale la que quedó guardada aquí.",
        "NHS, revisión nov 2023; regla configurada con tu médico"
      );
    }

    if (input.bleeding === "show") {
      bump(
        reasons,
        "home",
        "Manchado o tapón con sangre",
        "Un moco rosado o con hilos de sangre puede ser el tapón y salir días antes del parto, o al empezar. March of Dimes y Mayo lo describen así. El NHS dice que si pierdes más sangre, llames enseguida. Sigue midiendo y mira si el sangrado crece.",
        "NHS; Mayo Clinic; March of Dimes; ACOG"
      );
    }

    if (input.mucus && input.bleeding !== "show") {
      bump(
        reasons,
        "home",
        "Tapón mucoso",
        "Salir el tapón, sin sangrado rojo, puede pasar días antes del parto. No obliga a irse en ese momento. Sigue los tiempos y vuelve a esta pantalla si se rompe la fuente, hay más sangre, o las contracciones se ordenan.",
        "ACOG FAQ004; Mayo Clinic; March of Dimes"
      );
    }

    var level = "none";
    reasons.forEach(function (r) {
      if (LEVEL_RANK[r.level] > LEVEL_RANK[level]) level = r.level;
    });
    reasons.sort(function (a, b) { return LEVEL_RANK[b.level] - LEVEL_RANK[a.level]; });
    var top = reasons.filter(function (r) { return r.level === level; });
    var also = reasons.filter(function (r) { return r.level !== level; });

    var summary = {
      go: "No esperes a ver si se quita. Ve a urgencias de maternidad ahora.",
      call: "Llama ahora, aunque sea de noche. Si no contestan, ve al hospital.",
      home: "Con lo que marcaste, puedes seguir en casa y midiendo. Si algo cambia, vuelve a entrar.",
      none: "Marca lo que esté pasando. El reloj solo no alcanza si hay otra señal."
    }[level];

    var steps = [];
    if (input.cord) {
      steps = [
        "Llama al 123 y di que estás embarazada y que se ve o se siente el cordón.",
        "De rodillas, pecho hacia el piso, cadera arriba. Quédate así.",
        "No toques el cordón ni intentes devolverlo.",
        "No comas ni bebas.",
        "En la ambulancia, de lado, con una almohada bajo la cadera."
      ];
    } else if (level === "go") {
      steps = [
        "Ve ahora al hospital o a urgencias de maternidad que te indicó tu médico.",
        "Llama de camino si puedes.",
        "Si no contestan o no tienes cómo llegar, llama al 123."
      ];
    } else if (level === "call") {
      steps = [
        "Llama a tu médico o a la clínica ahora.",
        "Ten a la mano la hora, el color del líquido y si fue chorro o goteo.",
        "Si no contestan, ve al hospital."
      ];
    } else if (level === "home") {
      steps = [
        "Sigue midiendo cada contracción.",
        "Si hay más sangre, se rompe la fuente, Olivia se mueve menos o te sientes mal, abre de nuevo esta pantalla.",
        "Ante la duda, llama. No esperes a estar segura."
      ];
    }

    if (input.waters && !input.cord) {
      steps.push("Usa una toalla higiénica para ver el color. No uses tampón.");
    }

    return {
      level: level,
      title: TITLES[level],
      summary: summary,
      reasons: top,
      also: also,
      steps: steps,
      emergencyFirst: !!input.cord,
      disclaimer: "Esto no reemplaza a tu médico ni una valoración en urgencias. Es una guía a partir de ACOG, NHS, Mayo Clinic, March of Dimes, CDC y RCOG, cruzada con los tiempos de esta app. Si algo te preocupa y no está en la lista, llama igual."
    };
  }

  function buildExport(session, settings, now) {
    session = session || { contractions: [], events: [] };
    settings = settings || { rule: PRESETS["5-1-1"] };
    now = now || Date.now();
    var rule = sanitizeRule(settings.rule);
    var status = ruleStatus(session.contractions, rule, now);
    var pattern = describePattern(session.contractions, now);
    var lines = [];
    lines.push("Registro de contracciones — Carolina y Olivia");
    lines.push("Bogotá, Colombia · hora de Bogotá");
    lines.push("Generado: " + formatWhen(now));
    lines.push("Ventana de parto: 10 al 27 de diciembre de 2026 (37 semanas o más)");
    if (settings.doctorName) lines.push("Médico o clínica: " + settings.doctorName);
    if (settings.doctorPhone) lines.push("Teléfono: " + settings.doctorPhone);
    lines.push("Regla configurada: " + ruleLabel(rule) + " (intervalo de inicio a inicio, duración, tiempo seguido)");
    if (session.demo) lines.push("AVISO: este registro tiene datos de simulación, no del parto.");
    lines.push("");
    var avg = status.averages;
    if (avg.count) {
      lines.push("Última hora: " + avg.count + " contracciones" +
        (avg.avgDurationMs != null ? " · duración promedio " + formatDuration(avg.avgDurationMs) : "") +
        (avg.avgIntervalMs != null ? " · cada " + formatDuration(avg.avgIntervalMs) + " de inicio a inicio" : ""));
    } else {
      lines.push("Última hora: todavía no hay contracciones en esa ventana.");
    }
    lines.push("Lectura del ritmo: " + pattern.label + ". " + pattern.detail);
    if (status.met) lines.push("La regla " + ruleLabel(rule) + " se está cumpliendo ahora.");
    else if (status.approaching) lines.push("Se está acercando a la regla, todavía no se cumple.");
    if (session.water && session.water.at) {
      lines.push("Fuente rota: " + formatWhen(session.water.at) +
        (session.water.color ? " · líquido " + (COLOR_NAME[session.water.color] || session.water.color) : "") +
        (session.water.amount ? " · " + (AMOUNT_NAME[session.water.amount] || session.water.amount) : "") +
        (session.water.smell === "foul" ? " · olor fétido" : ""));
    }
    lines.push("");
    lines.push("Contracciones (la más reciente al final)");
    lines.push("Inicio · duración · intervalo inicio a inicio · intensidad · nota");
    var list = completed(session.contractions);
    if (!list.length) lines.push("Sin contracciones guardadas.");
    list.forEach(function (c, i) {
      var interval = i === 0 ? "—" : formatDuration(c.start - list[i - 1].start);
      var note = c.note ? " · " + String(c.note).replace(/\s+/g, " ") : "";
      var intense = intensityLabel(c.intensity);
      lines.push(
        (i + 1) + ". " + formatWhen(c.start) + " · " + formatDuration(c.end - c.start) +
        " · " + interval + (intense ? " · " + intense : "") + note
      );
    });
    var open = (session.contractions || []).find(function (c) { return c && c.end == null && c.start != null; });
    if (open) lines.push("Hay una contracción en curso desde " + formatWhen(asMs(open.start)) + ".");
    lines.push("");
    lines.push("Síntomas anotados");
    var events = (session.events || []).slice().sort(function (a, b) { return a.at - b.at; });
    if (!events.length) lines.push("Ninguno.");
    events.forEach(function (ev) {
      lines.push(formatWhen(ev.at) + " · " + (ev.title || "Síntoma"));
      if (ev.summary) lines.push("  " + ev.summary);
      (ev.reasons || []).forEach(function (r) {
        lines.push("  - " + r.short + ": " + r.text);
      });
    });
    lines.push("");
    lines.push("Esto no reemplaza la indicación de tu médico. Guía de referencia: ACOG, NHS, Mayo Clinic, March of Dimes, CDC HEAR HER y RCOG.");
    return lines.join("\n");
  }

  return {
    ROM_GO_AFTER_MS: ROM_GO_AFTER_MS,
    PRESETS: PRESETS,
    TITLES: TITLES,
    sanitizeRule: sanitizeRule,
    ruleLabel: ruleLabel,
    ruleStatus: ruleStatus,
    averagesInWindow: averagesInWindow,
    recentCount: recentCount,
    describePattern: describePattern,
    formatClockMMSS: formatClockMMSS,
    formatDuration: formatDuration,
    formatClock: formatClock,
    formatWhen: formatWhen,
    bogotaParts: bogotaParts,
    partsToEpoch: partsToEpoch,
    intensityLabel: intensityLabel,
    demoSeries: demoSeries,
    triageSymptoms: triageSymptoms,
    buildExport: buildExport,
    completed: completed
  };
});
