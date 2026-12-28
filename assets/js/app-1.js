(function(){
  const root = document.documentElement;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  const isMobile = window.matchMedia("(max-width: 768px)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // ---------- Countdown to New Year ----------
  function getNextNewYear(){
    const now = new Date();
    return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
  }
  const targetDate = getNextNewYear();
  const dEl = document.getElementById("cd-days");
  const hEl = document.getElementById("cd-hours");
  const mEl = document.getElementById("cd-mins");
  const sEl = document.getElementById("cd-secs");
  const pad = n => String(n).padStart(2, "0");

  let countdownTimer = null;
  function tickCountdown(){
    const diff = Math.max(0, targetDate - new Date());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    if(dEl) dEl.textContent = String(days);
    if(hEl) hEl.textContent = pad(hours);
    if(mEl) mEl.textContent = pad(mins);
    if(sEl) sEl.textContent = pad(secs);
  }
  tickCountdown();
  countdownTimer = setInterval(tickCountdown, 1000);

  // ---------- Three.js background scene ----------
  const canvas3d = document.getElementById("bg-3d");
  let sceneReady = false;
  let threeCleanup = null;

  function loadScript(src){
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if(existing){
        if(window.THREE) return resolve();
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function loadScene(){
    if(!canvas3d || reduceMotion || saveData) return;
    try{
      if(!window.THREE){
        await loadScript("./assets/js/three.bundle.js");
      }
      initScene();
    }catch(_err){
      // Fallback silently to CSS background if Three.js fails to load
    }
  }

  function initScene(){
    if(sceneReady || !window.THREE || !canvas3d) return;
    const THREE = window.THREE;
    sceneReady = true;

    const renderer = new THREE.WebGLRenderer({ canvas: canvas3d, antialias: !isMobile, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090512, isMobile ? 0.022 : 0.018);

    const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 160);
    camera.position.set(0, 1.4, isMobile ? 18.5 : 16);

    const ambient = new THREE.AmbientLight(0xffd7ea, 1.05);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0xff5b99, 3.2, 60);
    keyLight.position.set(7, 8, 11);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x88b4ff, 2.5, 65);
    rimLight.position.set(-9, -4, 9);
    scene.add(rimLight);

    const goldLight = new THREE.PointLight(0xffdf9e, 1.8, 50);
    goldLight.position.set(0, 10, -8);
    scene.add(goldLight);

    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0.55);
    heartShape.bezierCurveTo(0, 1.15, -0.95, 1.55, -1.5, 0.9);
    heartShape.bezierCurveTo(-2.15, 0.15, -1.35, -0.95, 0, -2.05);
    heartShape.bezierCurveTo(1.35, -0.95, 2.15, 0.15, 1.5, 0.9);
    heartShape.bezierCurveTo(0.95, 1.55, 0, 1.15, 0, 0.55);

    const extrudeGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSegments: isMobile ? 3 : 6,
      steps: 1,
      bevelSize: 0.16,
      bevelThickness: 0.16
    });
    extrudeGeo.center();

    const heroMat = new THREE.MeshPhysicalMaterial({
      color: 0xff4d8d,
      emissive: 0x560b2b,
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.12
    });
    const heroHeart = new THREE.Mesh(extrudeGeo, heroMat);
    heroHeart.scale.setScalar(isMobile ? 0.95 : 1.15);
    heroHeart.position.set(0, 0.4, -2.5);
    scene.add(heroHeart);

    const ringGeo = new THREE.TorusGeometry(4.4, 0.03, 16, isMobile ? 96 : 160);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.42 });
    const haloRing = new THREE.Mesh(ringGeo, ringMat);
    haloRing.rotation.x = Math.PI * 0.36;
    haloRing.position.copy(heroHeart.position);
    scene.add(haloRing);

    const ringGeo2 = new THREE.TorusGeometry(6.2, 0.02, 12, isMobile ? 96 : 160);
    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xff8ec2, transparent: true, opacity: 0.26 });
    const haloRing2 = new THREE.Mesh(ringGeo2, ringMat2);
    haloRing2.rotation.x = -Math.PI * 0.28;
    haloRing2.rotation.y = Math.PI * 0.22;
    haloRing2.position.copy(heroHeart.position);
    scene.add(haloRing2);

    const starCount = isMobile ? 850 : 1800;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const palette = [new THREE.Color(0xffffff), new THREE.Color(0xff9bc9), new THREE.Color(0xffe09d), new THREE.Color(0x9ec5ff)];
    for(let i = 0; i < starCount; i++){
      const i3 = i * 3;
      const radius = 14 + Math.random() * 48;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      starPositions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i3 + 1] = radius * Math.cos(phi);
      starPositions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      const col = palette[i % palette.length];
      starColors[i3] = col.r;
      starColors[i3 + 1] = col.g;
      starColors[i3 + 2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: isMobile ? 0.24 : 0.21,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const miniHearts = [];
    const miniCount = isMobile ? 14 : 30;
    const miniMats = [
      new THREE.MeshStandardMaterial({ color: 0xff6ba4, emissive: 0x3b091e, roughness: 0.3, metalness: 0.2 }),
      new THREE.MeshStandardMaterial({ color: 0xffd584, emissive: 0x3b2606, roughness: 0.28, metalness: 0.45 }),
      new THREE.MeshStandardMaterial({ color: 0xc59bff, emissive: 0x241047, roughness: 0.35, metalness: 0.25 })
    ];
    for(let i = 0; i < miniCount; i++){
      const m = new THREE.Mesh(extrudeGeo, miniMats[i % miniMats.length]);
      const angle = (i / miniCount) * Math.PI * 2;
      const rad = 5.2 + (i % 4) * 2.1;
      m.userData = {
        angle,
        rad,
        yBase: (Math.random() - 0.5) * 9,
        speed: (0.14 + Math.random() * 0.22) * (i % 2 === 0 ? 1 : -1),
        scale: 0.16 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2
      };
      m.scale.setScalar(m.userData.scale);
      scene.add(m);
      miniHearts.push(m);
    }

    const sparks = [];
    const sparkGeo = new THREE.SphereGeometry(0.11, 8, 8);
    function launchFirework(originX = (Math.random() - 0.5) * 14, originY = 2 + Math.random() * 6, originZ = -4 - Math.random() * 8){
      const burstColor = palette[Math.floor(Math.random() * palette.length)];
      const count = isMobile ? 16 : 28;
      for(let i = 0; i < count; i++){
        const mat = new THREE.MeshBasicMaterial({ color: burstColor, transparent: true, opacity: 1 });
        const mesh = new THREE.Mesh(sparkGeo, mat);
        mesh.position.set(originX, originY, originZ);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() * 2) - 1);
        const speed = 0.08 + Math.random() * 0.18;
        mesh.userData = {
          vx: Math.sin(phi) * Math.cos(theta) * speed,
          vy: Math.cos(phi) * speed + 0.03,
          vz: Math.sin(phi) * Math.sin(theta) * speed,
          life: 1
        };
        scene.add(mesh);
        sparks.push(mesh);
      }
    }
    for(let i = 0; i < 3; i++) setTimeout(() => launchFirework(), i * 550);
    const fireworkTimer = setInterval(() => {
      if(!document.hidden) launchFirework();
    }, isMobile ? 3600 : 2400);

    let pointerX = 0, pointerY = 0;
    const onPointerMove = (e) => {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    let rafId = null;
    const clock = new THREE.Clock();
    function animate(){
      rafId = requestAnimationFrame(animate);
      if(document.hidden) return;
      const t = clock.getElapsedTime();

      const pulse = 1 + Math.sin(t * 3.1) * 0.06;
      const baseScale = isMobile ? 0.95 : 1.15;
      heroHeart.scale.setScalar(baseScale * pulse);
      heroHeart.rotation.y = Math.sin(t * 0.55) * 0.45 + pointerX * 0.35;
      heroHeart.rotation.x = Math.sin(t * 0.8) * 0.08 - pointerY * 0.2;

      haloRing.rotation.z = t * 0.22;
      haloRing2.rotation.z = -t * 0.16;
      stars.rotation.y = t * 0.025;
      stars.rotation.x = Math.sin(t * 0.04) * 0.08;

      for(let i = 0; i < miniHearts.length; i++){
        const h = miniHearts[i];
        const d = h.userData;
        const a = d.angle + t * d.speed;
        h.position.set(
          Math.cos(a) * d.rad,
          d.yBase + Math.sin(t * 1.4 + d.phase) * 0.9,
          -2.5 + Math.sin(a) * d.rad * 0.65
        );
        h.rotation.y = -a;
        h.rotation.z = Math.sin(t + d.phase) * 0.25;
      }

      for(let i = sparks.length - 1; i >= 0; i--){
        const sp = sparks[i];
        const d = sp.userData;
        sp.position.x += d.vx;
        sp.position.y += d.vy;
        sp.position.z += d.vz;
        d.vy -= 0.0022;
        d.life -= 0.018;
        sp.material.opacity = Math.max(0, d.life);
        sp.scale.setScalar(Math.max(0.01, d.life));
        if(d.life <= 0){
          scene.remove(sp);
          sp.material.dispose();
          sparks.splice(i, 1);
        }
      }

      const camTargetX = pointerX * 1.6;
      const camTargetY = 1.4 - pointerY * 1.1;
      camera.position.x += (camTargetX - camera.position.x) * 0.04;
      camera.position.y += (camTargetY - camera.position.y) * 0.04;
      camera.lookAt(0, 0.2, -2.5);

      renderer.render(scene, camera);
    }
    animate();

    threeCleanup = () => {
      cancelAnimationFrame(rafId);
      clearInterval(fireworkTimer);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      extrudeGeo.dispose();
      ringGeo.dispose();
      ringGeo2.dispose();
      starGeo.dispose();
      sparkGeo.dispose();
      renderer.dispose();
    };
  }

  if("requestIdleCallback" in window){
    requestIdleCallback(() => loadScene(), { timeout: 1400 });
  }else{
    setTimeout(loadScene, 350);
  }

  // ---------- Touch / click floating hearts ----------
  const heartLayer = document.getElementById("heart-layer");
  const heartColors = ["#ff4d8d", "#ff85b3", "#ffd166", "#c77dff", "#ff6b6b"];
  let aliveHearts = 0;
  const maxHearts = isMobile ? 22 : 42;

  function spawnHearts(x, y, count = 6){
    if(!heartLayer || reduceMotion) return;
    for(let i = 0; i < count; i++){
      if(aliveHearts >= maxHearts) break;
      aliveHearts++;
      const el = document.createElement("div");
      el.className = "floating-heart";
      const size = 14 + Math.random() * 18;
      const color = heartColors[Math.floor(Math.random() * heartColors.length)];
      const dx = (Math.random() - 0.5) * 150;
      const dy = -(70 + Math.random() * 150);
      const rot = (Math.random() - 0.5) * 70;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.setProperty("--dx", `${dx}px`);
      el.style.setProperty("--dy", `${dy}px`);
      el.style.setProperty("--rot", `${rot}deg`);
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="${color}"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
      heartLayer.appendChild(el);
      setTimeout(() => {
        el.remove();
        aliveHearts = Math.max(0, aliveHearts - 1);
      }, 1450);
    }
  }

  document.addEventListener("pointerdown", (e) => {
    if(e.target.closest("button, .music-bar, .modal-card")) return;
    spawnHearts(e.clientX, e.clientY, isMobile ? 3 : 5);
  }, { passive: true });

  // ---------- Book Flipping Engine ----------
  const book = document.getElementById("book");
  const sheets = Array.from(document.querySelectorAll(".sheet"));
  const totalSheets = sheets.length;
  const pageIndicator = document.getElementById("page-indicator");
  const prevBtn = document.getElementById("prev-page");
  const nextBtn = document.getElementById("next-page");
  const coverBtn = document.getElementById("back-to-cover");

  let current = 0;
  let flipping = false;
  let activeAnimId = null;
  let activeFallbackTimer = null;

  function syncZIndex(){
    sheets.forEach((sheet, idx) => {
      const isFlipped = sheet.classList.contains("flipped");
      if(isFlipped){
        sheet.style.zIndex = String(10 + idx);
      }else{
        sheet.style.zIndex = String(100 + (totalSheets - idx));
      }
    });
  }

  function updateControls(){
    if(pageIndicator){
      pageIndicator.textContent = `صفحة ${current} / ${totalSheets}`;
    }
    if(prevBtn) prevBtn.disabled = flipping || current <= 0;
    if(nextBtn) nextBtn.disabled = flipping;
    if(coverBtn) coverBtn.disabled = flipping || current === 0;
  }

  function setSheetAngle(sheet, deg){
    sheet.style.transform = `rotateY(${deg}deg)`;
    if(deg <= -90){
      sheet.classList.add("flipped");
    }else{
      sheet.classList.remove("flipped");
    }
    syncZIndex();
  }

  function cancelActiveSheetAnim(){
    if(activeAnimId !== null){
      cancelAnimationFrame(activeAnimId);
      activeAnimId = null;
    }
    if(activeFallbackTimer !== null){
      clearTimeout(activeFallbackTimer);
      activeFallbackTimer = null;
    }
  }

  function animateSheet(sheet, fromDeg, toDeg, onComplete){
    cancelActiveSheetAnim();
    flipping = true;
    updateControls();

    const dur = reduceMotion ? 120 : (isMobile ? 540 : 720);
    const start = performance.now();
    let done = false;

    const finish = () => {
      if(done) return;
      done = true;
      cancelActiveSheetAnim();
      setSheetAngle(sheet, toDeg);
      sheet.style.transform = "";
      flipping = false;
      updateControls();
      if(typeof onComplete === "function") onComplete();
    };

    activeFallbackTimer = setTimeout(finish, dur + 400);

    function step(now){
      if(done) return;
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const deg = fromDeg + (toDeg - fromDeg) * eased;
      setSheetAngle(sheet, deg);
      if(p < 1){
        activeAnimId = requestAnimationFrame(step);
      }else{
        finish();
      }
    }
    activeAnimId = requestAnimationFrame(step);
  }

  function nextPage(){
    if(flipping) return;
    if(current >= totalSheets){
      sheets.forEach((s) => {
        s.classList.remove("flipped");
        s.style.transform = "";
      });
      current = 0;
      syncZIndex();
      updateControls();
      return;
    }
    const sheet = sheets[current];
    const targetIdx = current + 1;
    animateSheet(sheet, 0, -180, () => {
      current = targetIdx;
      updateControls();
    });
  }

  function prevPage(){
    if(flipping || current <= 0) return;
    const targetIdx = current - 1;
    const sheet = sheets[targetIdx];
    animateSheet(sheet, -180, 0, () => {
      current = targetIdx;
      updateControls();
    });
  }

  function backToCover(){
    if(flipping || current === 0) return;
    cancelActiveSheetAnim();
    sheets.forEach((s) => {
      s.classList.remove("flipped");
      s.style.transform = "";
    });
    current = 0;
    flipping = false;
    syncZIndex();
    updateControls();
  }

  syncZIndex();
  updateControls();

  if(nextBtn) nextBtn.addEventListener("click", nextPage);
  if(prevBtn) prevBtn.addEventListener("click", prevPage);
  if(coverBtn) coverBtn.addEventListener("click", backToCover);

  // Drag / swipe to flip
  let dragging = false;
  let dragStartX = 0;
  let dragSheet = null;
  let dragDir = 0;
  let dragAngle = 0;

  function startDrag(clientX, target){
    if(flipping) return;
    if(target && target.closest("button, a, iframe, .photo-frame")) return;
    const rect = book.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    if(relX > 0.46 && current < totalSheets){
      dragDir = 1;
      dragSheet = sheets[current];
    }else if(relX <= 0.46 && current > 0){
      dragDir = -1;
      dragSheet = sheets[current - 1];
    }else{
      return;
    }
    dragging = true;
    dragStartX = clientX;
    dragAngle = dragDir === 1 ? 0 : -180;
    book.classList.add("dragging");
  }

  function moveDrag(clientX){
    if(!dragging || !dragSheet) return;
    const width = book.getBoundingClientRect().width || 360;
    const dx = clientX - dragStartX;
    if(dragDir === 1){
      dragAngle = Math.max(-180, Math.min(0, (dx / width) * 180));
    }else{
      dragAngle = Math.max(-180, Math.min(0, -180 + (dx / width) * 180));
    }
    setSheetAngle(dragSheet, dragAngle);
  }

  function endDrag(clientX){
    if(!dragging || !dragSheet) return;
    dragging = false;
    book.classList.remove("dragging");
    const dx = clientX - dragStartX;
    const sheet = dragSheet;
    const dir = dragDir;
    const curAngle = dragAngle;
    dragSheet = null;
    dragDir = 0;

    if(dir === 1){
      if(dx < -45 || curAngle < -75){
        const targetIdx = current + 1;
        animateSheet(sheet, curAngle, -180, () => {
          current = targetIdx;
          updateControls();
        });
      }else{
        animateSheet(sheet, curAngle, 0);
      }
    }else{
      if(dx > 45 || curAngle > -105){
        const targetIdx = current - 1;
        animateSheet(sheet, curAngle, 0, () => {
          current = targetIdx;
          updateControls();
        });
      }else{
        animateSheet(sheet, curAngle, -180);
      }
    }
  }

  if(book){
    book.addEventListener("pointerdown", (e) => {
      if(e.pointerType === "mouse" && e.button !== 0) return;
      startDrag(e.clientX, e.target);
    });
    window.addEventListener("pointermove", (e) => moveDrag(e.clientX), { passive: true });
    window.addEventListener("pointerup", (e) => endDrag(e.clientX));
    window.addEventListener("pointercancel", (e) => endDrag(e.clientX));

    book.addEventListener("click", (e) => {
      if(e.target.closest("button, a, iframe, .photo-frame")) return;
      if(Math.abs(dragStartX - e.clientX) > 10) return;
      const rect = book.getBoundingClientRect();
      const rel = (e.clientX - rect.left) / rect.width;
      if(rel > 0.5) nextPage();
      else prevPage();
    });
  }

  document.addEventListener("keydown", (e) => {
    if(document.querySelector(".modal.open")) return;
    if(e.key === "ArrowLeft") nextPage();
    if(e.key === "ArrowRight") prevPage();
  });

  // ---------- Messages Modal ----------
  const messages = [
    { title: "رسالة إلى لين", body: "في بداية هذا العام الجديد، أتمنى لكِ أيامًا تشبه نقاء قلبكِ، وضحكات لا تنطفئ، وأحلامًا تتحقق واحدة تلو الأخرى." },
    { title: "امتنان صادق", body: "وجودكِ في حياتي يضيف معنى مختلفًا لكل تفصيل صغير؛ شكرًا لكل لحظة دفء ولكل كلمة طيبة." },
    { title: "دعوة للمستقبل", body: "فلتكن هذه السنة مليئة بالطمأنينة، والنجاح، واللحظات التي تستحق أن تُحفظ في الذاكرة إلى الأبد." }
  ];
  const msgModal = document.getElementById("msg-modal");
  const msgTitle = document.getElementById("msg-title");
  const msgBody = document.getElementById("msg-body");
  let msgIdx = 0;

  function renderMsg(){
    const item = messages[msgIdx % messages.length];
    if(msgTitle) msgTitle.textContent = item.title;
    if(msgBody) msgBody.textContent = item.body;
  }

  const openMsgBtn = document.getElementById("open-messages");
  if(openMsgBtn && msgModal){
    openMsgBtn.addEventListener("click", () => {
      renderMsg();
      msgModal.classList.add("open");
      msgModal.setAttribute("aria-hidden", "false");
    });
  }
  const nextMsgBtn = document.getElementById("next-msg");
  if(nextMsgBtn){
    nextMsgBtn.addEventListener("click", () => {
      msgIdx = (msgIdx + 1) % messages.length;
      renderMsg();
    });
  }

  // ---------- Heartbeat Counter Modal ----------
  const hbModal = document.getElementById("heartbeat-modal");
  const hbValue = document.getElementById("hb-value");
  const hbStart = new Date(2025, 0, 1, 0, 0, 0).getTime();
  const bpm = 74;
  let hbTimer = null;

  function updateHeartbeat(){
    if(!hbValue) return;
    const elapsedMins = Math.max(0, (Date.now() - hbStart) / 60000);
    const beats = Math.floor(elapsedMins * bpm);
    hbValue.textContent = beats.toLocaleString("ar-EG");
  }

  const openHbBtn = document.getElementById("open-heartbeat");
  if(openHbBtn && hbModal){
    openHbBtn.addEventListener("click", () => {
      updateHeartbeat();
      hbModal.classList.add("open");
      hbModal.setAttribute("aria-hidden", "false");
      clearInterval(hbTimer);
      hbTimer = setInterval(updateHeartbeat, 1000);
    });
  }

  // ---------- Lightbox Modal ----------
  const lbModal = document.getElementById("lightbox-modal");
  const lbImg = document.getElementById("lightbox-img");
  const lbCaption = document.getElementById("lightbox-caption");

  document.querySelectorAll(".photo-frame").forEach((frame) => {
    frame.addEventListener("click", (e) => {
      e.stopPropagation();
      const img = frame.querySelector("img");
      const cap = frame.querySelector(".caption");
      if(!img || !lbModal || !lbImg) return;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || "";
      if(lbCaption) lbCaption.textContent = cap ? cap.textContent : "";
      lbModal.classList.add("open");
      lbModal.setAttribute("aria-hidden", "false");
    });
  });

  // ---------- Envelope / Letter Modal ----------
  const pages = [
    { title: "إهداء إلى لين", text: "كل عام وأنتِ الأقرب إلى النور، وإلى كل ما هو جميل ومشرق في هذه الحياة." },
    { title: "ذكرى لا تُنسى", text: "بعض الأشخاص يمرّون، وبعضهم يترك أثرًا يبقى كالموسيقى الهادئة في أقصى القلب." },
    { title: "أمنية العام الجديد", text: "أتمنى أن يحمل لكِ هذا العام راحة بال دائمة، وتوفيقًا يليق بجمال حضوركِ." }
  ];
  const letterModal = document.getElementById("letter-modal");
  const letterTitle = document.getElementById("letter-title");
  const letterBody = document.getElementById("letter-body");
  const letterCounter = document.getElementById("letter-counter");
  let letterIdx = 0;

  function updateLetter(){
    const p = pages[letterIdx];
    if(letterTitle) letterTitle.textContent = p.title;
    if(letterBody) letterBody.textContent = p.text;
    if(letterCounter) letterCounter.textContent = `${letterIdx + 1} / ${pages.length}`;
  }

  const openLetterBtn = document.getElementById("open-letter");
  if(openLetterBtn && letterModal){
    openLetterBtn.addEventListener("click", () => {
      letterIdx = 0;
      updateLetter();
      letterModal.classList.add("open");
      letterModal.setAttribute("aria-hidden", "false");
    });
  }
  const prevLetterBtn = document.getElementById("prev-letter");
  const nextLetterBtn = document.getElementById("next-letter");
  if(prevLetterBtn){
    prevLetterBtn.addEventListener("click", () => {
      letterIdx = (letterIdx - 1 + pages.length) % pages.length;
      updateLetter();
    });
  }
  if(nextLetterBtn){
    nextLetterBtn.addEventListener("click", () => {
      letterIdx = (letterIdx + 1) % pages.length;
      updateLetter();
    });
  }

  // Close modals
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const modal = btn.closest(".modal");
      if(modal){
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
      }
      if(modal === hbModal){
        clearInterval(hbTimer);
        hbTimer = null;
      }
    });
  });

  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if(e.target === modal){
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        if(modal === hbModal){
          clearInterval(hbTimer);
          hbTimer = null;
        }
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if(e.key === "Escape"){
      document.querySelectorAll(".modal.open").forEach((m) => {
        m.classList.remove("open");
        m.setAttribute("aria-hidden", "true");
      });
      clearInterval(hbTimer);
      hbTimer = null;
    }
  });

  // ---------- Local Audio Player ----------
  const tracks = [
    { title: "لحن البداية — إهداء إلى لين", src: "./audio/track1.mp3" },
    { title: "ليلة رأس السنة", src: "./audio/track2.mp3" },
    { title: "همسات الشتاء", src: "./audio/track3.mp3" }
  ];
  const audio = new Audio();
  audio.preload = "metadata";
  let trackIdx = 0;
  let isPlaying = false;

  const playBtn = document.getElementById("play-btn");
  const prevTrackBtn = document.getElementById("prev-track");
  const nextTrackBtn = document.getElementById("next-track");
  const trackTitle = document.getElementById("track-title");
  const nowState = document.getElementById("now-state");
  const seekBar = document.getElementById("seek-bar");
  const curTimeEl = document.getElementById("cur-time");
  const durTimeEl = document.getElementById("dur-time");

  function fmtTime(sec){
    if(!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${pad(s)}`;
  }

  function loadTrack(idx, autoplay = false){
    trackIdx = (idx + tracks.length) % tracks.length;
    const t = tracks[trackIdx];
    audio.src = t.src;
    if(trackTitle) trackTitle.textContent = t.title;
    if(nowState) nowState.textContent = "جاهز للتشغيل";
    if(seekBar) seekBar.value = 0;
    if(curTimeEl) curTimeEl.textContent = "0:00";
    if(durTimeEl) durTimeEl.textContent = "0:00";
    if(autoplay){
      audio.play().then(() => {
        isPlaying = true;
        if(playBtn) playBtn.textContent = "❚❚";
        if(nowState) nowState.textContent = "يعمل الآن";
      }).catch(() => {
        isPlaying = false;
        if(playBtn) playBtn.textContent = "▶";
        if(nowState) nowState.textContent = "أضف ملفات MP3 في مجلد audio/";
      });
    }
  }
  loadTrack(0, false);

  if(playBtn){
    playBtn.addEventListener("click", () => {
      if(!isPlaying){
        audio.play().then(() => {
          isPlaying = true;
          playBtn.textContent = "❚❚";
          if(nowState) nowState.textContent = "يعمل الآن";
        }).catch(() => {
          if(nowState) nowState.textContent = "أضف ملفات MP3 في مجلد audio/";
        });
      }else{
        audio.pause();
        isPlaying = false;
        playBtn.textContent = "▶";
        if(nowState) nowState.textContent = "متوقف مؤقتًا";
      }
    });
  }
  if(prevTrackBtn) prevTrackBtn.addEventListener("click", () => loadTrack(trackIdx - 1, isPlaying));
  if(nextTrackBtn) nextTrackBtn.addEventListener("click", () => loadTrack(trackIdx + 1, isPlaying));

  audio.addEventListener("loadedmetadata", () => {
    if(durTimeEl) durTimeEl.textContent = fmtTime(audio.duration);
  });
  audio.addEventListener("timeupdate", () => {
    if(curTimeEl) curTimeEl.textContent = fmtTime(audio.currentTime);
    if(seekBar && audio.duration){
      seekBar.value = String((audio.currentTime / audio.duration) * 100);
    }
  });
  audio.addEventListener("ended", () => loadTrack(trackIdx + 1, true));
  audio.addEventListener("error", () => {
    isPlaying = false;
    if(playBtn) playBtn.textContent = "▶";
    if(nowState) nowState.textContent = "ملف الصوت غير موجود محليًا";
  });

  if(seekBar){
    seekBar.addEventListener("input", () => {
      if(audio.duration){
        audio.currentTime = (Number(seekBar.value) / 100) * audio.duration;
      }
    });
  }

  window.addEventListener("beforeunload", () => {
    clearInterval(countdownTimer);
    clearInterval(hbTimer);
    if(typeof threeCleanup === "function") threeCleanup();
    audio.pause();
  });
})();

// === TERMUX_MOBILE_NAV_FIX ===
(() => {
  const bookEl = document.querySelector('[data-book], .book, #book');
  const prevBtn = document.querySelector('[data-prev], .btn-prev, #prevPage, [aria-label*="prev" i], [aria-label*="back" i]');
  const nextBtn = document.querySelector('[data-next], .btn-next, #nextPage, [aria-label*="next" i]');

  [prevBtn, nextBtn].forEach((btn) => {
    if (!btn) return;
    btn.style.touchAction = 'manipulation';
    btn.style.position = btn.style.position || 'relative';
    btn.style.zIndex = '99';
    btn.style.pointerEvents = 'auto';
  });

  if (bookEl) bookEl.style.touchAction = 'pan-y';

  function safeFlip(flipFn, durationMs = 650) {
    if (window.__flipLock) return;
    window.__flipLock = true;
    const release = () => { window.__flipLock = false; clearTimeout(timer); };
    const timer = setTimeout(release, durationMs + 300);
    try {
      const res = flipFn?.();
      if (res && typeof res.finally === 'function') res.finally(release);
      else setTimeout(release, durationMs);
    } catch (_) { release(); }
  }

  function bindBtn(btn, dir) {
    if (!btn || btn.dataset.termuxBound) return;
    btn.dataset.termuxBound = '1';
    let last = 0;
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const now = Date.now();
      if (now - last < 250) return;
      last = now;
      safeFlip(() => {
        if (typeof window.turnPage === 'function') return window.turnPage(dir);
        bookEl?.dispatchEvent(new CustomEvent('book:turn', { detail: { dir } }));
      });
    }, { passive: false });
  }

  bindBtn(prevBtn, -1);
  bindBtn(nextBtn, 1);

  if (bookEl && !bookEl.dataset.termuxSwipeBound) {
    bookEl.dataset.termuxSwipeBound = '1';
    let startX = 0, startY = 0, activeId = null;
    bookEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a, [role="button"], input, textarea, select')) return;
      activeId = e.pointerId; startX = e.clientX; startY = e.clientY;
    }, { passive: true });
    bookEl.addEventListener('pointerup', (e) => {
      if (e.pointerId !== activeId) return;
      activeId = null;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        safeFlip(() => {
          const dir = dx < 0 ? 1 : -1;
          if (typeof window.turnPage === 'function') return window.turnPage(dir);
          bookEl.dispatchEvent(new CustomEvent('book:turn', { detail: { dir } }));
        });
      }
    }, { passive: true });
  }

  const onResize = () => {
    const renderer = window.__threeRenderer, camera = window.__threeCamera;
    if (!renderer || !camera) return;
    const w = bookEl?.clientWidth || window.innerWidth;
    const h = bookEl?.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    if (camera.isPerspectiveCamera) {
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
    }
  };
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(onResize, 200), { passive: true });
})();
