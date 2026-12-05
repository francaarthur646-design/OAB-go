/* Rota OAB — reorganizar atrasadas + lembretes de estudo
   Carregado no fim do index.html (depois do script principal). Não depende de outras
   bibliotecas; usa as variáveis globais do app: EVENTS, done, selectedDate e as funções
   renderProgress, renderCalendar, renderDayPanel, renderResume, saveDone. */
(function () {
  if (typeof EVENTS === "undefined") return;

  var RS_KEY = "oab2_resched";        // { idDaAtividade: {d:"AAAA-MM-DD", t:"HH:MM"} }
  var RSP_KEY = "oab2_resched_prev";  // cópia para "desfazer"
  var NT_KEY = "oab2_notif";          // { on:boolean, lead:minutos }
  var NF_KEY = "oab2_notif_fired";    // avisos já disparados

  /* ---------- utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function p2(n) { return n < 10 ? "0" + n : "" + n; }
  function today() { var n = new Date(); return n.getFullYear() + "-" + p2(n.getMonth() + 1) + "-" + p2(n.getDate()); }
  function addDays(ds, n) { var d = new Date(ds + "T00:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function fmtBR(ds) { var a = ds.split("-"); return a[2] + "/" + a[1] + "/" + a[0]; }
  function fmtDM(ds) { var a = ds.split("-"); return a[2] + "/" + a[1]; }
  function t2m(t) { var a = String(t).split(":"); return (+a[0]) * 60 + (+a[1] || 0); }
  function m2t(m) { m = Math.max(0, Math.min(1439, m)); return p2(Math.floor(m / 60)) + ":" + p2(m % 60); }
  function dMin(x) { var m = /^(\d+)h(\d+)?$/.exec(x); return m ? (+m[1]) * 60 + (+(m[2] || 0)) : (parseInt(x, 10) || 0); }
  function fmtH(m) { return Math.floor(m / 60) + "h" + p2(m % 60); }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function isRest(e) { return /^Descanso/.test(e.title); }
  function isFixed(e) { return e.disc === "Simulado" || e.disc === "Mentoria" || isRest(e); }

  /* ---------- CSS ---------- */
  var css = document.createElement("style");
  css.textContent =
    ".ov{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".ovp{background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:14px;max-width:440px;width:100%;padding:18px;box-shadow:var(--shadow)}" +
    ".ovp h3{margin:0 0 8px;font-family:'Source Serif 4',serif;font-size:1.1rem}" +
    ".ovp p{font-size:.9rem;line-height:1.45;margin:8px 0}" +
    ".ovp select{width:100%;padding:10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:inherit;font-size:.9rem;margin:6px 0 4px}" +
    ".ovp .warn{color:var(--gold)}" +
    ".toast{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:70;background:var(--green-soft);color:var(--ink);border:1px solid var(--green);border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:.88rem;box-shadow:var(--shadow);max-width:560px;margin:0 auto}" +
    ".toast .btn{min-height:36px;padding:6px 12px;font-size:.82rem;background:var(--panel);color:var(--ink);border-color:var(--line)}" +
    ".quick{flex-wrap:wrap}.quick .btn{flex:1 1 150px}";
  document.head.appendChild(css);

  /* ---------- estado do cronograma reorganizado ---------- */
  EVENTS.forEach(function (e) { if (e.d0 === undefined) { e.d0 = e.d; e.t0 = e.t; } });
  var resched = load(RS_KEY, {});
  function applyResched() {
    EVENTS.forEach(function (e) {
      var r = resched[e.id];
      if (r && r.d) { e.d = r.d; e.t = r.t || e.t0; } else { e.d = e.d0; e.t = e.t0; }
    });
  }
  function overdueList() {
    var td = today();
    return EVENTS.filter(function (e) { return e.d < td && !done[e.id] && !isFixed(e); })
      .sort(function (a, b) { return (a.d + a.t).localeCompare(b.d + b.t); });
  }

  /* Calcula (sem aplicar) para onde cada atividade atrasada iria. */
  function planReorg(extra) {
    var td = today(), cap = 120 + extra;
    var od = overdueList(), moved = {}, total = 0;
    od.forEach(function (e) { moved[e.id] = 1; total += dMin(e.dur); });
    var info = {}, lastOrig = "";
    EVENTS.forEach(function (e) {
      if (e.d0 > lastOrig) lastOrig = e.d0;
      if (moved[e.id] || e.d < td) return;
      var i = info[e.d] || (info[e.d] = { used: 0, end: 0, block: false, cnt: 0 });
      if (isFixed(e)) i.block = true;
      if (!(e.disc === "Simulado" || e.disc === "Mentoria" || e.dur === "1m")) i.used += dMin(e.dur);
      i.end = Math.max(i.end, t2m(e.t) + dMin(e.dur));
    });
    var moves = [], day = td, last = td, guard = 0;
    od.forEach(function (e) {
      var m = dMin(e.dur);
      while (guard++ < 3000) {
        var dt = new Date(day + "T00:00:00");
        var i = info[day] || (info[day] = { used: 0, end: 0, block: false, cnt: 0 });
        var elig = dt.getDay() !== 0 && !i.block;
        if (elig && (i.used + m <= cap || (i.cnt === 0 && i.used === 0))) {
          var st = i.end > 0 ? i.end : 480;
          if (i.end === 0 || st + m <= 1410) {
            moves.push({ e: e, d: day, t: m2t(st) });
            i.used += m; i.end = st + m; i.cnt++; last = day;
            break;
          }
        }
        day = addDays(day, 1);
      }
    });
    return { n: od.length, moves: moves, first: moves.length ? moves[0].d : null, last: last, total: total, beyond: last > lastOrig, lastOrig: lastOrig };
  }

  function refreshAll() {
    try { renderProgress(); } catch (e) {}
    try { renderCalendar(); } catch (e) {}
    try { renderDayPanel(); } catch (e) {}
    try { renderResume(); } catch (e) {}
    updateBtn();
    ntTick();
  }

  function toast(msg, undoFn) {
    var t = mk("div", "toast");
    t.appendChild(mk("span", "", msg));
    if (undoFn) {
      var b = mk("button", "btn", "Desfazer");
      b.addEventListener("click", function () { undoFn(); t.remove(); });
      t.appendChild(b);
    }
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 10000);
  }

  function undoReorg() {
    var prev = load(RSP_KEY, null);
    if (!prev) return false;
    resched = prev; save(RS_KEY, resched);
    try { localStorage.removeItem(RSP_KEY); } catch (e) {}
    applyResched(); refreshAll();
    return true;
  }

  function doReorg(plan) {
    save(RSP_KEY, resched);
    plan.moves.forEach(function (m) { resched[m.e.id] = { d: m.d, t: m.t }; });
    save(RS_KEY, resched);
    applyResched(); refreshAll();
    toast(plan.moves.length + " atividade(s) reagendada(s) até " + fmtBR(plan.last) + ".", undoReorg);
  }

  function resetOriginal() {
    save(RSP_KEY, resched);
    resched = {}; save(RS_KEY, resched);
    applyResched(); refreshAll();
  }

  /* ---------- botão + janela de confirmação ---------- */
  function openReorg() {
    var ov = mk("div", "ov"), p = mk("div", "ovp");
    ov.appendChild(p);
    function close() { ov.remove(); }
    ov.addEventListener("click", function (ev) { if (ev.target === ov) close(); });
    p.appendChild(mk("h3", "", "🔄 Reorganizar atrasadas"));
    var info = mk("p", "", "");
    var lab = mk("div", "meta-text", "Carga extra por dia (além do que já está no cronograma):");
    var sel = document.createElement("select");
    [[30, "+30 min por dia (até 2h30)"], [60, "+1h por dia (até 3h)"], [90, "+1h30 por dia (até 3h30)"]].forEach(function (o) {
      var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; if (o[0] === 60) op.selected = true; sel.appendChild(op);
    });
    var warn = mk("p", "warn", "");
    var row = mk("div", "row");
    var ok = mk("button", "btn", "Confirmar");
    var no = mk("button", "btn", "Cancelar");
    no.style.background = "var(--panel)"; no.style.color = "var(--ink)"; no.style.borderColor = "var(--line)";
    row.appendChild(ok); row.appendChild(no);
    p.appendChild(info); p.appendChild(lab); p.appendChild(sel); p.appendChild(warn); p.appendChild(row);
    var cur = null;
    function upd() {
      cur = planReorg(+sel.value);
      if (!cur.n) {
        info.textContent = "Nenhuma atividade atrasada 🎉";
        lab.hidden = sel.hidden = warn.hidden = ok.hidden = true; no.textContent = "Fechar";
        return;
      }
      info.textContent = cur.n + " atividade(s) atrasada(s) (" + fmtH(cur.total) + " de estudo) serão redistribuídas entre " + fmtBR(cur.first) + " e " + fmtBR(cur.last) + ". Domingos, dias de descanso, simulados e mentorias são mantidos; o que já está marcado como concluído não muda.";
      warn.textContent = cur.beyond ? "Atenção: isso passa do fim do cronograma original (" + fmtBR(cur.lastOrig) + "). Aumentar a carga extra por dia encurta o prazo." : "";
      warn.hidden = !cur.beyond;
    }
    sel.addEventListener("change", upd);
    ok.addEventListener("click", function () { if (cur && cur.n) doReorg(cur); close(); });
    no.addEventListener("click", close);
    document.body.appendChild(ov);
    upd();
  }

  var quick = document.querySelector("#tab-cron .quick");
  var reorgBtn = mk("button", "btn", "🔄 Reorganizar atrasadas");
  reorgBtn.id = "reorgBtn";
  if (quick) quick.appendChild(reorgBtn);
  reorgBtn.addEventListener("click", openReorg);
  function updateBtn() {
    var n = overdueList().length;
    reorgBtn.textContent = "🔄 Reorganizar atrasadas" + (n ? " (" + n + ")" : "");
  }

  /* ---------- "↻ era dd/mm" nas atividades reagendadas ---------- */
  var origRender = renderDayPanel;
  function wrappedRender() {
    origRender();
    try {
      var panel = $("dayPanel");
      var search = $("search").value.trim().toLowerCase();
      var fd = $("filterDisciplina").value;
      var evs = EVENTS.filter(function (e) { return e.d === selectedDate; });
      if (fd) evs = evs.filter(function (e) { return e.disc === fd; });
      if (search) evs = evs.filter(function (e) {
        return e.title.toLowerCase().indexOf(search) > -1 || (e.prof || "").toLowerCase().indexOf(search) > -1 || e.disc.toLowerCase().indexOf(search) > -1;
      });
      evs.sort(function (a, b) { return a.t.localeCompare(b.t); });
      var rows = panel.querySelectorAll(".event");
      evs.forEach(function (e, i) {
        if (e.d0 && e.d !== e.d0 && rows[i]) {
          var meta = rows[i].querySelector(".event-meta");
          if (meta) {
            var t = mk("span", "tag", "↻ era " + fmtDM(e.d0));
            t.style.background = "var(--gold-soft)"; t.style.color = "var(--gold)";
            meta.appendChild(t);
          }
        }
      });
    } catch (e) {}
  }
  renderDayPanel = wrappedRender;
  var sBox = $("search"), fBox = $("filterDisciplina");
  if (sBox) { sBox.removeEventListener("input", origRender); sBox.addEventListener("input", wrappedRender); }
  if (fBox) { fBox.removeEventListener("change", origRender); fBox.addEventListener("change", wrappedRender); }

  var prevSave = saveDone;
  saveDone = function () { prevSave(); updateBtn(); ntTick(); };
  var mu = $("markUpTo");
  if (mu) mu.addEventListener("click", function () { setTimeout(function () { updateBtn(); ntTick(); }, 0); });

  /* ---------- lembretes de estudo ---------- */
  var nt = (function () { var s = load(NT_KEY, {}); return { on: !!s.on, lead: +s.lead || 0 }; })();
  var fired = load(NF_KEY, {});
  function ntOK() { return "Notification" in window; }

  function dayPlan(ds) {
    var evs = EVENTS.filter(function (e) { return e.d === ds && !isRest(e); });
    if (!evs.length) return null;
    evs.sort(function (a, b) { return a.t.localeCompare(b.t); });
    var start = t2m(evs[0].t), end = 0, discs = [];
    evs.forEach(function (e) {
      end = Math.max(end, t2m(e.t) + dMin(e.dur));
      if (e.disc !== "Questões" && discs.indexOf(e.disc) < 0) discs.push(e.disc);
    });
    if (!discs.length) discs.push("Questões");
    return { ds: ds, evs: evs, start: start, end: Math.min(end, 1439), discs: discs, allDone: evs.every(function (e) { return !!done[e.id]; }) };
  }

  function ntShow(title, body, ds) {
    var opt = { body: body, icon: "icon-192.png", badge: "icon-192.png", tag: "oab-" + ds, data: { date: ds, url: location.pathname } };
    function fallback() { try { new Notification(title, opt); } catch (e) {} }
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      var timer = setTimeout(fallback, 2500), answered = false;
      navigator.serviceWorker.ready.then(function (r) { answered = true; clearTimeout(timer); return r.showNotification(title, opt); }).catch(function () { if (!answered) { clearTimeout(timer); } fallback(); });
    } else fallback();
  }

  function ntTick() {
    if (!nt.on || !ntOK() || Notification.permission !== "granted") return;
    var ds = today(), p = dayPlan(ds);
    if (!p || p.allDone) return;
    var when = new Date(ds + "T" + m2t(Math.max(0, p.start - nt.lead)) + ":00").getTime();
    var now = Date.now(), key = ds + "@" + nt.lead + "@" + m2t(p.start);
    if (now >= when && now < when + 90 * 60000 && !fired[key]) {
      fired[key] = 1;
      var ks = Object.keys(fired); if (ks.length > 40) ks.sort().slice(0, ks.length - 40).forEach(function (k) { delete fired[k]; });
      save(NF_KEY, fired);
      ntShow("Hora de estudar — Rota OAB", p.discs.slice(0, 3).join(", ") + " · começa às " + m2t(p.start) + " · " + p.evs.length + " atividade(s) hoje", ds);
    }
  }

  function icsEsc(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function icsFold(l) {
    var a = Array.from(l), out = [], i = 0;
    while (i < a.length) { out.push((i ? " " : "") + a.slice(i, i + 40).join("")); i += 40; }
    return out.join("\r\n");
  }
  function buildIcs() {
    var td = today(), last = td;
    EVENTS.forEach(function (e) { if (e.d > last) last = e.d; });
    var stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rota OAB//PT-BR//", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Rota OAB"];
    var count = 0, ds = td;
    while (ds <= last) {
      var p = dayPlan(ds);
      if (p && !p.allDone) {
        var compact = ds.replace(/-/g, "");
        var desc = p.evs.map(function (e) { return e.t + " " + e.title + " (" + e.dur + ")"; }).join("\n");
        L.push("BEGIN:VEVENT", "UID:oab-" + compact + "@rotaoab", "DTSTAMP:" + stamp,
          "DTSTART:" + compact + "T" + m2t(p.start).replace(":", "") + "00",
          "DTEND:" + compact + "T" + m2t(Math.max(p.end, p.start + 1)).replace(":", "") + "00",
          "SUMMARY:" + icsEsc("📚 Estudar: " + p.discs.join(", ")),
          "DESCRIPTION:" + icsEsc(desc),
          "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Hora de estudar", "TRIGGER:-PT" + nt.lead + "M", "END:VALARM",
          "END:VEVENT");
        count++;
      }
      ds = addDays(ds, 1);
    }
    L.push("END:VCALENDAR");
    return { text: L.map(icsFold).join("\r\n") + "\r\n", count: count };
  }
  function downloadIcs() {
    var r = buildIcs();
    var blob = new Blob([r.text], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "rota-oab-lembretes.ics";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return r.count;
  }

  /* ---------- painel "Lembretes" ---------- */
  var tools = document.querySelector("details.tools");
  var rem = mk("details", "tools");
  rem.id = "remTools";
  rem.innerHTML =
    '<summary>🔔 Lembretes de estudo</summary><div class="form">' +
    '<label class="meta-text" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="ntOn" style="width:24px;height:24px;padding:0;flex-shrink:0"> Avisar no horário do 1º bloco de estudo de cada dia</label>' +
    '<label class="meta-text" for="ntLead">Antecedência do aviso:</label>' +
    '<select id="ntLead"><option value="0">No horário</option><option value="10">10 minutos antes</option><option value="30">30 minutos antes</option></select>' +
    '<div class="row"><button class="btn" id="ntTest">Testar notificação</button><button class="btn" id="ntIcs">📅 Exportar lembretes (.ics)</button></div>' +
    '<div class="meta-text" id="ntMsg"></div>' +
    '<div class="meta-text">Notificações do navegador só tocam com o app aberto ou em segundo plano. Para ser avisado com o app fechado, exporte o .ics e abra no Google Agenda/Calendário (remova os eventos antigos e reimporte depois de reorganizar o cronograma). No iPhone/iPad, notificações exigem o app instalado na Tela de Início (iOS 16.4+).</div>' +
    "</div>";
  if (tools) tools.insertAdjacentElement("afterend", rem); else document.body.appendChild(rem);

  function ntStatus(extra) {
    var m = $("ntMsg"); if (!m) return;
    if (extra) { m.textContent = extra; return; }
    if (!ntOK()) m.textContent = "Este navegador não oferece notificações (no iPhone/iPad, instale o app na Tela de Início).";
    else if (Notification.permission === "denied") m.textContent = "Notificações bloqueadas para este site. Libere nas configurações do navegador/app.";
    else if (nt.on) m.textContent = "Ativado: aviso " + (nt.lead ? nt.lead + " min antes" : "no horário") + " do 1º bloco de cada dia.";
    else m.textContent = "Desativado.";
  }
  $("ntOn").checked = nt.on && ntOK() && Notification.permission === "granted";
  if (!$("ntOn").checked) nt.on = false;
  $("ntLead").value = String(nt.lead);
  ntStatus();

  $("ntOn").addEventListener("change", function () {
    var chk = $("ntOn");
    if (!chk.checked) { nt.on = false; save(NT_KEY, nt); ntStatus(); return; }
    if (!ntOK()) { chk.checked = false; nt.on = false; ntStatus(); return; }
    Promise.resolve(Notification.permission === "default" ? Notification.requestPermission() : Notification.permission).then(function (perm) {
      if (perm === "granted") { nt.on = true; chk.checked = true; save(NT_KEY, nt); ntStatus(); ntTick(); }
      else { nt.on = false; chk.checked = false; save(NT_KEY, nt); ntStatus(); }
    }).catch(function () { chk.checked = false; nt.on = false; ntStatus(); });
  });
  $("ntLead").addEventListener("change", function () { nt.lead = +$("ntLead").value || 0; save(NT_KEY, nt); ntStatus(); ntTick(); });
  $("ntTest").addEventListener("click", function () {
    if (!ntOK()) { ntStatus(); return; }
    Promise.resolve(Notification.permission === "default" ? Notification.requestPermission() : Notification.permission).then(function (perm) {
      if (perm === "granted") { ntShow("Teste — Rota OAB", "Se você viu isto, as notificações estão funcionando ✅", "teste"); ntStatus("Notificação de teste enviada."); }
      else ntStatus();
    });
  });
  $("ntIcs").addEventListener("click", function () { var n = downloadIcs(); ntStatus("Arquivo gerado com " + n + " dia(s) de estudo. Abra-o para importar na agenda."); });

  setInterval(ntTick, 20000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { updateBtn(); ntTick(); } });
  window.addEventListener("focus", ntTick);

  /* ---------- backup/restaurar e desfazer ---------- */
  var bkMake = $("bkMake"), bkLoad = $("bkLoad"), bkMsg = $("bkMsg");
  if (bkMake) bkMake.addEventListener("click", function () {
    try { var o = JSON.parse($("bk").value); o.resched = resched; o.notif = nt; $("bk").value = JSON.stringify(o); $("bk").select(); } catch (e) {}
  });
  if (bkLoad) bkLoad.addEventListener("click", function () {
    try {
      var o = JSON.parse($("bk").value);
      resched = o.resched || {}; save(RS_KEY, resched);
      if (o.notif) { nt.lead = +o.notif.lead || 0; save(NT_KEY, nt); $("ntLead").value = String(nt.lead); }
      applyResched(); refreshAll();
    } catch (e) {}
  });
  if (bkMsg) {
    var rrow = mk("div", "row");
    var bu = mk("button", "btn", "↩ Desfazer reorganização");
    var br = mk("button", "btn", "Voltar ao cronograma original");
    var rmsg = mk("div", "meta-text", "");
    rrow.appendChild(bu); rrow.appendChild(br);
    bkMsg.insertAdjacentElement("afterend", rrow);
    rrow.insertAdjacentElement("afterend", rmsg);
    bu.addEventListener("click", function () { rmsg.textContent = undoReorg() ? "Reorganização desfeita." : "Nada para desfazer."; });
    br.addEventListener("click", function () { resetOriginal(); rmsg.textContent = "Cronograma original restaurado (use “Desfazer reorganização” para voltar atrás)."; });
  }

  /* ---------- início ---------- */
  applyResched();
  refreshAll();
})();
