/* The endless wall of frames on the home page: one WebGL2 shader over one picture atlas. */
function startWall({ canvas, onPick, onHover, reduced }) {
  const hero = canvas.parentElement;
  const paused = () => !!document.querySelector('dialog[open]');
  const plain = () => { canvas.hidden = true; hero.style.backgroundImage = 'url(images/wall-small.webp)'; };
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  if (!gl) return plain();

  const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
  const FS = `#version 300 es
precision highp float;
uniform vec2 res,off,vel,hot,grid;uniform float cell,ink,lit,ready;uniform vec3 bg;uniform sampler2D atlas;out vec4 o;
void main(){
  vec2 p=(gl_FragCoord.xy-res*.5)/res.y;p.y=-p.y;
  float r=dot(p,p);p*=1.+.16*r;
  p=mat2(.9903,.1392,-.1392,.9903)*p;
  vec2 g=p/cell;g.x*=.5625;g+=off;
  vec2 dx=dFdx(g),dy=dFdy(g);
  float j=floor(g.y);g.x+=j*.35;
  vec2 id=vec2(floor(g.x),j),f=fract(g);
  float n=grid.x*grid.y,k=mod(id.x+j*37.,n);
  vec2 t=vec2(mod(k,grid.x),floor(k/grid.x));
  vec2 e=vec2(.010,.018),q=(f-e)/(1.-2.*e);
  vec2 edge=min(q,1.-q);
  float inside=step(0.,min(edge.x,edge.y));
  bool on=distance(id,hot)<.5;
  if(on)q=(q-.5)*(1.-.07*lit)+.5;
  vec2 s=vel*.5;vec3 c=vec3(0);
  for(int i=0;i<3;i++){
    float w=float(i-1);
    vec3 m=textureGrad(atlas,(t+clamp(q+s*w,.006,.994))/grid,dx/grid,dy/grid).rgb;
    c+=i==0?vec3(m.r,m.g*.3,0):i==1?vec3(0,m.g*.4,0):vec3(0,m.g*.3,m.b);
  }
  if(!on)c*=1.-.5*lit;
  float l=dot(c,vec3(.3,.6,.1));
  c=mix(c,vec3(step(.36,l)),ink);
  c*=1.-.35*r;
  o=vec4(mix(bg,c,inside*ready),1);
}`;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return plain(); }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ['res', 'off', 'vel', 'hot', 'grid', 'cell', 'ink', 'lit', 'ready', 'bg']) U[n] = gl.getUniformLocation(prog, n);

  let data = null, W = 1, H = 1, ready = 0, born = 0, seen = true, running = false;
  let off = [0, 0], vel = [0, 0], hot = [9999, 9999], lit = 0, mouse = null, drag = null, moved = 0, last = 0;
  const base = () => (innerWidth < 640 ? .17 : .27);
  let zoom = 1;

  const upload = src => new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => {
      if (im.width > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return ok();
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2);
      ok();
    };
    im.onerror = no;
    im.src = src;
  });

  // The same maths as the shader, to know which frame is under the pointer.
  function at(x, y) {
    let px = (x - W / 2) / H, py = (y - H / 2) / H;
    const b = 1 + .16 * (px * px + py * py); px *= b; py *= b;
    const cell = base() * zoom;
    const gy = (.1392 * px + .9903 * py) / cell + off[1];
    const j = Math.floor(gy), i = Math.floor((.9903 * px - .1392 * py) / cell * .5625 + off[0] + j * .35);
    const n = data.cols * data.rows;
    return { i, j, id: data.tiles[(((i + j * 37) % n) + n) % n] };
  }

  function size() {
    const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75);
    W = b.width || 1; H = b.height || 1;
    canvas.width = W * d; canvas.height = H * d;
    gl.viewport(0, 0, canvas.width, canvas.height);
    wake();
  }

  function frame(now) {
    if (!seen || document.hidden || paused()) { running = false; return; }
    const dt = Math.min((now - last) / 1000, .05); last = now;
    const t = Math.min((now - born) / 1500, 1), ease = 1 - Math.pow(1 - t, 4);
    zoom = reduced ? 1 : 2.6 - 1.6 * ease;
    const ink = reduced ? 0 : 1 - Math.min(Math.max((now - born - 260) / 420, 0), 1);
    if (!drag) {
      const drift = reduced || mouse ? 0 : 1;
      off[0] += vel[0] * dt + .1 * drift * dt; off[1] += vel[1] * dt + .035 * drift * dt;
      const f = Math.pow(.04, dt); vel[0] *= f; vel[1] *= f;
    }
    let over = null;
    if (mouse && !drag && t === 1) { over = at(...mouse); hot = [over.i, over.j]; }
    onHover(over && over.id, mouse);
    lit += ((over ? 1 : 0) - lit) * Math.min(1, dt * 9);
    ready = Math.min(1, ready + dt * 6);
    const cap = v => Math.max(-.09, Math.min(.09, v * .035));
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform2f(U.off, off[0], off[1]);
    gl.uniform2f(U.vel, cap(vel[0]), cap(vel[1]));
    gl.uniform2f(U.hot, hot[0], hot[1]);
    gl.uniform2f(U.grid, data.cols, data.rows);
    gl.uniform1f(U.cell, base() * zoom);
    gl.uniform1f(U.ink, ink); gl.uniform1f(U.lit, lit); gl.uniform1f(U.ready, ready);
    const hex = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    gl.uniform3f(U.bg, ...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  }
  function wake() { if (data && !running && seen && !document.hidden && !paused()) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  const pos = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; drag = { p: pos(e), t: e.timeStamp }; moved = 0; vel = [0, 0]; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); });
  canvas.addEventListener('pointermove', e => {
    const p = pos(e);
    if (e.pointerType === 'mouse') mouse = p;
    if (!drag) return;
    const k = base() * H, x = (p[0] - drag.p[0]), y = (p[1] - drag.p[1]), dt = Math.max(e.timeStamp - drag.t, 4) / 1000;
    const gx = -(.9903 * x - .1392 * y) / k * .5625, gy = -(.1392 * x + .9903 * y) / k;
    moved += Math.hypot(x, y);
    off[0] += gx; off[1] += gy;
    vel = [vel[0] * .6 + gx / dt * .4, vel[1] * .6 + gy / dt * .4];
    drag = { p, t: e.timeStamp };
  });
  const drop = e => {
    if (!drag) return;
    if (e.type === 'pointerup' && moved < 8 && data) onPick(at(...pos(e)).id);
    if (e.timeStamp - drag.t > 90 || reduced) vel = [0, 0];
    drag = null; canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); seen = false; plain(); });
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) mouse = null; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => { mouse = null; wake(); });

  return fetch('wall.json').then(r => r.json()).then(async d => {
    await upload('images/wall-small.webp');
    data = d; born = performance.now(); size();
    if (innerWidth > 640) upload('images/wall.webp').catch(() => {});
    return d;
  }).catch(plain);
}
