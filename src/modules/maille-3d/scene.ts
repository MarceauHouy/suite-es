// Vue three.js de la maille : rendu à la demande (pas de boucle permanente), étiquettes HTML (CSS2D)
// qui suivent la taille du texte, donc le mode projection.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { SITES, positionsBloc, type Cristal, type Etape } from "./model";

export interface Etat {
  cristal: Cristal;
  /** Nombre de mailles par arête du bloc affiché (1 ou 2). */
  bloc: 1 | 2;
  reduites: boolean;
  couper: boolean;
  /** Catégorie surlignée pendant le comptage guidé (null : tout afficher normalement). */
  etape: Etape | null;
}

export interface Vue3D {
  afficher(e: Etat): void;
  tourner(dTheta: number, dPhi: number): void;
  zoomer(f: number): void;
  vueInitiale(): void;
  detruire(): void;
}

const DIRECTION = new THREE.Vector3(1.5, 1.05, 2.4).normalize();
const DISTANCE = 4.1;
const REDUCTION = 0.35;

/** Crée la vue dans `host`, ou renvoie null si WebGL est indisponible. */
export function creerVue3D(host: HTMLElement): Vue3D | null {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0xffffff);
  renderer.localClippingEnabled = true;
  const labels = new CSS2DRenderer();
  labels.domElement.className = "m3-labels";
  host.append(renderer.domElement, labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const lumiere = new THREE.DirectionalLight(0xffffff, 2.4);
  lumiere.position.set(1, 1.5, 2); // attachée à la caméra : l'éclairage suit la rotation
  camera.add(lumiere);
  scene.add(camera, new THREE.AmbientLight(0xffffff, 1.1));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minDistance = 1.5;
  controls.maxDistance = 20;
  const groupe = new THREE.Group();
  scene.add(groupe);
  const sphere = new THREE.SphereGeometry(1, 40, 24);
  let jetables: { dispose(): void }[] = [];
  let bloc = 1;

  let attente = 0;
  const rendre = () => {
    if (attente) return;
    attente = requestAnimationFrame(() => { attente = 0; renderer.render(scene, camera); labels.render(scene, camera); });
  };
  controls.addEventListener("change", rendre);

  const redimensionner = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    rendre();
  };
  const ro = new ResizeObserver(redimensionner);
  ro.observe(host);

  function placerCamera(n: number) {
    controls.target.set(0, 0, 0);
    camera.position.copy(DIRECTION).multiplyScalar(DISTANCE * n);
    controls.update();
  }
  placerCamera(1);

  // les étiquettes sont filles des sphères : three ne retire leur élément HTML que si on les retire elles-mêmes
  const vider = () => {
    groupe.traverse((o) => { if (o instanceof CSS2DObject) o.element.remove(); });
    groupe.clear();
  };

  function afficher(e: Etat) {
    vider();
    for (const d of jetables) d.dispose();
    jetables = [];
    if (e.bloc !== bloc) { camera.position.multiplyScalar(e.bloc / bloc); bloc = e.bloc; controls.update(); }
    const n = e.bloc, h = n / 2, a = e.cristal.a;
    const plans = e.couper
      ? [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => new THREE.Plane(new THREE.Vector3(x, y, z), h))
      : null;

    for (const esp of e.cristal.especes) {
      const commun = { color: esp.couleur, roughness: 0.45, metalness: 0.05, clippingPlanes: plans, side: plans ? THREE.DoubleSide : THREE.FrontSide };
      const normal = new THREE.MeshStandardMaterial(commun);
      const pale = new THREE.MeshStandardMaterial({ ...commun, transparent: true, opacity: 0.13, depthWrite: false });
      jetables.push(normal, pale);
      const r = (esp.rayon(a) / a) * (e.reduites ? REDUCTION : 1);
      for (const site of esp.sites) {
        const vise = !e.etape || (e.etape.espece === esp && e.etape.site === site);
        for (const [x, y, z] of positionsBloc(site, n)) {
          const m = new THREE.Mesh(sphere, vise ? normal : pale);
          m.position.set(x - h, y - h, z - h);
          m.scale.setScalar(r);
          if (e.etape && vise) {
            const el = document.createElement("span");
            el.className = "m3-label";
            el.textContent = e.cristal.especes.length > 1 ? `${esp.symbole} ${SITES[site].partTxt}` : SITES[site].partTxt;
            m.add(new CSS2DObject(el));
          }
          groupe.add(m);
        }
      }
    }

    // arêtes de toutes les mailles du bloc
    const pts: number[] = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++)
      pts.push(-h, i - h, j - h, h, i - h, j - h, i - h, -h, j - h, i - h, h, j - h, i - h, j - h, -h, i - h, j - h, h);
    const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0x1b1f27 });
    jetables.push(geo, mat);
    groupe.add(new THREE.LineSegments(geo, mat));
    rendre();
  }

  function tourner(dTheta: number, dPhi: number) {
    const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    s.theta += dTheta;
    s.phi = THREE.MathUtils.clamp(s.phi + dPhi, 0.05, Math.PI - 0.05);
    camera.position.setFromSpherical(s).add(controls.target);
    controls.update();
    rendre();
  }

  function zoomer(f: number) {
    const v = camera.position.clone().sub(controls.target);
    v.setLength(THREE.MathUtils.clamp(v.length() * f, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(v);
    controls.update();
    rendre();
  }

  return {
    afficher, tourner, zoomer,
    vueInitiale: () => { placerCamera(bloc); rendre(); },
    detruire() {
      ro.disconnect();
      cancelAnimationFrame(attente);
      controls.dispose();
      vider();
      for (const d of jetables) d.dispose();
      sphere.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      labels.domElement.remove();
    },
  };
}
