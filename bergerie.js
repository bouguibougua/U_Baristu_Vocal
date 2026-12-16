function createBergerie(machine, arrive, depart, interact, selectDrink) {
  const T = THREE;
  const $ = (id) => document.getElementById(id);
  const canvas = $('world'),
    main = $('demonstration');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.038, 160);
  const { clamp, lerp } = T.MathUtils;
  const world = createWorld(T, scene, renderer),
    model = createDispenser(T);
  model.root.position.set(0, 1.161, 0.242);
  scene.add(model.root);
  model.root.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true;
  });
  const visitor = new T.Group();
  scene.add(visitor);
  visitor.add(camera);
  const pos = visitor.position,
    home = 3.97;
  pos.set(0, 1.49, home);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const angle = (value) => Math.atan2(Math.sin(value), Math.cos(value));
  let yaw = 0,
    pitch = -0.087,
    near = false,
    blocked = false,
    zoom = 0,
    drag,
    walkPhase = 0,
    bob = 0;
  let route = [],
    destination,
    focus = 0,
    turnTo = null;
  const keys = new Set(),
    stick = new T.Vector2(),
    pad = $('pad');
  function stopRoute() {
    route = [];
    destination = undefined;
    turnTo = null;
    $('cancelWalk').hidden = true;
    $('actions').hidden = false;
  }
  const places = {
    coffee: { x: 0, z: 2.74, yaw: 0, pitch: -0.025, text: 'Vers la machine' },
    meadow: { x: -2.26, z: -2.73, yaw: 1.04, pitch: -0.21, text: 'Vers les chèvres' },
    plants: { x: 6.98, z: -2.018, yaw: 0.79, pitch: -0.162, text: 'Vers la serre' },
    garden: { x: 5.51, z: 6.41, yaw: -0.584, pitch: -0.226, text: 'Vers le jardin' },
    spring: { x: 4.12, z: 11.44, yaw: 0.058, pitch: -0.24, text: 'Vers la source' },
    home: { x: 0, z: home, yaw: 0, pitch: -0.087, text: 'Retour dans la bergerie' },
  };
  function go(id) {
    if (near) detect(false);
    stopRoute();
    keys.clear();
    resetStick();
    blocked = false;
    const goal = places[id];
    route = walkingPath(pos, goal, world.canStand);
    if (route.length) {
      destination = id;
      $('walkingTo').textContent = goal.text;
      $('cancelWalk').hidden = false;
      $('actions').hidden = true;
    }
  }
  function detect(value) {
    if (near === value) return;
    near = value;
    keys.clear();
    resetStick();
    drag = null;
    if (document.pointerLockElement) document.exitPointerLock();
    main.classList.toggle('near', near);
    $('conversation').hidden = $('back').hidden = !near;
    $('explore').hidden = near;
    if (near) {
      stopRoute();
      arrive();
    } else {
      blocked = true;
      document.activeElement?.blur();
      depart();
    }
  }
  function leave() {
    if (!near) {
      stopRoute();
      return;
    }
    detect(false);
    go('home');
  }
  function reset() {
    stopRoute();
    detect(false);
    keys.clear();
    resetStick();
    pos.set(0, 1.49, home);
    zoom = yaw = 0;
    pitch = -0.087;
    blocked = false;
  }
  $('approach').onclick = () => go('coffee');
  $('trip').onclick = () => go($('trip').dataset.place);
  $('cancelWalk').onclick = stopRoute;
  $('back').onclick = $('leave').onclick = leave;
  function joystick(e) {
    const rect = pad.getBoundingClientRect();
    stick
      .set((e.clientX - rect.left - rect.width / 2) / 34, (e.clientY - rect.top - rect.height / 2) / 34)
      .clampLength(0, 1);
    pad.firstElementChild.style.transform = 'translate(' + stick.x * 28 + 'px,' + stick.y * 28 + 'px)';
    stopRoute();
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    joystick(e);
  };
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) joystick(e);
  };
  function resetStick() {
    stick.set(0, 0);
    pad.firstElementChild.style.transform = 'none';
  }
  pad.onlostpointercapture = resetStick;

  const pick = new T.Raycaster();
  function hit(e) {
    if (pos.z < 0.4 || pos.z > 6.56 || Math.abs(pos.x) > 3.6 || Math.hypot(pos.x, pos.z - 0.93) > 6.4)
      return false;
    pick.setFromCamera(
      new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
      camera,
    );
    return pick.intersectObject(model.root).length > 0;
  }
  function look(y, p) {
    stopRoute();
    yaw = y;
    pitch = clamp(p, -1.493, 1.493);
    if (near && (Math.abs(angle(yaw)) > 0.78 || Math.abs(pitch) > 0.84)) detect(false);
  }
  function toggleMouse() {
    if (document.pointerLockElement) return document.exitPointerLock();
    if (near || !canvas.requestPointerLock) return;
    stopRoute();
    try {
      canvas.requestPointerLock()?.catch(() => {});
    } catch {}
  }
  $('lock').onclick = toggleMouse;
  $('lock').hidden = !canvas.requestPointerLock;
  document.addEventListener('pointerlockchange', () => {
    main.classList.toggle('locked', !!document.pointerLockElement);
    drag = null;
  });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas)
      look(yaw - e.movementX * 0.00235, pitch - e.movementY * 0.00235);
  });
  canvas.onpointerdown = (e) => {
    if (document.pointerLockElement) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
  };
  canvas.onpointermove = (e) => {
    if (document.pointerLockElement) return;
    if (!drag) {
      canvas.style.cursor = hit(e) ? 'pointer' : 'grab';
      return;
    }
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4)
      look(drag.yaw + (dx / Math.min(innerWidth, 1000)) * 3.2, drag.pitch + (dy / innerHeight) * 2.15);
  };
  canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) {
      if (hit(e)) {
        if (!near) go('coffee');
        else if (
          ['veille', 'approche', 'cafe', 'the', 'chocolat', 'modifier', 'lait', 'sucre', 'quantite'].includes(
            machine.mode,
          )
        ) {
          const drink = model.selection(pick);
          if (drink) selectDrink(drink);
        } else if (machine.mode === 'paiement') {
          const p = model.reader.getWorldPosition(new T.Vector3()).project(camera);
          if (
            Math.hypot(((p.x + 1) * innerWidth) / 2 - e.clientX, ((1 - p.y) * innerHeight) / 2 - e.clientY) <
            Math.max(46, innerHeight * 0.09)
          )
            interact('accept');
        } else if (
          machine.mode === 'remerciement' &&
          !machine.retrieved &&
          pick.intersectObject(model.cup).length
        )
          interact('retrieve');
      } else if (!near && e.pointerType === 'mouse') toggleMouse();
    }
    drag = null;
  };
  const names = {
    z: 'up',
    w: 'up',
    s: 'down',
    q: 'left',
    a: 'left',
    d: 'right',
    arrowleft: 'turnLeft',
    arrowright: 'turnRight',
    arrowup: 'higher',
    arrowdown: 'lower',
    shift: 'run',
  };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || $('help').open) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      leave();
      return;
    }
    if (e.target.matches('input,select')) return;
    if (key === 'e' && !near && !e.repeat) {
      go('coffee');
      return;
    }
    if (key === 'v' && !e.repeat) {
      toggleMouse();
      return;
    }
    if (key === 'r' && !e.repeat) {
      look(yaw, 0);
      return;
    }
    if (!names[key]) return;
    e.preventDefault();
    if (e.repeat) return;
    if (near && ['up', 'down', 'left', 'right'].includes(names[key])) {
      if (names[key] === 'up') return;
      detect(false);
    }
    stopRoute();
    keys.add(names[key]);
  });
  window.addEventListener('keyup', (e) => keys.delete(names[e.key.toLowerCase()]));
  window.addEventListener('blur', () => {
    keys.clear();
    resetStick();
    drag = null;
  });
  $('guide').onclick = () => {
    keys.clear();
    stopRoute();
    $('help').showModal();
  };
  $('close').onclick = () => $('help').close();
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran';
    $('full').title = label;
    $('full').setAttribute('aria-label', label);
  });
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75, 1950 / innerWidth));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  function move(dx, dz) {
    // Separate axes allow sliding along the walls.
    const clear = (x, z) =>
      world.canStand(x, z) &&
      !world.animals.some(
        (o) =>
          Math.hypot(x - o.position.x, z - o.position.z) <
          Math.min(0.59 * o.scale.x, Math.hypot(pos.x - o.position.x, pos.z - o.position.z)),
      );
    if (clear(pos.x + dx, pos.z)) pos.x += dx;
    if (clear(pos.x, pos.z + dz)) pos.z += dz;
  }
  function guide(dt) {
    const goal = places[destination],
      waypoint = route[0];
    const x = waypoint.x - pos.x,
      z = waypoint.z - pos.z,
      d = Math.hypot(x, z);
    const step = Math.min(d, dt * (destination === 'coffee' && pos.z > 0 && pos.z < 5 ? 2.76 : 3.88));
    const turn = Math.min(1, dt * 7.8);
    const final = route.length === 1;
    const target = final && (d < 1.46 || destination === 'home') ? goal.yaw : Math.atan2(-x, -z);
    yaw += angle(target - yaw) * turn;
    pitch = lerp(pitch, goal.pitch, turn);
    if (d > 0.00001) {
      pos.x += (x / d) * step;
      pos.z += (z / d) * step;
    }
    if (d <= step + 0.00001) {
      route.shift();
      if (!route.length) {
        stopRoute();
        turnTo = goal;
      }
    }
  }
  function updatePresence() {
    const dist = Math.hypot(pos.x, pos.z - 1),
      facing = Math.abs(angle(yaw - Math.atan2(pos.x, pos.z - 1)));
    if (dist > 2.12 || facing > 0.91 || Math.abs(pos.x) > 0.88) blocked = false;
    if (
      !near &&
      !blocked &&
      (!destination || destination === 'coffee') &&
      pos.z > 1.22 &&
      dist < 1.89 &&
      Math.abs(pos.x) < 0.61 &&
      facing < 0.53 &&
      Math.abs(pitch) < 0.57
    )
      detect(true);
  }
  function walk(dt) {
    if ($('help').open) return;
    const x0 = pos.x,
      z0 = pos.z;
    if (route.length) guide(dt);
    else if (turnTo) {
      const blend = still ? 1 : 1 - Math.exp(-dt * 7);
      yaw += angle(turnTo.yaw - yaw) * blend;
      pitch = lerp(pitch, turnTo.pitch, blend);
      if (Math.abs(angle(turnTo.yaw - yaw)) + Math.abs(pitch - turnTo.pitch) < 0.003) turnTo = null;
    } else {
      const dx = keys.has('turnLeft') - keys.has('turnRight'),
        dy = keys.has('higher') - keys.has('lower');
      if (dx || dy) look(yaw + dx * dt * 1.94, pitch + dy * dt * 1.52);
      if (!near) {
        const right = keys.has('right') - keys.has('left') + stick.x;
        const forward = keys.has('up') - keys.has('down') - stick.y;
        const step = ((keys.has('run') ? 4.04 : 2.39) * dt) / Math.max(1, Math.hypot(right, forward));
        move(
          step * (right * Math.cos(yaw) - forward * Math.sin(yaw)),
          -step * (forward * Math.cos(yaw) + right * Math.sin(yaw)),
        );
      }
    }
    updatePresence();
    if (near) {
      const blend = still ? 1 : 1 - Math.exp(-dt * 6.8);
      pos.x = lerp(pos.x, 0.16, blend);
      pos.z = lerp(pos.z, 2.74, blend);
      if (zoom < 0.95 && !drag) {
        yaw += angle(-yaw) * blend;
        pitch = lerp(pitch, -0.025, blend);
      }
    }
    const distance = Math.hypot(x0 - pos.x, z0 - pos.z);
    walkPhase += distance * 8;
    bob = lerp(bob, distance > 0.001 && !near && !still ? 0.018 : 0, Math.min(1, dt * 9));
    visitor.rotation.y = yaw;
  }
  function desktopView(dt) {
    zoom = lerp(zoom, near ? 1 : 0, still ? 1 : 1 - Math.exp(-dt * 6));
    const a = camera.aspect;
    const portrait = matchMedia(
      '(max-aspect-ratio:9/10),(max-width:640px) and (orientation:portrait)',
    ).matches;
    const openFov = 2 * Math.atan(Math.max(0.594, 0.303 / a));
    const closeH = portrait ? 6.24 : Math.max(2.97, 3.16 / a);
    const closeFov = 2 * Math.atan(closeH / 2 / Math.max(0.92, pos.z - 0.987));
    camera.position.y = 0.045 * zoom + Math.sin(walkPhase) * bob;
    camera.rotation.x = pitch;
    camera.fov = (lerp(openFov, closeFov, zoom) * 180) / Math.PI;
    const frameX = portrait ? 0 : Math.min(closeH * a * 0.206, 1.62);
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      (innerWidth * (frameX - pos.x) * zoom) / closeH / a,
      innerHeight * (portrait ? 0.254 : 0.113) * zoom,
      innerWidth,
      innerHeight,
    );
  }
  let locationName;
  function hints() {
    const outside = pos.z < 0 || pos.z > 6.6 || Math.abs(pos.x) > 3.65;
    main.classList.toggle('outside', outside);
    const place = !outside
      ? 'Bergerie corse'
      : pos.x > 3.32 && pos.x < 10.35 && pos.z < -0.14 && pos.z > -9.4
        ? 'La serre'
        : pos.z > 6.6
          ? 'La cour'
          : pos.x > 4
            ? 'Le jardin'
            : 'Le pâturage';
    if (locationName !== place) {
      locationName = place;
      $('location').textContent = place;
      const next = !outside
        ? 'meadow'
        : place === 'La serre'
          ? 'garden'
          : place === 'Le pâturage'
            ? 'plants'
            : place === 'Le jardin'
              ? 'spring'
              : 'meadow';
      $('trip').dataset.place = next;
      $('tripText').textContent = outside
        ? { meadow: 'Les chèvres', plants: 'La serre', garden: 'Le jardin', spring: 'La source' }[next]
        : 'Sortir';
      $('approachText').textContent = outside ? 'U Baristu' : 'Commander';
      $('sensor').hidden = outside;
    }
    let nearest = null,
      dist = 3.25;
    if (outside && !route.length) {
      for (const stop of world.stops) {
        const dx = pos.x - stop.x,
          dz = pos.z - stop.z,
          d = Math.hypot(dx, dz);
        if (d < dist && Math.abs(angle(yaw - Math.atan2(dx, dz))) < 0.98) {
          nearest = stop;
          dist = d;
        }
      }
    }
    if (focus !== nearest) {
      focus = nearest;
      $('info').hidden = !nearest;
      if (nearest) {
        $('itemName').textContent = nearest.text;
        $('itemDetail').textContent = nearest.detail;
      }
    }
  }
  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(0.09, (now - prev) / 1000),
      t = now * 0.001;
    prev = now;
    walk(dt);
    desktopView(dt);
    hints();
    model.update(
      t,
      machine.mode,
      main.dataset.audio,
      machine.retrieved,
      machine.orders[machine.servedCount],
      machine.mode === 'paiement' ? machine.price() : null,
    );
    world.update(t);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
  return { leave, reset };
}
