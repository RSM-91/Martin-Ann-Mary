(() => {
  'use strict';

  const layer = document.getElementById('petal-layer');
  if (!layer) {
    console.error('[petal-animation] Missing #petal-layer container.');
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const assetFiles = [
    'pink-petal.png',
    'pink-petal-2.png',
    'pink-petal-3.png',
    'white-petal.png',
    'white-petal-2.png',
    'white-petal-3.png'
  ];
  const assetUrls = assetFiles.map(file => new URL(`assets/petals/${file}`, document.baseURI).href);
  const pendingTimers = new Set();
  const landedPetals = [];
  let assets = [];
  let profile = profileForWidth(window.innerWidth);
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  let startedAt = 0;
  let activePetals = 0;
  let fallenBeforePile = 0;
  let pileStarted = false;
  let isStarted = false;
  let isDisposed = false;

  function profileForWidth(width) {
    if (width < 640) {
      return {
        initialCount: 15,
        maxActive: 20,
        pileLimit: 16,
        minSize: 19,
        maxSize: 42,
        minDuration: 10,
        maxDuration: 17,
        earlyInterval: [1150, 1650],
        middleInterval: [2000, 2800],
        lateInterval: [6500, 10000]
      };
    }
    if (width < 1024) {
      return {
        initialCount: 17,
        maxActive: 28,
        pileLimit: 22,
        minSize: 24,
        maxSize: 52,
        minDuration: 9,
        maxDuration: 15,
        earlyInterval: [750, 1200],
        middleInterval: [1450, 2200],
        lateInterval: [5000, 8000]
      };
    }
    return {
      initialCount: 20,
      maxActive: 36,
      pileLimit: 28,
      minSize: 30,
      maxSize: 64,
      minDuration: 8,
      maxDuration: 14,
      earlyInterval: [520, 850],
      middleInterval: [1050, 1700],
      lateInterval: [3800, 6200]
    };
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function schedule(callback, delay) {
    const timer = window.setTimeout(() => {
      pendingTimers.delete(timer);
      callback();
    }, delay);
    pendingTimers.add(timer);
    return timer;
  }

  function loadAsset(url) {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve({ src: url, width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => {
        console.error(`[petal-animation] Could not load petal asset: ${url}`);
        resolve(null);
      };
      image.src = url;
    });
  }

  function currentProfile() {
    return profileForWidth(viewportWidth);
  }

  function updateViewport() {
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    profile = currentProfile();
    while (landedPetals.length > profile.pileLimit) landedPetals.shift().remove();
  }

  function setPetalStyle(petal, name, value) {
    petal.style.setProperty(name, value);
  }

  function addToPile(asset) {
    const size = randomBetween(profile.minSize * .45, profile.maxSize * .7);
    const image = document.createElement('img');
    const columns = Math.max(3, Math.floor(viewportWidth / 95));
    const level = Math.floor(landedPetals.length / columns);
    image.className = 'rose-petal--landed';
    image.src = asset.src;
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    image.draggable = false;
    image.style.width = `${size}px`;
    image.style.left = `${randomBetween(0, Math.max(0, viewportWidth - size))}px`;
    image.style.bottom = `${Math.min(68, level * 5 + randomBetween(0, 5))}px`;
    image.style.opacity = String(randomBetween(.48, .72));
    image.style.transform = `rotate(${randomBetween(-165, 165)}deg)`;
    layer.appendChild(image);
    landedPetals.push(image);
    if (landedPetals.length > profile.pileLimit) landedPetals.shift().remove();
  }

  function spawnPetal(startInViewport) {
    if (!assets.length || activePetals >= profile.maxActive || reducedMotion.matches || isDisposed) return;

    const asset = assets[Math.floor(Math.random() * assets.length)];
    const size = randomBetween(profile.minSize, profile.maxSize);
    const startX = randomBetween(-size * .25, Math.max(-size * .25, viewportWidth - size * .5));
    const startY = startInViewport
      ? randomBetween(viewportHeight * .04, viewportHeight * .76)
      : -size - randomBetween(8, Math.min(180, viewportHeight * .28));
    const drift = randomBetween(-viewportWidth * .22, viewportWidth * .22);
    const rotationStart = randomBetween(-180, 180);
    const rotationEnd = rotationStart + randomBetween(-720, 720);
    const sway = randomBetween(7, size * .58);
    const swayDuration = randomBetween(2.4, 5.8);
    const petal = document.createElement('span');
    const image = document.createElement('img');

    petal.className = 'rose-petal';
    petal.setAttribute('aria-hidden', 'true');
    petal.style.width = `${size}px`;
    petal.style.left = `${startX}px`;
    petal.style.top = `${startY}px`;
    setPetalStyle(petal, '--fall-duration', `${randomBetween(profile.minDuration, profile.maxDuration)}s`);
    setPetalStyle(petal, '--fall-distance', `${viewportHeight - startY + size * 2}px`);
    setPetalStyle(petal, '--drift', `${drift}px`);
    setPetalStyle(petal, '--rotation-start', `${rotationStart}deg`);
    setPetalStyle(petal, '--rotation-end', `${rotationEnd}deg`);
    setPetalStyle(petal, '--opacity', String(randomBetween(.52, .78)));
    setPetalStyle(petal, '--sway-duration', `${swayDuration}s`);
    setPetalStyle(petal, '--sway', `${sway}px`);
    setPetalStyle(petal, '--sway-negative', `${-sway}px`);
    setPetalStyle(petal, '--tilt-start', `${randomBetween(-38, 38)}deg`);
    setPetalStyle(petal, '--tilt-end', `${randomBetween(130, 230)}deg`);
    setPetalStyle(petal, '--tilt-x-start', `${randomBetween(-25, 25)}deg`);
    setPetalStyle(petal, '--tilt-x-end', `${randomBetween(-35, 35)}deg`);

    image.src = asset.src;
    image.alt = '';
    image.draggable = false;
    petal.appendChild(image);
    petal.addEventListener('animationend', event => {
      if (event.target !== petal || event.animationName !== 'rose-petal-fall') return;
      activePetals -= 1;
      petal.remove();
      if (pileStarted) addToPile(asset);
      else fallenBeforePile += 1;
    });
    layer.appendChild(petal);
    activePetals += 1;
  }

  function spawnInitialBurst() {
    for (let index = 0; index < profile.initialCount; index += 1) {
      schedule(() => spawnPetal(true), randomBetween(0, 2000));
    }
  }

  function spawnShower() {
    if (!isStarted || reducedMotion.matches || isDisposed) return;
    const elapsed = (performance.now() - startedAt) / 1000;
    if (elapsed >= 3) spawnPetal(false);
    const interval = elapsed < 7
      ? profile.earlyInterval
      : elapsed < 10
        ? profile.middleInterval
        : profile.lateInterval;
    schedule(spawnShower, randomBetween(interval[0], interval[1]));
  }

  function buildInitialPile() {
    pileStarted = true;
    const initialCount = Math.min(fallenBeforePile, profile.pileLimit);
    fallenBeforePile = 0;
    for (let index = 0; index < initialCount; index += 1) {
      addToPile(assets[Math.floor(Math.random() * assets.length)]);
    }
  }

  function start() {
    if (isStarted || isDisposed || reducedMotion.matches || !assets.length) return;
    isStarted = true;
    startedAt = performance.now();
    updateViewport();
    spawnInitialBurst();
    schedule(spawnShower, 3000);
    schedule(buildInitialPile, 10000);
  }

  function stop() {
    pendingTimers.forEach(timer => window.clearTimeout(timer));
    pendingTimers.clear();
    layer.replaceChildren();
    landedPetals.length = 0;
    activePetals = 0;
    fallenBeforePile = 0;
    pileStarted = false;
    isStarted = false;
  }

  function burstOnReveal() {
    if (!isStarted || reducedMotion.matches || isDisposed) return;
    const burstCount = Math.min(10, profile.maxActive - activePetals);
    for (let index = 0; index < burstCount; index += 1) {
      schedule(() => spawnPetal(true), randomBetween(0, 900));
    }
  }

  function handleMotionPreference(event) {
    if (event.matches) stop();
    else start();
  }

  function handlePageHide() {
    isDisposed = true;
    stop();
  }

  updateViewport();
  window.addEventListener('resize', updateViewport, { passive: true });
  window.addEventListener('pagehide', handlePageHide, { once: true });
  document.addEventListener('wedding:petal-burst', burstOnReveal);
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', handleMotionPreference);
  else reducedMotion.addListener(handleMotionPreference);

  Promise.all(assetUrls.map(loadAsset)).then(loadedAssets => {
    if (isDisposed) return;
    assets = loadedAssets.filter(Boolean);
    if (!assets.length) {
      console.error('[petal-animation] No usable rose-petal PNG assets were found.');
      return;
    }
    start();
  });
})();
