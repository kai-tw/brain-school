/**
 * 翻翻樂的牌桌繪製層（PixiJS 8，Kai 2026-12-14 決定遊戲區改用 PixiJS）。
 *
 * - 牌的位置仍由網頁上的 <button> 決定（排版、點擊、無障礙、焦點框都照舊），
 *   PixiJS 只負責在同一個位置把牌畫出來。按鈕本身是透明的。
 * - 扭轉翻牌：自訂網格 + 著色器，每一列沿垂直軸旋轉、由上往下錯開（參考 Kai 的影片截圖）。
 * - 魔法燒熔：著色器以原解析度算雜訊燒穿，邊緣白金→橘金→紫光，再加火星與灰燼
 *   （灰燼往右上飄或往下落，Kai 2026-12-14 要求）。
 * - 效能：沒有動畫時 ticker 停止、不重繪；貼圖開局時預先準備；只有一張畫布。
 */
import { Application, Container, Graphics, Mesh, MeshGeometry, Shader, Sprite, Texture } from 'pixi.js';

export const FLIP_MS = 620;
const BURN_MS = 1300;
const RADIUS = 7;
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 著色器 ----------
const FLIP_VERT = `
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
out float vCos;
out float vSin;
out vec2 vPx;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform float uT;
uniform float uOpen;
uniform vec2 uSize;
const float PI = 3.14159265;
const float LAG = 0.38;
float ease(float p) { return p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) / 2.0; }
void main() {
  float p = clamp((uT - aUV.y * LAG) / (1.0 - LAG), 0.0, 1.0);
  float a = PI * (uOpen > 0.5 ? ease(p) : 1.0 - ease(p));
  float lift = sin(PI * uT);
  float c = cos(a);
  float s = sin(a);
  float px = aPosition.x * c;
  float pz = -aPosition.x * s + 46.0 * lift;
  float rz = -0.07 * lift;
  float sc = 1.0 + 0.07 * lift;
  vec2 q = vec2(px * cos(rz) - aPosition.y * sin(rz), px * sin(rz) + aPosition.y * cos(rz)) * sc;
  float w = (700.0 - pz) / 700.0;
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  vec3 clip = mvp * vec3(q / w, 1.0);
  gl_Position = vec4(clip.xy * w, 0.0, w);
  vUV = aUV;
  vCos = c;
  vSin = s;
  vPx = aUV * uSize;
}`;

const CORNER = `
float corner(vec2 px, vec2 size) {
  vec2 d = min(px, size - px);
  float r = ${RADIUS.toFixed(1)};
  if (d.x < r && d.y < r) return smoothstep(r + 0.75, r - 0.75, length(vec2(r) - d));
  return 1.0;
}`;

const FLIP_FRAG = `
in vec2 vUV;
in float vCos;
in float vSin;
in vec2 vPx;
uniform sampler2D uBack;
uniform sampler2D uFace;
uniform vec2 uSizeF;
${CORNER}
void main() {
  vec4 col = vCos >= 0.0 ? texture2D(uBack, vUV) : texture2D(uFace, vec2(1.0 - vUV.x, vUV.y));
  float facing = abs(vCos);
  float spec = pow(max(0.0, vSin), 6.0) * 0.35;
  col.rgb = col.rgb * (0.62 + 0.38 * facing) + vec3(1.0, 0.9, 0.65) * spec * col.a;
  gl_FragColor = col * corner(vPx, uSizeF);
}`;

const QUAD_VERT = `
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vUV = aUV;
}`;

const BURN_FRAG = `
in vec2 vUV;
uniform sampler2D uFace;
uniform float uBurnT;
uniform vec2 uOrigin;
uniform vec2 uSeed;
uniform vec2 uCard;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.6;
  for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.2; a *= 0.47; }
  return v;
}
${CORNER}
void main() {
  vec2 aspect = vec2(uCard.x / uCard.y, 1.0);
  float n = fbm(vUV * aspect * 6.0 + uSeed) * 0.4 + length((vUV - uOrigin) * aspect) / 1.25 * 0.6;
  float E = 0.12;
  float th = uBurnT * (1.0 + 2.0 * E) - E;
  vec4 face = texture2D(uFace, vUV);
  float m = corner(vUV * uCard, uCard) * face.a;
  float e = (n - th) / E;
  if (e < 0.0) discard;
  vec3 col;
  if (e >= 1.0) {
    col = face.rgb / max(face.a, 0.001);
  } else if (e < 0.35) {
    float k = e / 0.35;
    col = vec3(1.0, (245.0 - 60.0 * k) / 255.0, (200.0 - 140.0 * k) / 255.0);
  } else {
    float k = (e - 0.35) / 0.65;
    vec3 glow = vec3((255.0 - 95.0 * k) / 255.0, (185.0 - 140.0 * k) / 255.0, (60.0 + 150.0 * k) / 255.0);
    float mx = 1.0 - k * 0.85;
    col = glow * mx + (face.rgb / max(face.a, 0.001)) * vec3(0.25, 0.2, 0.3) * (1.0 - mx);
  }
  gl_FragColor = vec4(col * m, m);
}`;

// ---------- 小工具 ----------
function gridGeometry(w: number, h: number, cols: number, rows: number): MeshGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      pos.push((c / cols - 0.5) * w, (r / rows - 0.5) * h);
      uv.push(c / cols, r / rows);
    }
  const idx: number[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * (cols + 1) + c;
      idx.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1);
    }
  return new MeshGeometry({ positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: new Uint32Array(idx) });
}

function dotTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return Texture.from(c);
}

interface Particle {
  sprite: Sprite;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  vr: number;
  life: number;
  max: number;
  alpha: number;
  ember: boolean;
}

export interface CardView {
  node: Container;
  sprite: Sprite;
  shadow: Graphics;
  open: boolean;
  gone: boolean;
  shakeX: number;
  /** 牌在牌桌上的定位（發牌時飛過去的終點）。 */
  home: { x: number; y: number };
}

type Job = (dt: number) => boolean;

export class Board {
  private app = new Application();
  private ready: Promise<void>;
  private layer = new Container();
  private fxLayer = new Container();
  private views: CardView[] = [];
  private els: HTMLElement[] = [];
  private faces: string[] = [];
  private backSrc: string;
  private textures = new Map<string, Promise<Texture>>();
  private size = { w: 0, h: 0 };
  private jobs = new Set<Job>();
  private dot!: Texture;
  private flake = Texture.WHITE;
  private ro: ResizeObserver;
  private destroyed = false;
  private dealing = false;
  readonly canvas: HTMLCanvasElement;

  constructor(host: HTMLElement, backSrc: string) {
    this.backSrc = backSrc;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fm-stage';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
    this.ready = this.app
      .init({
        canvas: this.canvas,
        backgroundAlpha: 0,
        antialias: true,
        autoStart: false,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
        preference: 'webgl',
      })
      .then(() => {
        this.app.stage.addChild(this.layer, this.fxLayer);
        this.dot = dotTexture();
        this.app.ticker.add((t) => this.tick(t.deltaTime));
      });
    this.ro = new ResizeObserver(() => void this.layout());
    window.addEventListener('resize', this.onResize);
  }

  private onResize = () => this.layout();

  /** 把牌面 SVG 依目前尺寸 × 裝置像素比畫成貼圖（同尺寸只做一次）。 */
  private texture(src: string): Promise<Texture> {
    const { w, h } = this.size;
    const key = `${src}|${Math.round(w)}x${Math.round(h)}`;
    let p = this.textures.get(key);
    if (!p) {
      p = new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      }).then((img) => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const c = document.createElement('canvas');
        c.width = Math.max(2, Math.round(w * dpr));
        c.height = Math.max(2, Math.round(h * dpr));
        const g = c.getContext('2d')!;
        // 靜止時的牌也要圓角（跟翻牌著色器、陰影同一個半徑）；卡背圖本身是方角。
        g.beginPath();
        g.roundRect(0, 0, c.width, c.height, RADIUS * dpr);
        g.clip();
        g.drawImage(img, 0, 0, c.width, c.height);
        return Texture.from(c);
      });
      this.textures.set(key, p);
    }
    return p;
  }

  /** 換一副新牌：els 是網頁上的牌按鈕（排版依據），faces 是每張的牌面圖片網址。 */
  async deal(els: HTMLElement[], faces: string[]): Promise<void> {
    await this.ready;
    if (this.destroyed) return;
    this.jobs.clear();
    this.fxLayer.removeChildren().forEach((c) => c.destroy());
    this.layer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.ro.disconnect();
    this.els = els;
    this.faces = faces;
    this.views = els.map(() => {
      const node = new Container();
      const shadow = new Graphics();
      const sprite = new Sprite();
      node.addChild(shadow, sprite);
      this.layer.addChild(node);
      return { node, sprite, shadow, open: false, gone: false, shakeX: 0, home: { x: 0, y: 0 } };
    });
    if (els[0]) this.ro.observe(els[0]);
    await this.layout();
    await this.warmUp();
    // 發牌動畫開始前，所有牌先疊成一副牌放在牌桌中央。
    if (!reduceMotion()) this.stackDeck();
    // 預先把所有牌面做成貼圖，翻牌時就不用等。
    for (const src of new Set(faces)) void this.texture(src);
  }

  /** 畫布只蓋住牌桌（外加一圈留給浮起的牌、火星和灰燼），不蓋整個螢幕，GPU 每幀要填的像素少很多。 */
  private async layout(): Promise<void> {
    if (!this.els.length || this.destroyed) return;
    const rects = this.els.map((el) => el.getBoundingClientRect());
    const pad = 56;
    const left = Math.min(...rects.map((r) => r.left)) - pad;
    const top = Math.min(...rects.map((r) => r.top)) - pad;
    const right = Math.max(...rects.map((r) => r.right)) + pad;
    const bottom = Math.max(...rects.map((r) => r.bottom)) + pad;
    Object.assign(this.canvas.style, { left: `${left}px`, top: `${top}px` });
    this.app.renderer.resize(right - left, bottom - top);
    this.size = { w: rects[0].width, h: rects[0].height };
    const back = await this.texture(this.backSrc);
    await Promise.all(
      this.views.map(async (v, i) => {
        const r = rects[i];
        v.home = { x: r.left - left + r.width / 2, y: r.top - top + r.height / 2 };
        if (!this.dealing) v.node.position.set(v.home.x, v.home.y);
        v.sprite.texture = v.open ? await this.texture(this.faces[i]) : back;
        v.sprite.anchor.set(0.5);
        v.sprite.setSize(r.width, r.height);
        v.shadow.clear();
        v.shadow
          .roundRect(-r.width / 2, -r.height / 2 + 3, r.width, r.height, RADIUS)
          .fill({ color: v.open ? 0x8a6a2a : 0x0a1230 });
        v.node.visible = !v.gone;
      }),
    );
    this.render();
  }

  /** 開局先把兩種著色器各畫一次，第一次翻牌、燒熔時就不會因為編譯而卡一下。 */
  private async warmUp(): Promise<void> {
    const back = await this.texture(this.backSrc);
    const flip = this.flipMesh(back, back, true);
    const burn = this.burnMesh(back, [0.5, 0.5], [1, 2]);
    flip.mesh.alpha = burn.mesh.alpha = 0.001;
    this.fxLayer.addChild(flip.mesh, burn.mesh);
    this.app.render();
    for (const m of [flip, burn]) {
      m.mesh.destroy();
      m.shader.destroy();
    }
    this.render();
  }

  private render() {
    if (!this.jobs.size) this.app.render();
  }

  private run(job: Job) {
    this.jobs.add(job);
    if (!this.app.ticker.started) this.app.ticker.start();
  }

  private tick(dt: number) {
    for (const job of [...this.jobs]) if (!job(dt)) this.jobs.delete(job);
    if (!this.jobs.size) {
      this.app.ticker.stop();
      this.app.render();
    }
  }

  private flipMesh(back: Texture, face: Texture, toOpen: boolean) {
    const { w, h } = this.size;
    const shader = Shader.from({
      gl: { vertex: FLIP_VERT, fragment: FLIP_FRAG, name: 'fm-flip' },
      resources: {
        uBack: back.source,
        uFace: face.source,
        flipUniforms: {
          uT: { value: 0, type: 'f32' },
          uOpen: { value: toOpen ? 1 : 0, type: 'f32' },
          uSize: { value: new Float32Array([w, h]), type: 'vec2<f32>' },
          uSizeF: { value: new Float32Array([w, h]), type: 'vec2<f32>' },
        },
      },
    });
    return { mesh: new Mesh({ geometry: this.flipGeo(), shader }), shader };
  }

  private burnMesh(face: Texture, origin: [number, number], seed: [number, number]) {
    const { w, h } = this.size;
    const shader = Shader.from({
      gl: { vertex: QUAD_VERT, fragment: BURN_FRAG, name: 'fm-burn' },
      resources: {
        uFace: face.source,
        burnUniforms: {
          uBurnT: { value: 0, type: 'f32' },
          uOrigin: { value: new Float32Array(origin), type: 'vec2<f32>' },
          uSeed: { value: new Float32Array(seed), type: 'vec2<f32>' },
          uCard: { value: new Float32Array([w, h]), type: 'vec2<f32>' },
        },
      },
    });
    return { mesh: new Mesh({ geometry: this.quadGeo(), shader }), shader };
  }

  /** 牌的厚度（底下那一條）在翻牌、燒熔時用的單色圓角貼圖；翻開是金褐色、蓋著是深藍。 */
  private edgeTex = new Map<string, Texture>();
  private edgeTexture(color = '#8a6a2a'): Texture {
    const { w, h } = this.size;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const old = this.edgeTex.get(color);
    if (old && old.width === Math.round(w * dpr)) return old;
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(w * dpr));
    c.height = Math.max(2, Math.round(h * dpr));
    const g = c.getContext('2d')!;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(0, 0, c.width, c.height, RADIUS * dpr);
    g.fill();
    old?.destroy(true);
    const tex = Texture.from(c);
    this.edgeTex.set(color, tex);
    return tex;
  }

  /** 網格依牌的尺寸建一次就重複使用。 */
  private geoCache = new Map<string, MeshGeometry>();
  private flipGeo() {
    const key = `f${this.size.w}x${this.size.h}`;
    let g = this.geoCache.get(key);
    if (!g) this.geoCache.set(key, (g = gridGeometry(this.size.w, this.size.h, 6, 48)));
    return g;
  }
  private quadGeo() {
    const key = `q${this.size.w}x${this.size.h}`;
    let g = this.geoCache.get(key);
    if (!g) this.geoCache.set(key, (g = gridGeometry(this.size.w, this.size.h, 1, 1)));
    return g;
  }

  /** 牌堆在牌桌正中央的位置。 */
  private deckPos() {
    const xs = this.views.map((v) => v.home.x);
    const ys = this.views.map((v) => v.home.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  }

  /** 把牌疊成一副：第 0 張在最上面，每張往上錯開一點點，看起來有厚度。 */
  private stackDeck() {
    this.dealing = true;
    const d = this.deckPos();
    const n = this.views.length;
    this.views.forEach((v, i) => {
      const depth = n - 1 - i; // 0 = 最上面那張
      v.node.position.set(d.x - depth * 0.15, d.y + depth * 0.45);
      v.node.rotation = ((i * 7919) % 11 - 5) * 0.004; // 疊得不是完全整齊，比較像真的牌
      v.node.visible = true;
    });
    // 第 0 張要在最上面：倒過來排繪製順序
    for (let i = n - 1, k = 0; i >= 0; i--, k++) this.layer.setChildIndex(this.views[i].node, k);
    this.render();
  }

  /**
   * 發牌：從中央牌堆由最上面一張開始，逐張飛到自己的位置（Kai 2026-12-14）。
   * onCard 在每張牌離開牌堆時呼叫（放音效用）。
   */
  dealIn(onCard?: (i: number) => void): Promise<void> {
    if (!this.dealing || !this.views.length) {
      this.dealing = false;
      return Promise.resolve();
    }
    const GAP = 55; // 每張間隔
    const FLY = 420; // 單張飛行時間
    const d = this.deckPos();
    const n = this.views.length;
    const starts = this.views.map((v) => ({ x: v.node.x, y: v.node.y, r: v.node.rotation }));
    const launched = new Array(n).fill(false);
    let ms = 0;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    return new Promise((resolve) => {
      this.run((dt) => {
        ms += dt * (1000 / 60);
        let done = true;
        this.views.forEach((v, i) => {
          const t0 = i * GAP;
          if (ms < t0) {
            done = false;
            return;
          }
          if (!launched[i]) {
            launched[i] = true;
            // 飛出去的牌要蓋在牌堆上面
            this.layer.setChildIndex(v.node, this.layer.children.length - 1);
            onCard?.(i);
          }
          const t = Math.min(1, (ms - t0) / FLY);
          const e = ease(t);
          const s = starts[i];
          // 飛行路徑稍微往上拱一點，像手腕甩出去
          const arc = Math.sin(Math.PI * t) * Math.min(26, Math.hypot(v.home.x - d.x, v.home.y - d.y) * 0.12);
          v.node.x = s.x + (v.home.x - s.x) * e;
          v.node.y = s.y + (v.home.y - s.y) * e - arc;
          // 出手時帶一點旋轉，落定時轉正
          const spin = (v.home.x < d.x ? -1 : 1) * 0.22;
          v.node.rotation = s.r * (1 - e) + spin * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - e);
          const lift = Math.sin(Math.PI * t);
          v.node.scale.set(1 + 0.06 * lift);
          if (t < 1) done = false;
          else {
            v.node.position.set(v.home.x, v.home.y);
            v.node.rotation = 0;
            v.node.scale.set(1);
          }
        });
        if (!done) return true;
        this.dealing = false;
        // 回復成原本的繪製順序
        this.views.forEach((v, i) => this.layer.setChildIndex(v.node, i));
        resolve();
        return false;
      });
    });
  }

  /** 扭轉翻牌。 */
  async flip(i: number, toOpen: boolean): Promise<void> {
    await this.ready;
    const v = this.views[i];
    if (!v) return;
    const [back, face] = await Promise.all([this.texture(this.backSrc), this.texture(this.faces[i])]);
    const { w, h } = this.size;
    const { mesh, shader } = this.flipMesh(back, face, toOpen);
    mesh.position.copyFrom(v.node.position);
    // 牌的厚度跟著一起扭轉：同一個翻牌網格、往下錯開 3px，背面深藍、正面金褐
    // （Kai 2026-12-14：翻牌時厚度要等翻完才出現很怪）
    const edge = this.flipMesh(this.edgeTexture('#0a1230'), this.edgeTexture('#8a6a2a'), toOpen);
    edge.mesh.position.set(v.node.x, v.node.y + 3);
    this.fxLayer.addChild(edge.mesh, mesh);
    v.node.visible = false;
    let ms = 0;
    await new Promise<void>((resolve) => {
      this.run((dt) => {
        ms += dt * (1000 / 60);
        const t = reduceMotion() ? 1 : Math.min(1, ms / FLIP_MS);
        shader.resources.flipUniforms.uniforms.uT = t;
        edge.shader.resources.flipUniforms.uniforms.uT = t;
        if (t < 1) return true;
        resolve();
        return false;
      });
    });
    v.open = toOpen;
    v.sprite.texture = toOpen ? face : back;
    v.shadow.clear().roundRect(-w / 2, -h / 2 + 3, w, h, RADIUS).fill({ color: toOpen ? 0x8a6a2a : 0x0a1230 });
    v.node.visible = !v.gone;
    mesh.destroy();
    shader.destroy();
    edge.mesh.destroy();
    edge.shader.destroy();
    this.render();
  }

  /** 翻錯時輕搖。 */
  shake(i: number): Promise<void> {
    const v = this.views[i];
    if (!v) return Promise.resolve();
    const x0 = v.node.x;
    let ms = 0;
    return new Promise((resolve) => {
      this.run((dt) => {
        ms += dt * (1000 / 60);
        const t = Math.min(1, ms / 450);
        v.node.x = x0 + Math.sin(t * Math.PI * 4) * 5 * (1 - t);
        if (t < 1) return true;
        v.node.x = x0;
        resolve();
        return false;
      });
    });
  }

  private spawn(x: number, y: number, ember: boolean, up = Math.random() < 0.6): Particle {
    const sprite = new Sprite(ember ? this.dot : this.flake);
    sprite.anchor.set(0.5);
    sprite.position.set(x, y);
    if (ember) {
      const s = 5 + Math.random() * 7;
      sprite.setSize(s, s);
      sprite.tint = Math.random() < 0.55 ? 0xffd166 : 0xd98cff;
      sprite.blendMode = 'add';
    } else {
      sprite.setSize(2 + Math.random() * 3.5, 1.2 + Math.random() * 2.2);
      const tone = 40 + Math.random() * 45;
      sprite.tint = ((tone + 10) << 16) | (tone << 8) | (tone - 6);
      sprite.rotation = Math.random() * Math.PI;
    }
    this.fxLayer.addChild(sprite);
    return ember
      ? { sprite, vx: (Math.random() - 0.5) * 0.6, vy: -(0.6 + Math.random() * 1.2), ax: 0, ay: 0, vr: 0, life: 0, max: 28 + Math.random() * 26, alpha: 1, ember }
      : {
          sprite,
          vx: up ? 0.5 + Math.random() * 0.7 : (Math.random() - 0.5) * 0.5,
          vy: up ? -(0.3 + Math.random() * 0.6) : 0.2 + Math.random() * 0.5,
          ax: up ? 0.012 : 0,
          ay: up ? -0.01 : 0.025,
          vr: (Math.random() - 0.5) * 0.18,
          life: 0,
          max: 60 + Math.random() * 50,
          alpha: 0.85,
          ember,
        };
  }

  /** 魔法燒熔，燒完後牌留下空位。 */
  async burn(i: number): Promise<void> {
    await this.ready;
    const v = this.views[i];
    if (!v) return;
    const face = await this.texture(this.faces[i]);
    const { w, h } = this.size;
    const origin: [number, number] = [Math.random(), 0.6 + Math.random() * 0.4];
    const seed: [number, number] = [Math.random() * 50, Math.random() * 50];
    const { mesh, shader } = this.burnMesh(face, origin, seed);
    mesh.position.copyFrom(v.node.position);
    // 牌的厚度：同一道火線、往下錯開 3px，跟正面一起燒掉（Kai 2026-12-14：燒的時候厚度不見很怪）
    const edge = this.burnMesh(this.edgeTexture(), origin, seed);
    edge.mesh.position.set(v.node.x, v.node.y + 3);
    this.fxLayer.addChild(edge.mesh, mesh);
    v.gone = true;
    v.node.visible = false;
    const left = v.node.x - w / 2;
    const top = v.node.y - h / 2;
    const parts: Particle[] = [];
    let ms = 0;
    await new Promise<void>((resolve) => {
      this.run((dt) => {
        ms += dt * (1000 / 60);
        const rm = reduceMotion();
        const t = Math.min(1, ms / (rm ? 300 : BURN_MS));
        shader.resources.burnUniforms.uniforms.uBurnT = t;
        edge.shader.resources.burnUniforms.uniforms.uBurnT = t;
        if (t < 0.95 && !rm) {
          // 沿著目前燒到的那一圈冒出火星，燒焦處掉出灰燼。灰燼只在燒的過程中產生，
          // 燒完不再補一陣（Kai 2026-12-14：燒完後又冒一次灰很突兀）。
          const front = Math.max(0, ((t * 1.24 - 0.12) * 1.25) / 0.6);
          for (let k = 0; k < 4; k++) {
            const ang = Math.random() * Math.PI * 2;
            const ux = origin[0] + (Math.cos(ang) * front) / (w / h);
            const uy = origin[1] + Math.sin(ang) * front;
            if (ux < 0 || ux > 1 || uy < 0 || uy > 1) continue;
            if (k < 2) parts.push(this.spawn(left + ux * w, top + uy * h, true));
            else if (Math.random() < 0.5) parts.push(this.spawn(left + ux * w, top + uy * h, false));
          }
        }
        if (t >= 1) mesh.visible = edge.mesh.visible = false;
        for (let k = parts.length - 1; k >= 0; k--) {
          const p = parts[k];
          p.life += dt;
          if (p.life >= p.max) {
            p.sprite.destroy();
            parts.splice(k, 1);
            continue;
          }
          p.vx += p.ax * dt;
          p.vy += p.ay * dt;
          p.sprite.x += (p.vx + Math.sin(p.life * (p.ember ? 0.3 : 0.12) + k) * 0.25) * dt;
          p.sprite.y += p.vy * dt;
          p.sprite.rotation += p.vr * dt;
          p.sprite.alpha = p.alpha * (1 - p.life / p.max);
        }
        if (t < 1 || parts.length) return true;
        resolve();
        return false;
      });
    });
    mesh.destroy();
    shader.destroy();
    edge.mesh.destroy();
    edge.shader.destroy();
  }

  destroy() {
    this.destroyed = true;
    this.ro.disconnect();
    window.removeEventListener('resize', this.onResize);
    this.jobs.clear();
    void this.ready.then(() => this.app.destroy({ removeView: true }, { children: true, texture: true }));
  }
}
