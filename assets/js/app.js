/* Robotito — interactividad de la guía */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } },
  };

  /* ---------------- Enlaces al repositorio ---------------- */
  // En GitHub Pages (usuario.github.io/repo) se deduce solo. Si no, se usa este valor.
  const REPO_FALLBACK = "https://github.com/andresbulgheroni/robotito";
  function repoUrl() {
    const h = location.hostname;
    if (h.endsWith(".github.io")) {
      const user = h.split(".")[0];
      const repo = location.pathname.split("/").filter(Boolean)[0];
      return repo ? `https://github.com/${user}/${repo}` : `https://github.com/${user}/${user}.github.io`;
    }
    return REPO_FALLBACK;
  }
  const REPO = repoUrl().replace(/\/$/, "");
  $$("[data-repo-link]").forEach(a => { a.href = REPO + (a.dataset.path || ""); });

  /* ---------------- Tema claro / oscuro ---------------- */
  const themeBtn = $("#theme-btn");
  function paintThemeIcon() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    $("use", themeBtn).setAttribute("href", dark ? "#i-sun" : "#i-moon");
  }
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("tema", next); } catch (e) { /* modo privado */ }
    paintThemeIcon();
    document.dispatchEvent(new Event("themechange"));
  });
  paintThemeIcon();

  /* ---------------- Menú (móvil) ---------------- */
  $("#menu-btn").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  $$("#toc a").forEach(a => a.addEventListener("click", () => document.body.classList.remove("menu-open")));
  document.addEventListener("click", e => {
    if (document.body.classList.contains("menu-open") && !e.target.closest("#toc") && !e.target.closest("#menu-btn")) {
      document.body.classList.remove("menu-open");
    }
  });

  /* ---------------- Índice activo + progreso de lectura ---------------- */
  const tocLinks = $$("#toc a[href^='#']");
  const sections = tocLinks.map(a => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  function onScroll() {
    const y = window.scrollY + 120;
    let current = sections[0];
    for (const s of sections) if (s.offsetTop <= y) current = s;
    tocLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + current.id));
    const max = document.documentElement.scrollHeight - innerHeight;
    $("#read-progress").style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------------- Checklist de materiales y pasos ---------------- */
  const matRows = $$("#tabla-materiales tr[data-id]");
  const steps = $$(".step[data-step]");
  const matDone = store.get("materiales", {});
  const stepsDone = store.get("pasos", {});

  const ruta = () => document.documentElement.getAttribute("data-ruta") || "soldar";
  const rowVisible = r => !r.dataset.modo || r.dataset.modo === ruta();
  function updateProgress() {
    const visibles = matRows.filter(rowVisible);
    const m = visibles.filter(r => matDone[r.dataset.id]).length;
    const s = steps.filter(st => stepsDone[st.dataset.step]).length;
    $("#prog-txt").textContent = `${s} de ${steps.length} pasos · ${m} de ${visibles.length} materiales`;
    $("#prog-bar").style.width = (s / steps.length) * 100 + "%";
  }

  /* Ruta con / sin soldadura */
  const modoBtns = $$(".modo-opt");
  function paintRuta() {
    modoBtns.forEach(b => b.setAttribute("aria-checked", String(b.dataset.modo === ruta())));
  }
  modoBtns.forEach(b => b.addEventListener("click", () => {
    document.documentElement.setAttribute("data-ruta", b.dataset.modo);
    try { localStorage.setItem("ruta", b.dataset.modo); } catch (e) { /* modo privado */ }
    paintRuta();
    updateProgress();
  }));
  paintRuta();
  matRows.forEach(r => {
    const cb = $("input", r);
    cb.checked = !!matDone[r.dataset.id];
    r.classList.toggle("done", cb.checked);
    cb.addEventListener("change", () => {
      matDone[r.dataset.id] = cb.checked;
      r.classList.toggle("done", cb.checked);
      store.set("materiales", matDone);
      updateProgress();
    });
  });
  steps.forEach(st => {
    const btn = $(".done-btn", st);
    const paint = () => {
      const d = !!stepsDone[st.dataset.step];
      st.classList.toggle("done", d);
      $("span", btn).textContent = d ? "¡Hecho!" : "Marcar como hecho";
    };
    btn.addEventListener("click", () => {
      stepsDone[st.dataset.step] = !stepsDone[st.dataset.step];
      store.set("pasos", stepsDone);
      paint();
      updateProgress();
    });
    paint();
  });
  updateProgress();

  /* ---------------- Resaltado de Python ---------------- */
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const PY = new RegExp([
    String.raw`("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`,
    String.raw`(#[^\n]*)`,
    String.raw`\b(\d+(?:\.\d+)?)\b`,
    String.raw`\b(def|class|import|from|as|return|if|elif|else|for|while|in|not|and|or|try|except|finally|with|async|await|True|False|None|global|pass|break|continue|lambda|is|raise|yield)\b`,
    String.raw`\b(print|len|range|int|float|str|abs|max|min|round|isinstance|hasattr|getattr|type|super|self|dict|list)\b`,
    String.raw`\b([A-Za-z_]\w*)(?=\()`,
  ].join("|"), "g");
  function highlightPy(src) {
    let out = "", last = 0, m;
    PY.lastIndex = 0;
    while ((m = PY.exec(src))) {
      out += esc(src.slice(last, m.index));
      const cls = m[1] ? "s" : m[2] ? "c" : m[3] ? "n" : m[4] ? "k" : m[5] ? "b" : "f";
      out += `<span class="tok-${cls}">${esc(m[0])}</span>`;
      last = PY.lastIndex;
    }
    return out + esc(src.slice(last));
  }
  $$("pre code.lang-py").forEach(c => { if (!c.closest("#code-viewer")) c.innerHTML = highlightPy(c.textContent); });

  /* ---------------- Botón copiar ---------------- */
  function addCopy(pre) {
    if ($(".copy-btn", pre)) return;
    const b = document.createElement("button");
    b.className = "copy-btn"; b.type = "button"; b.textContent = "Copiar";
    b.addEventListener("click", async () => {
      const txt = $("code", pre).textContent;
      try { await navigator.clipboard.writeText(txt); }
      catch (e) {
        const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta);
        ta.select(); document.execCommand("copy"); ta.remove();
      }
      b.textContent = "¡Copiado!"; setTimeout(() => (b.textContent = "Copiar"), 1400);
    });
    pre.appendChild(b);
  }
  $$("pre").forEach(addCopy);

  /* ---------------- Visor de código ---------------- */
  const FILES = [
    { f: "config.py", d: "Configuración: WiFi, pines, velocidades y batería. Es el único archivo que vas a editar al principio." },
    { f: "main.py", d: "Programa principal: arranca el WiFi, el servidor web y el WebSocket, y corre en paralelo el failsafe y la vigilancia de batería." },
    { f: "robot.py", d: "Convierte el joystick (x, y) en velocidad para cada lado: izquierda = y + x, derecha = y − x." },
    { f: "motores.py", d: "Control de un motor con el TB6612FNG: dos pines de dirección y uno de PWM a 20 kHz." },
    { f: "bateria.py", d: "Mide la batería a través del divisor resistivo usando el ADC calibrado de fábrica." },
    { f: "wifi.py", d: "Crea la red WiFi “Robotito” (modo AP) o se conecta a la red de tu casa (modo STA)." },
    { f: "prueba_motores.py", d: "Script de prueba: hace girar cada rueda por separado para verificar el cableado." },
    { f: "www/index.html", d: "La app de control que se abre en el celular: joystick, slider de velocidad, batería y STOP." },
  ];
  const viewer = $("#code-viewer");
  if (viewer) {
    const tabs = $(".code-tabs", viewer), desc = $(".code-desc", viewer), code = $("pre code", viewer);
    const cache = {};
    async function show(i) {
      const file = FILES[i];
      $$("button", tabs).forEach((b, j) => b.classList.toggle("active", i === j));
      desc.textContent = file.d;
      if (!cache[file.f]) {
        code.textContent = "Cargando…";
        try {
          const r = await fetch("firmware/" + file.f, { cache: "no-cache" });
          if (!r.ok) throw new Error(r.status);
          cache[file.f] = await r.text();
        } catch (e) {
          code.innerHTML = esc(`No se pudo cargar el archivo desde acá.\nMiralo directamente en el repositorio:\n${REPO}/blob/main/firmware/${file.f}`);
          return;
        }
      }
      code.innerHTML = file.f.endsWith(".py") ? highlightPy(cache[file.f]) : esc(cache[file.f]);
    }
    FILES.forEach((file, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = file.f; b.setAttribute("role", "tab");
      b.addEventListener("click", () => show(i));
      tabs.appendChild(b);
    });
    show(0);
  }

  /* ---------------- Laboratorio de PWM ---------------- */
  const pwmRange = $("#pwm-range");
  if (pwmRange) {
    const wave = $("#pwm-wave"), avg = $("#pwm-avg");
    const draw = () => {
      const duty = pwmRange.value / 100, HI = 20, LO = 110, P = 100;
      let d = "";
      if (duty <= 0) d = `M0 ${LO} H400`;
      else if (duty >= 1) d = `M0 ${HI} H400`;
      else for (let i = 0; i < 4; i++) {
        const x0 = i * P, w = duty * P;
        d += `M${x0} ${LO} V${HI} H${x0 + w} V${LO} H${x0 + P} `;
      }
      wave.setAttribute("d", d);
      const yAvg = LO - duty * (LO - HI);
      avg.setAttribute("y1", yAvg); avg.setAttribute("y2", yAvg);
      $("#pwm-pct").textContent = Math.round(duty * 100) + "%";
      $("#pwm-volts").textContent = (duty * 7.4).toFixed(1);
    };
    pwmRange.addEventListener("input", draw);
    draw();
  }

  /* ---------------- Simulador ---------------- */
  const canvas = $("#arena");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const joy = $("#sim-joy"), knob = $(".knob", joy);
    let jx = 0, jy = 0, dragging = false, simVisible = false;
    const keys = {};
    let colors = {};
    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      const v = n => cs.getPropertyValue(n).trim();
      colors = { bg: v("--surface-2"), line: v("--line"), ink: v("--ink"), muted: v("--muted"), acc: v("--acc"), surface: v("--surface"), blue: v("--blue") };
    };
    readColors();
    document.addEventListener("themechange", readColors);

    // Joystick
    const travel = () => joy.clientWidth * 0.325;
    const setKnob = (x, y) => { knob.style.transform = `translate(${x * travel()}px, ${-y * travel()}px)`; };
    const fromEvent = e => {
      const b = joy.getBoundingClientRect();
      let x = (e.clientX - b.left - b.width / 2) / travel();
      let y = -(e.clientY - b.top - b.height / 2) / travel();
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      jx = x; jy = y;
    };
    joy.addEventListener("pointerdown", e => { dragging = true; joy.setPointerCapture(e.pointerId); fromEvent(e); });
    joy.addEventListener("pointermove", e => { if (dragging) fromEvent(e); });
    const release = () => { dragging = false; jx = 0; jy = 0; };
    joy.addEventListener("pointerup", release);
    joy.addEventListener("pointercancel", release);

    // Teclado (solo cuando el simulador está a la vista)
    new IntersectionObserver(es => { simVisible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(canvas);
    const KMAP = { w: "u", arrowup: "u", s: "d", arrowdown: "d", a: "l", arrowleft: "l", d: "r", arrowright: "r" };
    addEventListener("keydown", e => {
      const k = KMAP[e.key.toLowerCase()];
      if (k && simVisible) { keys[k] = true; e.preventDefault(); }
    });
    addEventListener("keyup", e => { const k = KMAP[e.key.toLowerCase()]; if (k) keys[k] = false; });

    // Estado del robot
    const robot = { x: W / 2, y: H / 2 + 60, th: 0, l: 0, r: 0 };
    const trail = [];
    canvas.addEventListener("dblclick", () => { Object.assign(robot, { x: W / 2, y: H / 2 + 60, th: 0 }); trail.length = 0; });

    const barFill = (el, v) => {
      el.style.height = Math.abs(v) * 50 + "%";
      el.style.top = v >= 0 ? 50 - v * 50 + "%" : "50%";
    };

    let lastT = performance.now();
    function step(t) {
      const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
      let x = jx, y = jy;
      if (!dragging && (keys.u || keys.d || keys.l || keys.r)) {
        y = (keys.u ? 1 : 0) - (keys.d ? 1 : 0);
        x = ((keys.r ? 1 : 0) - (keys.l ? 1 : 0)) * 0.7;
      }
      setKnob(x, y);
      // misma mezcla que robot.py
      let L = y + x, R = y - x;
      const m = Math.max(Math.abs(L), Math.abs(R), 1); L /= m; R /= m;
      if (Math.hypot(x, y) < 0.06) { L = 0; R = 0; }
      // inercia de las ruedas
      const k = 1 - Math.exp(-dt * 8);
      robot.l += (L - robot.l) * k; robot.r += (R - robot.r) * k;
      barFill($("#sim-l"), robot.l); barFill($("#sim-r"), robot.r);
      $("#sim-lv").textContent = robot.l.toFixed(2); $("#sim-rv").textContent = robot.r.toFixed(2);
      // cinemática diferencial
      const v = (robot.l + robot.r) / 2 * 230, w = (robot.l - robot.r) * 2.4;
      robot.th += w * dt;
      robot.x += Math.sin(robot.th) * v * dt;
      robot.y -= Math.cos(robot.th) * v * dt;
      const M = 70;
      robot.x = Math.max(M, Math.min(W - M, robot.x));
      robot.y = Math.max(M, Math.min(H - M, robot.y));
      if (Math.abs(v) > 5) { trail.push([robot.x, robot.y]); if (trail.length > 260) trail.shift(); }
      draw();
      requestAnimationFrame(step);
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function draw() {
      ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = colors.line; ctx.lineWidth = 1;
      for (let gx = 40; gx < W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 40; gy < H; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
      // rastro
      if (trail.length > 1) {
        ctx.strokeStyle = colors.acc; ctx.globalAlpha = 0.35; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(trail[0][0], trail[0][1]);
        for (const p of trail) ctx.lineTo(p[0], p[1]);
        ctx.stroke(); ctx.globalAlpha = 1;
      }
      // robot
      ctx.save(); ctx.translate(robot.x, robot.y); ctx.rotate(robot.th); ctx.scale(1.4, 1.4);
      const wheel = (wx, wy, sp) => {
        ctx.fillStyle = "#24272e"; roundRect(wx - 9, wy - 17, 18, 34, 5); ctx.fill();
        ctx.fillStyle = colors.acc; ctx.globalAlpha = Math.min(1, Math.abs(sp));
        roundRect(wx - 9, wy - 17, 18, 34, 5); ctx.fill(); ctx.globalAlpha = 1;
      };
      wheel(-38, -26, robot.l); wheel(-38, 26, robot.l); wheel(38, -26, robot.r); wheel(38, 26, robot.r);
      ctx.fillStyle = colors.surface; ctx.strokeStyle = colors.ink; ctx.lineWidth = 2;
      roundRect(-28, -44, 56, 88, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1c2a44"; roundRect(-16, -22, 32, 24, 3); ctx.fill();
      ctx.fillStyle = "#2f9e44"; roundRect(-18, 10, 36, 22, 6); ctx.fill();
      ctx.fillStyle = colors.acc; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(9, -28); ctx.lineTo(-9, -28); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = colors.muted; ctx.font = "600 15px system-ui, sans-serif";
      ctx.fillText("doble clic: volver al centro", 14, H - 14);
    }
    requestAnimationFrame(step);
  }
})();
