import * as THREE from 'three';
export function mountEcosystem(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!,
    buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-node]')],
    pause = root.querySelector<HTMLButtonElement>('[data-pause]')!;
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  stage.replaceChildren(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 2, 12);
  const group = new THREE.Group();
  scene.add(group);
  const geometry = new THREE.SphereGeometry(0.55, 16, 10),
    materials: THREE.Material[] = [],
    textures: THREE.Texture[] = [];
  const nodes = buttons.map((button, index) => {
    const material = new THREE.MeshBasicMaterial({
      color: index < 9 ? 0xc5a66b : 0x6ee7b7,
      wireframe: true,
    });
    materials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    const angle = (index / 12) * Math.PI * 2;
    mesh.position.set(
      Math.cos(angle) * 4,
      ((index % 3) - 1) * 1.2,
      Math.sin(angle) * 2.4,
    );
    group.add(mesh);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#f2f5f9';
    context.font = '600 26px system-ui';
    context.textAlign = 'center';
    context.fillText(button.textContent ?? '', 128, 42);
    const texture = new THREE.CanvasTexture(canvas);
    textures.push(texture);
    const labelMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
    });
    materials.push(labelMaterial);
    const label = new THREE.Sprite(labelMaterial);
    label.scale.set(1.8, 0.45, 1);
    label.position.set(0, -0.85, 0);
    mesh.add(label);
    return mesh;
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches,
    visible = true,
    frame = 0,
    last = 0,
    disposed = false;
  const draw = () => {
    renderer.render(scene, camera);
  };
  function loop(time: number) {
    frame = 0;
    if (disposed || paused || !visible || document.hidden) return;
    if (time - last >= 1000 / 24) {
      group.rotation.y += 0.003;
      nodes.forEach((mesh) => (mesh.rotation.y += 0.005));
      draw();
      last = time;
    }
    frame = requestAnimationFrame(loop);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (!paused && visible && !document.hidden)
      frame = requestAnimationFrame(loop);
    else draw();
    pause.textContent = paused ? 'Resume motion' : 'Pause motion';
  }
  function resize() {
    renderer.setSize(
      stage.clientWidth,
      Math.min(420, stage.clientWidth * 0.8),
      false,
    );
    camera.aspect = renderer.domElement.width / renderer.domElement.height;
    camera.updateProjectionMatrix();
    draw();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(root);
  const sizes = new ResizeObserver(resize);
  sizes.observe(stage);
  function select(index: number) {
    buttons.forEach((button, i) =>
      button.setAttribute('aria-pressed', String(i === index)),
    );
    nodes.forEach((mesh, i) => mesh.scale.setScalar(i === index ? 1.35 : 1));
    root.querySelector('[data-scene-status]')!.textContent =
      buttons[index].parentElement?.textContent ?? '';
    draw();
  }
  buttons.forEach((button, index) =>
    button.addEventListener('click', () => select(index)),
  );
  const ray = new THREE.Raycaster();
  renderer.domElement.addEventListener('click', (event) => {
    const bounds = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        (-(event.clientY - bounds.top) / bounds.height) * 2 + 1,
      ),
      camera,
    );
    const hit = ray.intersectObjects(nodes, false)[0];
    if (hit) select(nodes.indexOf(hit.object as (typeof nodes)[number]));
  });
  pause.hidden = false;
  pause.addEventListener('click', () => {
    paused = !paused;
    update();
  });
  const motion = () => {
    paused = reduced.matches;
    update();
  };
  reduced.addEventListener('change', motion);
  document.addEventListener('visibilitychange', update);
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    paused = true;
    update();
    root.querySelector('[data-scene-status]')!.textContent =
      'Graphics paused. Use the reference list below.';
  });
  window.addEventListener(
    'pagehide',
    () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizes.disconnect();
      reduced.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', update);
      geometry.dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    },
    { once: true },
  );
  resize();
  update();
  root.querySelector('[data-scene-status]')!.textContent =
    'Select a platform using the sphere or its button. Gold represents platforms; green represents standards and knowledge frameworks.';
}
