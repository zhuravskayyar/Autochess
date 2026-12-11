export function createCharacter(heroId, model, metadata){
/* Vovkulaka blocky-rig WebGL viewer (no dependencies) */
function mvQmul(a, b) {
  var x1 = a[0], y1 = a[1], z1 = a[2], w1 = a[3], x2 = b[0], y2 = b[1], z2 = b[2], w2 = b[3];
  return [w1*x2 + x1*w2 + y1*z2 - z1*y2, w1*y2 - x1*z2 + y1*w2 + z1*x2, w1*z2 + x1*y2 - y1*x2 + z1*w2, w1*w2 - x1*x2 - y1*y2 - z1*z2];
}
function mvQaxis(ax, deg) { var h = deg * Math.PI / 360, s = Math.sin(h); return [ax[0]*s, ax[1]*s, ax[2]*s, Math.cos(h)]; }
function mvQeuler(rx, ry, rz) { return mvQmul(mvQmul(mvQaxis([1,0,0], rx), mvQaxis([0,1,0], ry)), mvQaxis([0,0,1], rz)); }
function mvTRS(t, q) {
  var x = q[0], y = q[1], z = q[2], w = q[3];
  var xx = x*x, yy = y*y, zz = z*z, xy = x*y, xz = x*z, yz = y*z, wx = w*x, wy = w*y, wz = w*z;
  return [1 - 2*(yy+zz), 2*(xy+wz), 2*(xz-wy), 0,  2*(xy-wz), 1 - 2*(xx+zz), 2*(yz+wx), 0,  2*(xz+wy), 2*(yz-wx), 1 - 2*(xx+yy), 0,  t[0], t[1], t[2], 1];
}
function mvMul(a, b) {
  var o = new Array(16);
  for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c*4 + r] = a[r]*b[c*4] + a[4 + r]*b[c*4 + 1] + a[8 + r]*b[c*4 + 2] + a[12 + r]*b[c*4 + 3];
  return o;
}
function mvPersp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return [t/asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f+n)/(n-f), -1, 0, 0, 2*f*n/(n-f), 0]; }
function mvLookAt(e, c, u) {
  var zx = e[0]-c[0], zy = e[1]-c[1], zz = e[2]-c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  var xx = u[1]*zz - u[2]*zy, xy = u[2]*zx - u[0]*zz, xz = u[0]*zy - u[1]*zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  var yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
  return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1];
}
function mvHex(h) { var n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
function mvV3(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
function mvQconj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function mvQrotV(q, v) {
  var u = [q[0], q[1], q[2]], w = q[3];
  var c1 = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], t = [2*c1[0], 2*c1[1], 2*c1[2]];
  var c2 = [u[1]*t[2]-u[2]*t[1], u[2]*t[0]-u[0]*t[2], u[0]*t[1]-u[1]*t[0]];
  return [v[0] + w*t[0] + c2[0], v[1] + w*t[1] + c2[1], v[2] + w*t[2] + c2[2]];
}
function mvSwing(from, to) {
  var d = from[0]*to[0] + from[1]*to[1] + from[2]*to[2];
  if (d < -0.9999) return [1, 0, 0, 0];
  var c = [from[1]*to[2]-from[2]*to[1], from[2]*to[0]-from[0]*to[2], from[0]*to[1]-from[1]*to[0]];
  var q = [c[0], c[1], c[2], 1 + d], l = Math.hypot(q[0], q[1], q[2], q[3]);
  return [q[0]/l, q[1]/l, q[2]/l, q[3]/l];
}
function mvMatQuat(m) {
  var t = m[0] + m[5] + m[10], q;
  if (t > 0) { var s = Math.sqrt(t + 1) * 2; q = [(m[6]-m[9])/s, (m[8]-m[2])/s, (m[1]-m[4])/s, s/4]; }
  else if (m[0] > m[5] && m[0] > m[10]) { var s1 = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2; q = [s1/4, (m[4]+m[1])/s1, (m[8]+m[2])/s1, (m[6]-m[9])/s1]; }
  else if (m[5] > m[10]) { var s2 = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2; q = [(m[4]+m[1])/s2, s2/4, (m[9]+m[6])/s2, (m[8]-m[2])/s2]; }
  else { var s3 = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2; q = [(m[8]+m[2])/s3, (m[9]+m[6])/s3, s3/4, (m[1]-m[4])/s3]; }
  return q;
}
function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function sst(a, b, x) { var t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
function eOut(t) { t = c01(t); return 1 - Math.pow(1 - t, 3); }
function rr(a, b) { return a + (b - a) * Math.random(); }
function vlerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
/* keyframes: [[time, value], ...] smoothstep between */
function KF(t, k) {
  if (t <= k[0][0]) return k[0][1];
  for (var i = 1; i < k.length; i++) if (t <= k[i][0]) { var a = k[i-1], b = k[i], w = (t - a[0]) / ((b[0] - a[0]) || 1e-6); w = w * w * (3 - 2 * w); return a[1] + (b[1] - a[1]) * w; }
  return k[k.length - 1][1];
}

var MV_VS = 'attribute vec3 aPos; attribute vec3 aNor; uniform mat4 uVP; uniform mat4 uWorld; uniform vec3 uScale; varying vec3 vN;' +
  'void main(){ vec4 w = uWorld * vec4(aPos * uScale, 1.0); vN = mat3(uWorld) * aNor; gl_Position = uVP * w; }';
var MV_FS = 'precision mediump float; varying vec3 vN; uniform vec3 uColor; uniform float uEm; uniform float uOutline; uniform float uAlpha; uniform vec3 uFlash;' +
  'void main(){ if(uOutline > 0.5){ gl_FragColor = vec4(0.105,0.12,0.135,uAlpha); return; }' +
  ' vec3 n = normalize(vN); vec3 L1 = normalize(vec3(-0.45,0.8,0.55)); vec3 L2 = normalize(vec3(0.6,0.2,-0.5));' +
  ' float d1 = max(dot(n,L1),0.0); float d2 = max(dot(n,L2),0.0); float hemi = 0.5 + 0.5*n.y;' +
  ' vec3 lit = uColor*(0.40 + 0.25*hemi + 0.58*d1) + vec3(0.10,0.06,0.02)*d2 + uColor*uFlash;' +
  ' vec3 em = min(uColor*1.15 + vec3(0.12), vec3(1.0));' +
  ' gl_FragColor = vec4(mix(lit, em, clamp(uEm,0.0,1.0)), uAlpha); }';
function mvShader(gl, type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }

function DomViewer(canvas, model) {
  var gl = canvas.getContext('webgl', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('no webgl');
  this.canvas = canvas; this.gl = gl; this.model = model;
  var pr = gl.createProgram();
  gl.attachShader(pr, mvShader(gl, gl.VERTEX_SHADER, MV_VS)); gl.attachShader(pr, mvShader(gl, gl.FRAGMENT_SHADER, MV_FS));
  gl.bindAttribLocation(pr, 0, 'aPos'); gl.bindAttribLocation(pr, 1, 'aNor'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  this.pr = pr; gl.useProgram(pr);
  this.u = {}; var self = this;
  ['uVP', 'uWorld', 'uScale', 'uColor', 'uEm', 'uOutline', 'uAlpha', 'uFlash'].forEach(function (n) { self.u[n] = gl.getUniformLocation(pr, n); });
  this._buildMeshes();
  this.J = model.joints; this.jidx = {};
  this.J.forEach(function (j, i) { self.jidx[j.n] = i; j.pi = j.p === null ? -1 : self.jidx[j.p]; });
  this.parts = model.parts.map(function (p) {
    return { ji: self.jidx[p.j], s: p.s, col: mvHex(p.col), em: p.em, st: p.st, ph: (p.n.length * 0.77) % 6.28, mat: mvTRS(p.c, [0, 0, 0, 1]) };
  });
  this.clip = 'idle'; this.time = 0; this.speed = 1; this.outline = true; this.fade = 0; this.prev = null;
  this.star = 1; this.physics = false; this.flash = [0, 0, 0]; this.pos = [0, 0]; this.face = 0; this.lift = 0; this.leap = null;
  this.yaw = 28; this.pitch = 12; this.dist = 22; this.target = [0, 3.9, 0]; this.zoom = 1;
  this._buildProps();
  this.W = new Array(this.J.length);
  this.pose = this._emptyPose();
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
}
DomViewer.prototype.count = function () { var s = this.star; return this.parts.filter(function (p) { return p.st[0] <= s && s <= p.st[1]; }).length; };
DomViewer.prototype._mesh = function (pos, nor, idx) {
  var gl = this.gl, m = {};
  m.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
  m.nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nor), gl.STATIC_DRAW);
  m.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  m.n = idx.length; return m;
};
DomViewer.prototype._buildMeshes = function () {
  var P = [], N = [], I = [];
  var faces = [[[1,0,0], [[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]]], [[-1,0,0], [[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]]],
    [[0,1,0], [[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]]], [[0,-1,0], [[-.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5]]],
    [[0,0,1], [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]], [[0,0,-1], [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]]];
  faces.forEach(function (f) { var b = P.length / 3; f[1].forEach(function (v) { P.push(v[0], v[1], v[2]); N.push(f[0][0], f[0][1], f[0][2]); }); I.push(b, b+1, b+2, b, b+2, b+3); });
  this.box = this._mesh(P, N, I);
  var cp = [], cn = [], ci = [], S = 24, i;
  for (i = 0; i <= S; i++) { var a = i / S * Math.PI * 2, x = Math.cos(a) * .5, z = Math.sin(a) * .5; cp.push(x, -.5, z, x, .5, z); cn.push(x*2, 0, z*2, x*2, 0, z*2); }
  for (i = 0; i < S; i++) { var k = i * 2; ci.push(k, k+1, k+3, k, k+3, k+2); }
  var b0 = cp.length / 3; cp.push(0, .5, 0); cn.push(0, 1, 0);
  for (i = 0; i <= S; i++) { var a2 = i / S * Math.PI * 2; cp.push(Math.cos(a2)*.5, .5, Math.sin(a2)*.5); cn.push(0, 1, 0); }
  for (i = 0; i < S; i++) ci.push(b0, b0 + 2 + i, b0 + 1 + i);
  this.cyl = this._mesh(cp, cn, ci);
};
DomViewer.prototype._buildProps = function () {
  var pr = [];
  function add(mesh, s, t, ry, col, em) { pr.push({ mesh: mesh, s: s, mat: mvTRS(t, mvQaxis([0,1,0], ry)), col: mvHex(col), em: em }); }
  add('cyl', [34, 0.12, 34], [0, -0.06, 5], 0, '#1c2a1e', 0);
  add('cyl', [33, 0.02, 33], [0, 0.005, 5], 0, '#24352a', 0);
  add('cyl', [4.6, 0.03, 4.6], [0, 0.02, 0], 0, '#141f16', 0);
  for (var i = 0; i < 40; i++) { var a = i / 40 * Math.PI * 2, r = 15.5 + (i % 3) * 0.4; add('box', [0.7, 0.9 + (i % 4) * 0.5, 0.7], [r*Math.sin(a), 0.4, 5 + r*Math.cos(a)], a * 57.3, i % 2 ? '#2f4a32' : '#3a5a3a', 0); }
  this.props = pr;
};
DomViewer.prototype._emptyPose = function () { var p = []; for (var i = 0; i < this.J.length; i++) p.push({ r: [0,0,0], t: [0,0,0], w: 0 }); return p; };
DomViewer.prototype._sample = function (name, time, out) {
  for (var i = 0; i < out.length; i++) { out[i].r[0] = out[i].r[1] = out[i].r[2] = 0; out[i].t[0] = out[i].t[1] = out[i].t[2] = 0; out[i].w = 0; }
  var c = DOM_CLIPS[name], self = this;
  var tt = c.loop ? ((time % c.dur) + c.dur) % c.dur : Math.min(time, c.dur);
  c.f(tt, function (n) { return out[self.jidx[n]]; }, this.star, this.atk || 0, this.amb || 0);
};
DomViewer.prototype.setClip = function (name) {
  if (name === 'attack') this.atk = this.clip === 'attack' || this.atkUsed ? ((this.atk || 0) + 1) % 3 : (this.atk || 0);
  if (name === 'attack') this.atkUsed = true;
  if (this.fx) this.fx.onClip(name, name === this.clip);
  if (name === this.clip) { this.time = 0; return; }
  this.prev = this.pose.map(function (p) { return { r: p.r.slice(), t: p.t.slice(), w: p.w }; });
  this.clip = name; this.time = 0; this.fade = 0.16; this.fadeT = 0;
};
DomViewer.prototype._update = function (dt) {
  var c = DOM_CLIPS[this.clip];
  this.time += dt * this.speed; this.amb = (this.amb || 0) + dt;
  if (!c.loop && this.time > c.dur) this.time = c.dur;
  this._sample(this.clip, this.time, this.pose);
  if (this.prev && this.fade > 0) {
    this.fadeT += dt; var w = Math.min(1, this.fadeT / this.fade);
    for (var i = 0; i < this.pose.length; i++) for (var k = 0; k < 3; k++) {
      this.pose[i].r[k] = this.prev[i].r[k] * (1 - w) + this.pose[i].r[k] * w;
      this.pose[i].t[k] = this.prev[i].t[k] * (1 - w) + this.pose[i].t[k] * w;
    }
    for (var i2 = 0; i2 < this.pose.length; i2++) this.pose[i2].w = this.prev[i2].w * (1 - w) + this.pose[i2].w * w;
    if (w >= 1) { this.prev = null; this.fade = 0; }
  }
  /* follow-through: arms, head and tail chase the clip pose on springs, so they lag and overshoot a little */
  var SP = this.springs || (this.springs = { UpperTorso: 520, Head: 260, RUpperArm: 620, LUpperArm: 620, RLowerArm: 340, LLowerArm: 340, Tail: 110 });
  if (!this.sst) this.sst = {};
  var h = Math.min(dt * this.speed, 1 / 30);
  for (var jn in SP) {
    var id = this.jidx[jn]; if (id === undefined) continue;
    var tgt = this.pose[id].r, s = this.sst[jn] || (this.sst[jn] = { x: tgt.slice(), v: [0, 0, 0] }), K = SP[jn], D = 2 * 0.52 * Math.sqrt(K);
    for (var k2 = 0; k2 < 3; k2++) {
      if (h > 0) { s.v[k2] += (K * (tgt[k2] - s.x[k2]) - D * s.v[k2]) * h; s.x[k2] += s.v[k2] * h; }
      tgt[k2] = s.x[k2];
    }
  }
  this._fk(dt * this.speed);
};
/* forward kinematics; the root carries the unit's place on the board (pos, face, lift). With "physics" the tail becomes a lagging chain */
DomViewer.prototype._fk = function (dt) {
  var W = this.W, J = this.J, self = this;
  if (!this.chains) {
    this.chains = {};
    var tid = this.jidx.Tail, r = [0, -0.55, -0.83];
    this.chains[tid] = { len: [2.4], k: 0.5, rest: r, P: null, Q: null };
  }
  var base = mvTRS([this.pos[0], this.lift, this.pos[1]], mvQaxis([0, 1, 0], this.face));
  for (var j = 0; j < J.length; j++) {
    var Jj = J[j], p = this.pose[j], tr = [Jj.t[0] + p.t[0], Jj.t[1] + p.t[1], Jj.t[2] + p.t[2]];
    var ch = this.chains[j];
    if (ch && this.physics) {
      var cpar = W[Jj.pi], cq = mvMatQuat(cpar), tw = mvQrotV(cq, tr);
      var O = [cpar[12] + tw[0], cpar[13] + tw[1], cpar[14] + tw[2]];
      this._chain(ch, dt, O, mvQrotV(cq, mvQrotV(mvQeuler(p.r[0], p.r[1], p.r[2]), ch.rest)));
      var b0 = ch.P[0], cd = [b0[0] - O[0], b0[1] - O[1], b0[2] - O[2]], cl = Math.hypot(cd[0], cd[1], cd[2]) || 1;
      var cdl = mvQrotV(mvQconj(cq), [cd[0] / cl, cd[1] / cl, cd[2] / cl]);
      W[j] = mvMul(cpar, mvTRS(tr, mvSwing(ch.rest, cdl))); continue;
    }
    if (ch) ch.P = null;
    var q = mvQeuler(p.r[0], p.r[1], p.r[2]), m = mvTRS(tr, q);
    W[j] = Jj.pi >= 0 ? mvMul(W[Jj.pi], m) : mvMul(base, m);
  }
};
DomViewer.prototype._chain = function (c, dt, O, down) {
  var n = c.len.length, i, amb = this.amb || 0;
  if (!c.P) { c.P = []; c.Q = []; var acc = O; for (i = 0; i < n; i++) { acc = mvV3(acc, down, c.len[i]); c.P.push(acc.slice()); c.Q.push(acc.slice()); } }
  dt = Math.min(dt, 1 / 30); if (dt <= 0) return;
  var sub = 3, h = dt / sub, g = 12, damp = Math.pow(0.8, h * 60), P = c.P, Q = c.Q;
  for (var s = 0; s < sub; s++) {
    for (i = 0; i < n; i++) {
      var p = P[i], q = Q[i], prev = i === 0 ? O : P[i - 1], rest = mvV3(prev, [down[0] * 0.85, -0.15 + down[1] * 0.85, down[2] * 0.85], c.len[i]), k = c.k * h * 60 * 2 * h * 4;
      var bx = 0.08 * Math.sin(amb * 1.9 + i * 1.3) * h * h * 60;
      Q[i] = p.slice();
      P[i] = [p[0] + (p[0] - q[0]) * damp + (rest[0] - p[0]) * k + bx, p[1] + (p[1] - q[1]) * damp - g * h * h + (rest[1] - p[1]) * k, p[2] + (p[2] - q[2]) * damp + (rest[2] - p[2]) * k];
    }
    for (var it = 0; it < 5; it++) for (i = 0; i < n; i++) {
      var a = i === 0 ? O : P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], dd = Math.hypot(dx, dy, dz) || 1e-6, e = (dd - c.len[i]) / dd;
      b[0] -= dx * e; b[1] -= dy * e; b[2] -= dz * e;
      if (b[1] < 0.1) b[1] = 0.1;
    }
  }
};
DomViewer.prototype._draw = function (mesh, world, scale, col, em, outline) {
  var gl = this.gl, u = this.u;
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib);
  gl.uniformMatrix4fv(u.uWorld, false, world); gl.uniform3fv(u.uScale, scale);
  gl.uniform3fv(u.uColor, col); gl.uniform1f(u.uEm, em); gl.uniform1f(u.uOutline, outline ? 1 : 0); gl.uniform1f(u.uAlpha, this._a === undefined ? 1 : this._a);
  gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
};
DomViewer.prototype.render = function () {
  var gl = this.gl, cv = this.canvas, w = cv.width, h = cv.height;
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  var yaw = this.yaw * Math.PI / 180, pit = this.pitch * Math.PI / 180, d = this.dist / this.zoom, sh = this.fx ? this.fx.shakeOff() : [0, 0, 0];
  var tg = [this.target[0] + sh[0], this.target[1] + sh[1], this.target[2] + sh[2]];
  var eye = [tg[0] + d * Math.cos(pit) * Math.sin(yaw), tg[1] + d * Math.sin(pit), tg[2] + d * Math.cos(pit) * Math.cos(yaw)];
  var view = mvLookAt(eye, tg, [0, 1, 0]), vp = mvMul(mvPersp(0.62, w / h, 0.5, 90), view);
  this.view = view; this.vp = vp;
  gl.useProgram(this.pr); gl.uniformMatrix4fv(this.u.uVP, false, vp); gl.uniform3fv(this.u.uFlash, this.flash);
  var i, t = this.amb || 0, st = this.star; var spirit=this.J.some(j=>j.n==="G6Base"); this._a=1;
  gl.cullFace(gl.BACK);
  for (i = 0; i < this.props.length; i++) { var pp = this.props[i]; this._draw(pp.mesh === 'cyl' ? this.cyl : this.box, pp.mat, pp.s, pp.col, pp.em, false); }
  if (this.outline && gl.getParameter(gl.STENCIL_BITS)>0) {
    // Stamp the whole projected character into a union mask; no interior voxel outline survives.
    gl.enable(gl.STENCIL_TEST);gl.stencilMask(0xff);gl.clearStencil(0);gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.stencilFunc(gl.ALWAYS,1,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
    gl.colorMask(false,false,false,false);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);gl.cullFace(gl.BACK);
    for(i=0;i<this.parts.length;i++){var o=this.parts[i];if(o.st[0]>st||st>o.st[1])continue;this._draw(this.box,mvMul(this.W[o.ji],o.mat),o.s,o.col,0,false);}
    gl.colorMask(true,true,true,true);gl.enable(gl.DEPTH_TEST);gl.stencilMask(0);gl.stencilFunc(gl.EQUAL,0,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.cullFace(gl.FRONT);
    for(i=0;i<this.parts.length;i++){var o=this.parts[i];if(o.st[0]>st||st>o.st[1])continue;var width=Math.min(.026,Math.max(.009,d*.0022));this._draw(this.box,mvMul(this.W[o.ji],o.mat),[o.s[0]+width,o.s[1]+width,o.s[2]+width],o.col,0,true);}
    gl.cullFace(gl.BACK);gl.depthMask(true);gl.stencilMask(0xff);gl.disable(gl.STENCIL_TEST);this._a=1;
  }
  for (i = 0; i < this.parts.length; i++) {
    var q = this.parts[i]; if (q.st[0] > st || st > q.st[1]) continue;
    var em = q.em === 2 ? 0.8 + 0.2 * Math.sin(t * 5.6 + q.ph) : q.em;
    var ghost=spirit && /^G[1-6]/.test(this.J[q.ji].n); if(ghost) {gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this._a=.79;} var c=ghost?[q.col[0]*.44+.23,q.col[1]*.55+.38,q.col[2]*.48+.43]:q.col; this._draw(this.box, mvMul(this.W[q.ji], q.mat), q.s, c, ghost?Math.max(em,.24):em, false); if(ghost){this._a=1;gl.disable(gl.BLEND);}
  }
  gl.uniform3fv(this.u.uFlash, [0, 0, 0]);
  if (this.fx) { if (this.fx.dummies) this.fx.drawDummies(); this.fx.draw(); }
};
DomViewer.prototype.step = function (dt) {
  var L = this.leap;
  if (L) {
    L.t += dt * this.speed; var u = c01(L.t / L.dur);
    this.pos = [L.from[0] + (L.to[0] - L.from[0]) * u, L.from[1] + (L.to[1] - L.from[1]) * u];
    this.lift = L.h * 4 * u * (1 - u);
    if (u >= 1) { this.leap = null; this.lift = 0; if (L.done) L.done(); }
  }
  this._update(dt);
  var fx = this.fx;
  if (fx) {
    fx.update(dt * this.speed);
    var g = this.camGoal || {}, wide = this.clip === 'cast' || this.clip === 'leap' || !!this.leap;
    var tg = [this.pos[0] + (g.dx || 0), wide ? 3.4 : 3.9, this.pos[1] + (g.dz || 0)], dist = g.dist || (wide ? 30 : 22);
    var k = Math.min(1, dt * 2.6);
    for (var i = 0; i < 3; i++) this.target[i] += (tg[i] - this.target[i]) * k;
    this.dist += (dist - this.dist) * k;
    if (g.pitch !== undefined) this.pitch += (g.pitch - this.pitch) * k * 0.6;
    if (g.yaw !== undefined && g.yawT > 0) { this.yaw += (g.yaw - this.yaw) * k; g.yawT -= dt; }
    var c = DOM_CLIPS[this.clip];
    if (!c.loop && this.time >= c.dur - 1e-3 && this.clip !== 'death' && !this.leap) this.setClip('idle');
  }
  this.render();
};

/* ============ FX: only what js/fx.js has — ring, burst, rise, P, ftext, shake, flashLight ============ */
var FXC = { blood: '#a8322a', red: '#b23a2e', eye: '#ff3030', fur: '#8a8d96', furD: '#6f727b', dust: '#6a5a48', white: '#ffffff', pale: '#e8e8e8', moon: '#ffe9a8', orange: '#ff9a4a' };
function fxc(h, a) { var c = mvHex(h); return [c[0], c[1], c[2], a === undefined ? 1 : a]; }
var FX_VS = 'attribute vec2 aCorner; attribute vec3 aCenter; attribute vec4 aSR; attribute vec4 aCol; attribute vec2 aShape;' +
  'uniform mat4 uVP; uniform vec3 uRight; uniform vec3 uUp; varying vec2 vUV; varying vec4 vCol; varying vec2 vSh;' +
  'void main(){ float c = cos(aSR.y), s = sin(aSR.y); vec2 q = vec2(aCorner.x*c - aCorner.y*s, aCorner.x*s + aCorner.y*c);' +
  ' vec3 p = aCenter + (uRight*q.x + uUp*q.y) * aSR.x; gl_Position = uVP * vec4(p, 1.0); vUV = aCorner; vCol = aCol; vSh = aShape; }';
var FX_FS = 'precision mediump float; varying vec2 vUV; varying vec4 vCol; varying vec2 vSh;' +
  'float bx(vec2 p, vec2 b){ vec2 d = abs(p) - b; return max(d.x, d.y); }' +
  'void main(){ vec2 p = vUV; float r = length(p); float a = 0.0; int sh = int(vSh.x + 0.5);' +
  ' if(sh==0){ a = exp(-r*r*3.4); }' +
  ' else if(sh==2){ float d = abs(p.x*p.y)*8.0; a = exp(-d*2.6)*smoothstep(1.0,0.15,r) + 0.9*exp(-r*r*14.0); }' +
  ' else if(sh==4){ a = 1.0 - smoothstep(0.7,0.8,abs(p.x)+abs(p.y)); }' +
  ' else if(sh==7){ a = smoothstep(0.16,0.0,abs(r-0.84)); }' +
  ' else { a = 1.0 - smoothstep(-0.02,0.03, bx(p, vec2(0.8))); }' +
  ' a = clamp(a, 0.0, 1.0); gl_FragColor = vec4(vCol.rgb * vCol.a * a, vCol.a * a); }';

function DomFX(v) {
  var gl = v.gl; this.v = v; v.fx = this;
  var pr = gl.createProgram();
  gl.attachShader(pr, mvShader(gl, gl.VERTEX_SHADER, FX_VS)); gl.attachShader(pr, mvShader(gl, gl.FRAGMENT_SHADER, FX_FS));
  ['aCorner', 'aCenter', 'aSR', 'aCol', 'aShape'].forEach(function (n, i) { gl.bindAttribLocation(pr, i, n); });
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  this.pr = pr; this.u = {};
  var self = this; ['uVP', 'uRight', 'uUp'].forEach(function (n) { self.u[n] = gl.getUniformLocation(pr, n); });
  this.MAXP = 2400; this.vb = gl.createBuffer(); this.ib = gl.createBuffer();
  var idx = new Uint16Array(this.MAXP * 6);
  for (var i = 0; i < this.MAXP; i++) { var b = i * 4; idx.set([b, b + 1, b + 2, b, b + 2, b + 3], i * 6); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  this.data = new Float32Array(this.MAXP * 4 * 15);
  this.pa = []; this.pb = []; this.mq = []; this.inst = []; this.texts = [];
  this.dummies = true; this.T = 0; this.eFlash = -9; this.aFlash = -9;
  this.shk = { a: 0, t: 0, d: 1 }; this.fl = { c: [0, 0, 0], t: 0, d: 1 };
  this.home = [[1.4, 3.8], [-3.6, 11.5], [5.2, 8.2]]; this.resetFoes();
}
DomFX.prototype.emit = function (o) {
  var arr = o.add === false ? this.pa : this.pb; if (arr.length > 1500) return;
  arr.push({ p: o.p.slice(), v: o.v || [0, 0, 0], g: o.g || 0, dr: o.drag || 0, life: o.life || 1, age: 0, s0: o.s0 || 0.5, s1: o.s1 === undefined ? (o.s0 || 0.5) : o.s1,
    ob: o.orbit || null, rot: o.rot || 0, rv: o.rv || 0, c0: o.c0, c1: o.c1 || o.c0, sh: o.shape || 0 });
};
DomFX.prototype.m = function (type, pos, s, col, opt) {
  opt = opt || {}; var q = opt.q || (opt.e ? mvQeuler(opt.e[0], opt.e[1], opt.e[2]) : [0, 0, 0, 1]);
  var k = typeof col === 'string' ? mvHex(col) : col.slice(0, 3);
  this.mq.push({ t: type, mat: mvTRS(pos, q), s: s, c: opt.add ? [k[0] * 0.58, k[1] * 0.58, k[2] * 0.58] : k, em: opt.em || 0, a: opt.a === undefined ? 1 : opt.a, add: !!opt.add });
};
DomFX.prototype.play = function (name, ctx) { var d = DomFX.defs[name]; if (!d) return; this.inst.push({ name: name, t: 0, acc: {}, dur: d.dur, d: d, ctx: ctx || {} }); };
DomFX.prototype.rate = function (inst, key, perSec, dt, fn) { inst.acc[key] = (inst.acc[key] || 0) + perSec * dt; var n = 0; while (inst.acc[key] >= 1 && n++ < 40) { inst.acc[key] -= 1; fn(); } };
DomFX.prototype.jointPos = function (n, off) {
  var v = this.v, m = v.W[v.jidx[n]]; if (!off) return [m[12], m[13], m[14]];
  var o = mvQrotV(mvMatQuat(m), off); return [m[12] + o[0], m[13] + o[1], m[14] + o[2]];
};
DomFX.prototype.hand = function (s) { return this.jointPos(s + 'LowerArm', [0, -1.75, 0.3]); };
DomFX.prototype.chest = function () { return this.jointPos('UpperTorso', [0, 1.1, 0.3]); };
DomFX.prototype.overHead = function () { return this.jointPos('Root', [0, 7.0, 0]); };

/* ---- the seven primitives ---- */
DomFX.prototype.ring = function (c, R, col, dur) { this.play('_ring', { c: c, R: R, col: col, dur: dur || 0.6 }); };
DomFX.prototype.burst = function (p, n, spd, cols, shapes, life, g, size, add) {
  for (var i = 0; i < n; i++) {
    var a1 = rr(0, 6.283), a2 = rr(-0.3, 1.2), sp = rr(spd * 0.4, spd), cv = cols[i % cols.length];
    this.emit({ p: p, v: [Math.cos(a1) * Math.cos(a2) * sp, Math.sin(a2) * sp, Math.sin(a1) * Math.cos(a2) * sp], drag: 1.2, g: g, life: rr(life * 0.6, life), s0: size, s1: size * 0.3, c0: fxc(cv, 1), c1: fxc(cv, 0), shape: shapes[i % shapes.length], rv: rr(-6, 6), add: add });
  }
};
DomFX.prototype.rise = function (c, col, dur, R) { this.play('_rise', { c: c, col: col, dur: dur || 0.7, R: R || 0.9 }); };
DomFX.prototype.P = function (p, v, col, life, size, g, shape) { this.emit({ p: p, v: v, g: g || 0, life: life, s0: size, s1: size * 0.6, c0: fxc(col, 1), c1: fxc(col, 0.2), shape: shape === undefined ? 9 : shape, rv: rr(-5, 5), add: false }); };
DomFX.prototype.ftext = function (p, text, col, dur) { this.texts.push({ p: p.slice(), text: text, col: col, age: 0, life: dur || 1.2 }); };
DomFX.prototype.shake = function (a, d) { this.shk = { a: a, t: 0, d: d || 0.3 }; };
DomFX.prototype.flashLight = function (col, I, d) { var c = mvHex(col); this.fl = { c: [c[0] * I, c[1] * I, c[2] * I], t: 0, d: d || 0.5 }; };
DomFX.prototype.shakeOff = function () { var s = this.shk, k = s.a * (1 - c01(s.t / s.d)); return k > 0 ? [rr(-k, k), rr(-k, k) * 0.6, rr(-k, k)] : [0, 0, 0]; };

DomFX.prototype.ringBoxes = function (c, R, n, w, h, col, a, y) {
  for (var i = 0; i < n; i++) { var an = i * 360 / n, rad = an * Math.PI / 180;
    this.m('box', [c[0] + R * Math.sin(rad), (c[1] || 0) + (y || 0), c[2] + R * Math.cos(rad)], [2 * Math.PI * R / n * 0.78, h, w], col, { e: [0, an, 0], em: 1, a: a, add: true }); }
};
/* ============ clips: the ten states the game already has (+ the free leap of ★2, which reuses the jump pose) ============ */
function vHunch(P, k) {   /* the brute stance: chest far forward, head low and pushed out, wide bent legs, heavy arms hanging in front */
  P('UpperTorso').r[0] += 30 * k; P('LowerTorso').r[0] += 6 * k; P('Head').r[0] -= 26 * k; P('Root').t[1] -= 0.22 * k; P('Root').t[2] -= 0.15 * k;
  P('RUpperLeg').r[0] -= 22 * k; P('LUpperLeg').r[0] -= 22 * k; P('RUpperLeg').r[2] -= 7 * k; P('LUpperLeg').r[2] += 7 * k;
  P('RLowerLeg').r[0] += 40 * k; P('LLowerLeg').r[0] += 40 * k; P('RFoot').r[0] -= 18 * k; P('LFoot').r[0] -= 18 * k; P('RFoot').r[2] += 7 * k; P('LFoot').r[2] -= 7 * k;
  P('RUpperArm').r[0] -= 4 * k; P('LUpperArm').r[0] -= 4 * k; P('RLowerArm').r[0] -= 22 * k; P('LLowerArm').r[0] -= 22 * k;
  P('RUpperArm').r[2] -= 12 * k; P('LUpperArm').r[2] += 12 * k; P('RUpperArm').r[1] += 14 * k; P('LUpperArm').r[1] -= 14 * k;
  P('Tail').r[0] += 8 * k;
}
function vLeapPose(P, wr, wa, wl, t, t0) {
  /* wr: crouch + roar, wa: airborne, wl: landing slash */
  vHunch(P, 1 + 0.7 * Math.max(wr, wl));
  P('Head').r[0] += -42 * wr - 10 * wa; P('RUpperArm').r[2] -= 24 * wr; P('LUpperArm').r[2] += 24 * wr;
  P('UpperTorso').r[0] += 26 * wa - 8 * wr;
  P('RUpperArm').r[0] += -95 * wa; P('LUpperArm').r[0] += -95 * wa; P('RLowerArm').r[0] += 20 * wa; P('LLowerArm').r[0] += 20 * wa;
  P('RUpperLeg').r[0] += 60 * wa; P('LUpperLeg').r[0] += 50 * wa; P('RLowerLeg').r[0] += 20 * wa; P('LLowerLeg').r[0] += 30 * wa;
  P('Tail').r[0] -= 30 * wa;
  P('RUpperArm').r[0] += KF(t - t0, [[0, 0], [0.12, -110], [0.22, -10], [0.35, 0]]) * wl;
}
var DOM_CLIPS = {
  idle: { dur: 1e6, loop: true, f: function (t, P, st, v, T) {
    vHunch(P, 1);
    var br = Math.sin(T * 2.1), look = Math.sin(T * 0.43) * 0.7 + Math.sin(T * 1.13 + 1) * 0.3, sh = Math.sin(T * 0.37);
    P('UpperTorso').r[0] += 3 * br; P('Root').t[1] += 0.04 * br; P('Root').r[2] = 2.5 * sh; P('UpperTorso').r[2] = -2 * sh;
    P('RUpperArm').r[2] -= 3 * br; P('LUpperArm').r[2] += 3 * br;
    P('Head').r[1] = 20 * look; P('Head').r[2] = 4 * Math.sin(T * 0.8); P('Head').r[0] += 4 * Math.sin(T * 0.6 + 2);
    var tw = Math.max(0, Math.sin(T * 0.9)) * Math.max(0, Math.sin(T * 7.3));
    P('RLowerArm').r[0] -= 8 * tw; P('LLowerArm').r[0] -= 6 * Math.max(0, Math.sin(T * 0.7 + 2)) * Math.max(0, Math.sin(T * 6.1));
    P('Tail').r[1] = 16 * Math.sin(T * 1.3); P('Tail').r[0] += 5 * Math.sin(T * 0.9);
  } },
  walk: { dur: 0.56, loop: true, f: function (t, P) {
    var ph = t / 0.56 * 6.2832, s = Math.sin(ph); vHunch(P, 1);
    P('UpperTorso').r[0] += 10; P('Head').r[0] -= 6;
    P('RUpperLeg').r[0] += 34 * s; P('LUpperLeg').r[0] -= 34 * s;
    P('RLowerLeg').r[0] += 24 * Math.sin(ph + 1.6); P('LLowerLeg').r[0] -= 24 * Math.sin(ph + 1.6);
    P('RUpperArm').r[0] -= 30 * s; P('LUpperArm').r[0] += 30 * s; P('RLowerArm').r[0] -= 10 + 10 * s; P('LLowerArm').r[0] -= 10 - 10 * s;
    P('UpperTorso').r[1] = 10 * s; P('LowerTorso').r[1] = -6 * s; P('UpperTorso').r[2] = 4 * Math.cos(ph);
    P('Root').t[1] += 0.22 * Math.abs(Math.cos(ph)) - 0.26; P('Tail').r[1] = -14 * s; P('Head').r[1] = -5 * s;
  } },
  /* claws, in turn: 0 right rake, 1 left rake, 2 both from above. Slow wind-up, very fast rake, heavy follow-through. Impact at 0.2 s */
  attack: { dur: 0.66, loop: false, f: function (t, P, st, v) {
    vHunch(P, 1);
    function ease(a, b, x) { x = c01((t - a) / (b - a)); return x; }
    var wind = t < 0.15 ? Math.sin(ease(0, 0.15) * Math.PI / 2) : 1 - Math.pow(ease(0.15, 0.21), 2.2);   /* ease-out up, whip-in down */
    var hit = t < 0.15 ? 0 : t < 0.21 ? Math.pow(ease(0.15, 0.21), 2.2) : 1 - ease(0.36, 0.66) * ease(0.36, 0.66) * (3 - 2 * ease(0.36, 0.66));
    var fol = t < 0.21 ? 0 : Math.sin(ease(0.21, 0.5) * Math.PI);
    function rake(S, sg) {
      var U = P(S + 'UpperArm'), Lo = P(S + 'LowerArm');
      U.r[0] += -135 * wind - 50 * hit + 18 * fol; U.r[2] += sg * (-48 * wind + 38 * hit + 22 * fol); U.r[1] += sg * (-20 * wind + 20 * hit);
      Lo.r[0] += -55 * wind + 18 * hit;
    }
    if (v === 0) { rake('R', 1); P('LUpperArm').r[0] += 24 * hit; P('LUpperArm').r[2] += 10 * hit; }
    if (v === 1) { rake('L', -1); P('RUpperArm').r[0] += 24 * hit; P('RUpperArm').r[2] -= 10 * hit; }
    if (v === 2) {
      ['R', 'L'].forEach(function (S, i) { var U = P(S + 'UpperArm'), Lo = P(S + 'LowerArm'), sg = i ? -1 : 1;
        U.r[0] += -160 * wind - 42 * hit + 20 * fol; U.r[2] += sg * (-26 * wind + 16 * hit); Lo.r[0] += 18 * wind + 22 * hit; });
      P('UpperTorso').r[0] += -22 * wind + 24 * hit; P('Root').t[1] += 0.16 * wind - 0.32 * hit;
    } else {
      var tw = v === 0 ? 1 : -1;
      P('UpperTorso').r[1] = tw * (-34 * wind + 30 * hit + 8 * fol); P('LowerTorso').r[1] = tw * (-10 * wind + 12 * hit);
      P('UpperTorso').r[0] += -8 * wind + 12 * hit; P('UpperTorso').r[2] = tw * (6 * wind - 6 * hit);
    }
    P('Head').r[0] += -14 * wind + 16 * hit; P('Head').r[1] = (v === 1 ? 1 : v === 0 ? -1 : 0) * 10 * hit;
    var step = v === 1 ? 'L' : 'R';
    P(step + 'UpperLeg').r[0] -= 28 * hit; P(step + 'LowerLeg').r[0] += 12 * hit; P((step === 'R' ? 'L' : 'R') + 'UpperLeg').r[0] += 14 * hit;
    P('Root').t[2] = -0.12 * wind + 0.6 * hit; P('Tail').r[0] -= 18 * hit; P('Tail').r[1] = (v === 0 ? 20 : v === 1 ? -20 : 0) * hit;
  } },
  cast: { dur: 1.3, loop: false, f: function (t, P) {
    vLeapPose(P, KF(t, [[0, 0], [0.25, 1], [0.45, 1], [0.55, 0]]), KF(t, [[0.42, 0], [0.55, 1], [0.88, 1], [0.98, 0]]), KF(t, [[0.88, 0], [0.98, 1], [1.3, 0]]), t, 0.95);
  } },
  leap: { dur: 0.85, loop: false, f: function (t, P) {
    vLeapPose(P, 0, KF(t, [[0.05, 0], [0.15, 1], [0.55, 1], [0.65, 0]]), KF(t, [[0, 0.4], [0.08, 0], [0.55, 0], [0.65, 1], [0.85, 0]]), t, 0.55);
  } },
  hit: { dur: 0.45, loop: false, f: function (t, P) {
    vHunch(P, 1);
    P('Root').t[2] = KF(t, [[0, 0], [0.08, -0.3], [0.45, 0]]); P('Head').r[0] += KF(t, [[0, 0], [0.08, -24], [0.45, 0]]);
    P('UpperTorso').r[0] += KF(t, [[0, 0], [0.08, -14], [0.45, 0]]);
  } },
  stun: { dur: 2.0, loop: true, f: function (t, P) {
    var s = Math.sin(t / 2 * 6.2832); vHunch(P, 0.6);
    P('Head').r[0] += 16; P('Head').r[2] = 10 * s; P('Root').r[2] = 3 * s;
    P('RUpperArm').r[0] += 12; P('LUpperArm').r[0] += 12; P('RLowerArm').r[0] += 14; P('LLowerArm').r[0] += 14; P('Tail').r[0] += 20;
  } },
  knock: { dur: 2.2, loop: false, f: function (t, P) {
    var w = KF(t, [[0, 0], [0.36, 1], [1.3, 1], [2.2, 0]]); vHunch(P, 1 - w);
    P('Root').r[0] = -85 * w; P('Root').t[1] += KF(t, [[0, 0], [0.18, 0.5], [0.36, -2.25], [0.52, -2.1], [0.68, -2.25], [1.3, -2.25], [2.2, 0]]);
    P('Root').t[2] = KF(t, [[0, 0], [0.36, -1.6], [1.3, -1.6], [2.2, 0]]);
    P('RUpperArm').r[0] -= 110 * w; P('LUpperArm').r[0] -= 110 * w; P('RUpperArm').r[2] -= 20 * w; P('LUpperArm').r[2] += 20 * w;
    P('RUpperLeg').r[0] -= 40 * w; P('LUpperLeg').r[0] -= 30 * w; P('Head').r[0] += 20 * w; P('Tail').r[0] -= 55 * w;
  } },
  jump: { dur: 0.9, loop: false, f: function (t, P) {
    vHunch(P, 1);
    P('Root').t[1] += KF(t, [[0, 0], [0.16, -0.35], [0.38, 1.9], [0.58, 0], [0.7, -0.3], [0.9, 0]]);
    var tk = KF(t, [[0, 0], [0.16, 0.4], [0.38, 1], [0.58, 0.2], [0.7, 0.5], [0.9, 0]]);
    P('RUpperLeg').r[0] -= 50 * tk; P('LUpperLeg').r[0] -= 50 * tk; P('RLowerLeg').r[0] += 70 * tk; P('LLowerLeg').r[0] += 70 * tk;
    var up = KF(t, [[0, 0], [0.18, 0], [0.36, 1], [0.6, 1], [0.9, 0]]);
    P('RUpperArm').r[0] -= 120 * up; P('LUpperArm').r[0] -= 120 * up; P('Head').r[0] -= 14 * up; P('Tail').r[0] -= 25 * up;
  } },
  victory: { dur: 2.4, loop: true, f: function (t, P) {
    var s = Math.sin(t / 2.4 * 6.2832); vHunch(P, 0.5);
    P('Head').r[0] = -52 + 3 * s; P('UpperTorso').r[0] = -10;
    P('RUpperArm').r[0] -= 30; P('LUpperArm').r[0] -= 30; P('RUpperArm').r[2] -= 40; P('LUpperArm').r[2] += 40; P('RLowerArm').r[0] -= 30; P('LLowerArm').r[0] -= 30;
    P('Tail').r[1] = 10 * s;
  } },
  death: { dur: 1.7, loop: false, f: function (t, P) {
    var w = KF(t, [[0, 0], [0.25, 0], [1.0, 1]]); vHunch(P, 1 - w);
    P('Head').r[0] += KF(t, [[0, 0], [0.25, -20], [1.0, -30]]);
    P('Root').r[0] = KF(t, [[0, 0], [0.25, -8], [1.0, 88]]);
    P('Root').t[1] += KF(t, [[0, 0], [0.25, 0], [1.0, -2.3], [1.12, -2.18], [1.25, -2.3]]);
    P('Root').t[2] = 0.6 * w;
    P('RUpperArm').r[0] -= 150 * w; P('LUpperArm').r[0] -= 150 * w; P('RUpperArm').r[2] -= 14 * w; P('LUpperArm').r[2] += 14 * w;
    P('Tail').r[0] -= 60 * w;
  } }
};

/* ============ foes, bleed, leaps ============ */
DomFX.prototype.resetFoes = function () {
  this.foes = this.home.map(function (h) { return { p: h.slice(), alive: true, dieT: 0, bleed: null, flash: -9 }; });
  this.cur = null; this.later = [];
};
DomFX.prototype.dist = function (f) { var v = this.v; return Math.hypot(f.p[0] - v.pos[0], f.p[1] - v.pos[1]); };
DomFX.prototype.farthest = function () { var b = null, bd = -1, self = this; this.foes.forEach(function (f) { if (f.alive && self.dist(f) > bd) { bd = self.dist(f); b = f; } }); return b; };
DomFX.prototype.nearest = function (from, skip) { var b = null, bd = 1e9; this.foes.forEach(function (f) { if (!f.alive || f === skip) return; var d = Math.hypot(f.p[0] - from[0], f.p[1] - from[1]); if (d < bd) { bd = d; b = f; } }); return b; };
DomFX.prototype.faceTo = function (f) { var v = this.v; v.face = Math.atan2(f.p[0] - v.pos[0], f.p[1] - v.pos[1]) * 180 / Math.PI; };
DomFX.prototype.fchest = function (f) { return [f.p[0], 2.6, f.p[1]]; };
DomFX.prototype.leapTo = function (f, free) {
  var v = this.v, self = this; if (!f) return;
  this.faceTo(f);
  var dx = f.p[0] - v.pos[0], dz = f.p[1] - v.pos[1], L = Math.hypot(dx, dz) || 1, to = [f.p[0] - dx / L * 1.8, f.p[1] - dz / L * 1.8];
  this.burst([v.pos[0], 0.3, v.pos[1]], 16, 4, [FXC.dust, FXC.furD], [9], 0.6, -3, 0.24, false);
  v.leap = { from: v.pos.slice(), to: to, t: 0, dur: 0.5, h: 1.2 + L * 0.18, done: function () { self.land(f, free); } };
};
DomFX.prototype.land = function (f, free) {
  var v = this.v; this.cur = f;
  this.burst([v.pos[0], 0.3, v.pos[1]], 14, 4, [FXC.dust, FXC.furD], [9], 0.6, -3, 0.24, false);
  if (!f.alive) return;
  var c = this.fchest(f);
  this.burst(c, 22, 8, [FXC.red, FXC.blood, FXC.white], [4, 2, 9], 0.5, -4, 0.3);
  this.shake(0.2, 0.25); f.flash = this.T;
  f.bleed = { t: 0, dur: 3, tr: false, acc: {} };
};
DomFX.prototype.kill = function (f, byHim) {
  var self = this, v = this.v; if (!f || !f.alive) return;
  f.alive = false; f.dieT = this.T;
  this.burst(this.fchest(f), 18, 6, [FXC.red, FXC.blood, FXC.white], [4, 9], 0.6, -6, 0.3, false);
  this.ftext([f.p[0], 5.2, f.p[1]], '✕', FXC.white, 0.9);
  if (f.bleed && v.star >= 3 && !f.bleed.tr) {
    var n = this.nearest(f.p, f);
    if (n) this.play('spread', { from: f, to: n });
  }
  f.bleed = null;
  if (byHim && v.star >= 2) this.later.push({ t: 0.35, fn: function () { var g = self.farthest(); if (g) { v.setClip('leap'); self.leapFree = g; } } });
};
DomFX.prototype.applyBleedTick = function (f, I, dt) {
  var self = this, c = this.fchest(f);
  this.rate(f.bleed, 'd', 7, dt, function () { self.P([c[0] + rr(-0.6, 0.6), c[1] + rr(-0.8, 0.6), c[2] + rr(-0.5, 0.5)], [rr(-0.3, 0.3), rr(-0.5, 0.2), rr(-0.3, 0.3)], Math.random() < 0.6 ? FXC.blood : FXC.red, 0.9, rr(0.12, 0.2), -6, 9); });
  var s = Math.floor(f.bleed.t);
  if (s !== f.bleed.sec) { f.bleed.sec = s; this.burst(c, 8, 3, [FXC.blood, FXC.red], [9, 4], 0.6, -7, 0.2, false); }
};
DomFX.prototype.tryCC = function () { return true; };
/* claw slashes: each claw tip leaves a ribbon that tapers and fades within ~0.2 s */
DomFX.prototype.slashPoint = function (s) {
  this.trails = this.trails || {};
  for (var k = 0; k < 3; k++) {
    var key = s + k, p = this.jointPos(s + 'LowerArm', [(k - 1) * 0.26, -2.45, 0.42]);
    var tr = this.trails[key] || (this.trails[key] = []);
    tr.push({ p: p, t: this.T });
  }
};
DomFX.prototype.drawTrails = function () {
  if (!this.trails) return; var T = this.T, st = this.v.star, self = this, LIFE = 0.2;
  var core = st >= 3 ? '#ffd0c8' : '#ffffff', edge = st >= 3 ? FXC.eye : '#9fb4ff';
  for (var key in this.trails) {
    var tr = this.trails[key];
    while (tr.length && T - tr[0].t > LIFE) tr.shift();
    for (var i = 1; i < tr.length; i++) {
      var a = tr[i - 1], b = tr[i], d = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-3) continue;
      var age = 1 - (T - b.t) / LIFE, q = mvSwing([0, 1, 0], [d[0] / L, d[1] / L, d[2] / L]), mid = [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2, (a.p[2] + b.p[2]) / 2];
      self.m('box', mid, [0.34 * age, L * 1.1, 0.06], edge, { q: q, em: 1, a: 0.55 * age, add: true });
      self.m('box', mid, [0.12 * age, L * 1.1, 0.05], core, { q: q, em: 1, a: 0.95 * age, add: true });
    }
  }
};
/* eyes: a small light that streaks behind the eyes when the head moves */
DomFX.prototype.eyeTrail = function () {
  var v = this.v, st = v.star, col = st >= 3 ? FXC.eye : '#ffd23a', self = this;
  if (v.clip === 'death' && v.time > 1.2) return;
  this.eyePrev = this.eyePrev || {};
  ['R', 'L'].forEach(function (s) {
    var e = self.jointPos('Head', [s === 'R' ? -0.43 : 0.43, 1.13, 0.74]), pr = self.eyePrev[s];
    self.emit({ p: e, life: 0.05, s0: st >= 3 ? 0.42 : 0.3, c0: fxc(col, st >= 3 ? 0.32 : 0.18), shape: 0 });
    if (pr) {
      var d = Math.hypot(e[0] - pr[0], e[1] - pr[1], e[2] - pr[2]), n = Math.min(8, Math.floor(d / 0.06));
      for (var i = 1; i <= n; i++) { var u = i / (n + 1); self.emit({ p: vlerp(pr, e, u), life: 0.28, s0: st >= 3 ? 0.24 : 0.17, s1: 0.02, c0: fxc(col, st >= 3 ? 0.8 : 0.55), c1: fxc(col, 0), shape: 0 }); }
    }
    self.eyePrev[s] = e;
  });
};

DomFX.defs = {
  _ring: { dur: 9, upd: function (fx, I) { var X = I.ctx, x = I.t / X.dur; if (x >= 1) { I.dead = 1; return; } var r = X.R * (0.25 + 0.75 * eOut(x)), a = 1 - x;
    fx.m('cyl', [X.c[0], 0.06, X.c[2]], [r * 2, 0.04, r * 2], X.col, { em: 1, a: 0.3 * a, add: true });
    fx.ringBoxes([X.c[0], 0, X.c[2]], r, Math.max(16, Math.round(r * 12)), 0.2, 0.1, X.col, a, 0.1); } },
  _rise: { dur: 9, upd: function (fx, I, dt) { var X = I.ctx; if (I.t >= X.dur) { I.dead = 1; return; }
    fx.rate(I, 'r', 60, dt, function () { var a = rr(0, 6.28), r = rr(0, X.R); fx.emit({ p: [X.c[0] + r * Math.cos(a), 0.2, X.c[2] + r * Math.sin(a)], v: [0, rr(3, 6), 0], drag: 0.6, life: rr(0.6, 1.0), s0: rr(0.18, 0.3), s1: 0.04, c0: fxc(X.col, 1), c1: fxc(X.col, 0), shape: Math.random() < 0.5 ? 2 : 0 }); }); } },
  /* Q: crouch and snarl, then the 0.5 s leap at the farthest foe; fur P trail in the air */
  q: { dur: 1.3, upd: function (fx, I, dt) {
    var X = I.ctx;
    if (I.t > 0.45 && !X.l) { X.l = 1; fx.leapTo(fx.farthest(), false); }
    if (fx.v.leap) { var p = fx.jointPos('UpperTorso', [0, 0.6, -0.6]); fx.rate(I, 'tr', 50, dt, function () { fx.P([p[0] + rr(-0.4, 0.4), p[1] + rr(-0.4, 0.4), p[2] + rr(-0.4, 0.4)], [rr(-0.4, 0.4), rr(-0.2, 0.4), rr(-0.4, 0.4)], Math.random() < 0.5 ? FXC.fur : FXC.furD, 0.5, rr(0.14, 0.24), -1, 9); }); }
  } },
  leapFx: { dur: 0.85, upd: function (fx, I, dt) {
    var X = I.ctx;
    if (I.t > 0.1 && !X.l) { X.l = 1; fx.leapTo(fx.leapFree || fx.farthest(), true); fx.leapFree = null; }
    if (fx.v.leap) { var p = fx.jointPos('UpperTorso', [0, 0.6, -0.6]); fx.rate(I, 'tr', 50, dt, function () { fx.P([p[0] + rr(-0.4, 0.4), p[1] + rr(-0.4, 0.4), p[2] + rr(-0.4, 0.4)], [rr(-0.4, 0.4), rr(-0.2, 0.4), rr(-0.4, 0.4)], Math.random() < 0.5 ? FXC.fur : FXC.furD, 0.5, rr(0.14, 0.24), -1, 9); }); }
  } },
  spread: { dur: 1.0, upd: function (fx, I, dt) {
    var X = I.ctx, a = fx.fchest(X.from), b = fx.fchest(X.to), t = I.t;
    if (t < 0.6) fx.rate(I, 'p', 50, dt, function () { var u = c01(t / 0.6 + rr(-0.1, 0.05)), p = vlerp(a, b, u); p[1] += 1.2 * Math.sin(Math.PI * u); fx.P(p, [rr(-0.3, 0.3), rr(-0.3, 0.3), rr(-0.3, 0.3)], Math.random() < 0.6 ? FXC.blood : FXC.red, 0.4, 0.18, 0, 4); });
    if (t >= 0.6 && !X.d) { X.d = 1; if (X.to.alive) { fx.ring([X.to.p[0], 0, X.to.p[1]], 1.6, FXC.red, 0.5); X.to.bleed = { t: 0, dur: 3, tr: true, acc: {} }; X.to.flash = fx.T; } }
  } },
  attackHit: { dur: 0.6, upd: function (fx, I, dt) {
    var X = I.ctx, v = fx.v, st = v.star;
    if (I.t < 0.12) return;
    if (I.t > 0.13 && I.t < 0.4) { var hs = v.atk === 1 ? ['L'] : v.atk === 0 ? ['R'] : ['R', 'L']; hs.forEach(function (s) { fx.slashPoint(s); }); }
    if (X.d || I.t < 0.2) return; X.d = 1;
    var f = X.f; if (!f || !f.alive || fx.dist(f) > 3.4) return;
    var c = fx.fchest(f);
    fx.burst(c, 14, 7, [FXC.white, FXC.pale, FXC.red], [2, 4], 0.35, 0, 0.3);
    fx.burst(c, 8, 5, [FXC.blood, FXC.red], [9], 0.6, -7, 0.2, false);
    fx.ftext([f.p[0], 5.2, f.p[1]], String([0, 58, 96, 158][st]), FXC.white);
    f.flash = fx.T; fx.shake(v.atk === 2 ? 0.16 : 0.1, 0.18); fx.flashLight(FXC.eye, 0.12, 0.15); fx.cur = f;
    if (f.bleed) fx.rise([v.pos[0], 0, v.pos[1]], FXC.eye, 0.4, 0.9);
    if (X.kill) fx.kill(f, true);
  } },
  hitFx: { dur: 0.45, upd: function (fx, I) { var X = I.ctx; if (X.d) return; X.d = 1; fx.burst(fx.chest(), 14, 7, [FXC.orange, FXC.white, FXC.red], [4, 2], 0.45, 0, 0.3); fx.shake(0.14, 0.25); } },
  jumpFx: { dur: 0.9, upd: function (fx, I) { var X = I.ctx, v = fx.v; if (!X.d && I.t > 0.58) { X.d = 1; fx.burst([v.pos[0], 0.3, v.pos[1]], 14, 4, [FXC.dust, FXC.furD], [9], 0.6, -3, 0.24, false); } } },
  knockFx: { dur: 2.2, upd: function (fx, I) { var X = I.ctx, v = fx.v; if (!X.h) { X.h = 1; fx.burst(fx.chest(), 14, 7, [FXC.orange, FXC.white], [4, 2], 0.4, 0, 0.3); fx.shake(0.18, 0.3); }
    if (!X.d && I.t > 0.38) { X.d = 1; var b = fx.jointPos('Root'); fx.burst([b[0], 0.3, b[2]], 20, 5, [FXC.dust, FXC.furD], [9], 0.7, -3, 0.26, false); fx.shake(0.12, 0.2); } } },
  deathFx: { dur: 1.7, upd: function (fx, I) { var X = I.ctx; if (!X.d && I.t > 1.0) { X.d = 1; var b = fx.jointPos('Root'); fx.burst([b[0], 0.3, b[2]], 24, 5, [FXC.dust, FXC.furD], [9], 0.8, -3, 0.26, false); fx.shake(0.16, 0.3); } } }
};
DomFX.prototype.onClip = function (name) {
  var v = this.v;
  this.inst = this.inst.filter(function (I) { return I.name.charAt(0) === '_' || I.name === 'spread'; });
  if (name !== 'leap' && name !== 'cast') { v.leap = null; v.lift = 0; }
  var map = { cast: 'q', leap: 'leapFx', hit: 'hitFx', jump: 'jumpFx', knock: 'knockFx', death: 'deathFx' };
  if (map[name]) this.play(map[name]);
  if (name === 'attack') {
    var f = (this.cur && this.cur.alive && this.dist(this.cur) < 3.4) ? this.cur : this.nearest(v.pos);
    if (f && this.dist(f) < 3.4) this.faceTo(f);
    this.play('attackHit', { f: f, kill: !!this.killNext }); this.killNext = false;
  }
  v.camGoal = name === 'attack' ? { yaw: v.face + 55, yawT: 1.2, pitch: 12 } : { pitch: name === 'cast' || name === 'leap' ? 22 : 12 };
};
DomFX.prototype.update = function (dt) {
  dt = Math.min(dt, 1 / 20); this.T += dt; this.mq.length = 0;
  var i, self = this, v = this.v;
  this.eyeTrail();
  for (i = this.later.length - 1; i >= 0; i--) { var L = this.later[i]; L.t -= dt; if (L.t <= 0) { this.later.splice(i, 1); L.fn(); } }
  this.foes.forEach(function (f) { if (f.bleed) { f.bleed.t += dt; self.applyBleedTick(f, null, dt); if (f.bleed.t >= f.bleed.dur) f.bleed = null; } });
  for (i = this.inst.length - 1; i >= 0; i--) {
    var I = this.inst[i]; I.t += dt;
    if (I.t > I.dur || I.dead) { this.inst.splice(i, 1); continue; }
    I.d.upd(this, I, dt);
    if (I.dead) this.inst.splice(i, 1);
  }
  this.shk.t += dt; this.fl.t += dt;
  var fk = 1 - c01(this.fl.t / this.fl.d); v.flash = [this.fl.c[0] * fk, this.fl.c[1] * fk, this.fl.c[2] * fk];
  for (i = this.texts.length - 1; i >= 0; i--) { var tx = this.texts[i]; tx.age += dt; tx.p[1] += dt * 1.4; if (tx.age >= tx.life) this.texts.splice(i, 1); }
  this.drawTrails();
  [this.pa, this.pb].forEach(function (arr) {
    for (var j = arr.length - 1; j >= 0; j--) {
      var p = arr[j]; p.age += dt;
      if (p.age >= p.life) { arr[j] = arr[arr.length - 1]; arr.pop(); continue; }
      p.v[1] += p.g * dt; var dm = Math.max(0, 1 - p.dr * dt); p.v[0] *= dm; p.v[1] *= dm; p.v[2] *= dm;
      p.p[0] += p.v[0] * dt; p.p[1] += p.v[1] * dt; p.p[2] += p.v[2] * dt; p.rot += p.rv * dt;
      if (p.p[1] < 0.06 && p.g < 0) { p.p[1] = 0.06; p.v[0] *= 0.5; p.v[1] = 0; p.v[2] *= 0.5; }
    }
  });
};
DomFX.prototype.pack = function (arr) {
  var D = this.data, o = 0, n = Math.min(arr.length, this.MAXP), cx = [-1, 1, 1, -1], cy = [-1, -1, 1, 1];
  for (var i = 0; i < n; i++) {
    var p = arr[i], tt = c01(p.age / p.life);
    var s = p.s0 + (p.s1 - p.s0) * tt, a = p.c0[3] + (p.c1[3] - p.c0[3]) * tt, fade = Math.min(1, tt * 8) * Math.min(1, (1 - tt) * 4);
    var r = p.c0[0] + (p.c1[0] - p.c0[0]) * tt, g = p.c0[1] + (p.c1[1] - p.c0[1]) * tt, b = p.c0[2] + (p.c1[2] - p.c0[2]) * tt;
    for (var c = 0; c < 4; c++) { D[o++] = cx[c]; D[o++] = cy[c]; D[o++] = p.p[0]; D[o++] = p.p[1]; D[o++] = p.p[2]; D[o++] = s; D[o++] = p.rot; D[o++] = tt; D[o++] = 0; D[o++] = r; D[o++] = g; D[o++] = b; D[o++] = a * fade; D[o++] = p.sh; D[o++] = 0; }
  }
  return n;
};
DomFX.prototype.draw = function () {
  var v = this.v, gl = v.gl, q = this.mq, i, o;
  gl.useProgram(v.pr); gl.uniformMatrix4fv(v.u.uVP, false, v.vp);
  gl.cullFace(gl.BACK);
  for (i = 0; i < q.length; i++) { o = q[i]; if (o.a >= 0.999 && !o.add) { v._a = 1; v._draw(o.t === 'cyl' ? v.cyl : v.box, o.mat, o.s, o.c, o.em, false); } }
  gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  for (i = 0; i < q.length; i++) {
    o = q[i]; if (o.a >= 0.999 && !o.add) continue;
    if (o.add) gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    v._a = o.a; v._draw(o.t === 'cyl' ? v.cyl : v.box, o.mat, o.s, o.c, o.em, false);
  }
  v._a = 1; gl.enable(gl.CULL_FACE);
  gl.useProgram(this.pr); gl.uniformMatrix4fv(this.u.uVP, false, v.vp);
  var vm = v.view; gl.uniform3f(this.u.uRight, vm[0], vm[4], vm[8]); gl.uniform3f(this.u.uUp, vm[1], vm[5], vm[9]);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
  var passes = [[this.pa, gl.ONE, gl.ONE_MINUS_SRC_ALPHA], [this.pb, gl.ONE, gl.ONE]], sz = [2, 3, 4, 4, 2], offB = [0, 8, 20, 36, 52];
  for (var pi = 0; pi < 2; pi++) {
    var n = this.pack(passes[pi][0]); if (!n) continue;
    gl.blendFunc(passes[pi][1], passes[pi][2]);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, n * 60), gl.DYNAMIC_DRAW);
    for (var a = 0; a < 5; a++) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, sz[a], gl.FLOAT, false, 60, offB[a]); }
    gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
  }
  gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);
  gl.depthMask(true); gl.disable(gl.BLEND);
};
/* ftext goes on the 2D canvas laid over the 3D one */
DomFX.prototype.drawText = function (cv) {
  if (!cv) return; var g = cv.getContext('2d'), v = this.v, M = v.vp; if (!g || !M) return;
  g.clearRect(0, 0, cv.width, cv.height);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (var i = 0; i < this.texts.length; i++) {
    var t = this.texts[i], p = t.p, x = M[0]*p[0] + M[4]*p[1] + M[8]*p[2] + M[12], y = M[1]*p[0] + M[5]*p[1] + M[9]*p[2] + M[13], w = M[3]*p[0] + M[7]*p[1] + M[11]*p[2] + M[15];
    if (w <= 0) continue;
    var sx = (x / w * 0.5 + 0.5) * cv.width, sy = (1 - (y / w * 0.5 + 0.5)) * cv.height, k = t.age / t.life;
    var sc = 1 + 0.35 * (1 - c01(t.age / 0.15));
    g.globalAlpha = 1 - sst(0.7, 1, k);
    g.font = '700 ' + Math.round(46 * sc) + "px 'Philosopher', serif";
    g.lineWidth = 8; g.strokeStyle = 'rgba(24,14,6,0.9)'; g.strokeText(t.text, sx, sy);
    g.fillStyle = t.col; g.fillText(t.text, sx, sy);
  }
  g.globalAlpha = 1;
};
DomFX.prototype.drawDummies = function () {
  var T = this.T, self = this;
  function mix(c, f, k) { return [c[0] + (f[0] - c[0]) * k, c[1] + (f[1] - c[1]) * k, c[2] + (f[2] - c[2]) * k]; }
  this.foes.forEach(function (f) {
    var fe = c01(1 - (T - f.flash) / 0.35), hay = mix(mvHex('#b89a5e'), [1, 0.55, 0.45], fe), hay2 = mix(mvHex('#c9ad74'), [1, 0.55, 0.45], fe), wd = mvHex('#5a3e26');
    var fall = f.alive ? 0 : eOut((T - f.dieT) / 0.6) * 84, q = mvQaxis([1, 0, 0], fall), a = f.alive ? 1 : 1;
    if (f.bleed) { hay = mix(hay, mvHex('#a8322a'), 0.25); hay2 = mix(hay2, mvHex('#a8322a'), 0.25); }
    var base = [f.p[0], 0, f.p[1]];
    function B(off, s, col) { var o = mvQrotV(q, off); self.m('box', [base[0] + o[0], base[1] + o[1], base[2] + o[2]], s, col, { q: q }); }
    self.m('cyl', [base[0], 0.12, base[2]], [2.0, 0.24, 2.0], wd);
    B([0, 1.8, 0], [0.45, 3.4, 0.45], wd); B([0, 2.6, 0], [1.5, 1.8, 0.95], hay); B([0, 4.0, 0], [1.0, 1.0, 1.0], hay2); B([0, 3.1, 0], [3.2, 0.42, 0.42], wd);
  });
};
/* gallery: each primitive on its own */
DomFX.prototype.demo = function (k) {
  var v = this.v, c = this.chest(), h = this.hand('R'), feet = [v.pos[0], 0, v.pos[1]];
  if (k === 'ring') this.ring(feet, 2.6, FXC.red, 0.6);
  if (k === 'burst') this.burst(c, 24, 7, [FXC.red, FXC.blood, FXC.white], [4, 2, 9], 0.6, -4, 0.28);
  if (k === 'rise') this.rise(feet, FXC.eye, 0.7, 1.0);
  if (k === 'P') for (var i = 0; i < 20; i++) this.P([h[0] + rr(-0.3, 0.3), h[1], h[2] + rr(-0.3, 0.3)], [rr(-0.5, 0.5), rr(-0.5, 0.4), rr(-0.5, 0.5)], i % 2 ? FXC.blood : FXC.red, 0.9, 0.16, -6, 9);
  if (k === 'ftext') this.ftext(this.overHead(), String([0, 58, 96, 158][v.star]), FXC.white);
  if (k === 'shake') this.shake(0.3, 0.4);
  if (k === 'flashLight') this.flashLight(FXC.eye, 0.35, 0.6);
};

const MODELS={[heroId]:model};
const info={[heroId]:metadata};
const clips={idle:'Спокій',walk:'Хода',attack:'Атака',cast:'Каст Q',hit:'Влучання',stun:'Оглушення',knock:'Відкидання',jump:'Стрибок',victory:'Перемога',death:'Смерть'};
let holdEnd=true;
let training={enabled:true,preset:'auto',distance:3.6,cache:'',contact:null,shapes:[],mouseAlliance:1,mouseIsolated:true,mouseKill:false};
let id='zmey',star=1,clip='idle',clock=0,amb=0,paused=false,loop=false,speed=1,auto=false,viewer,threeView=null,backend='webgl',raf,last=0,attackIndex=0,particles=[],flash=0,spawned=false;
const durations={idle:3,walk:.85,attack:.9,cast:1.8,hit:.5,stun:1.8,knock:1.2,jump:1.05,victory:2.4,death:1.7},loops=['idle','walk','stun','victory'];
const state={yaw:28,pitch:14,zoom:1};
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function dragonHeads(){return ['C','L','R'].slice(0,star)}
function shotRelease(head){return .34+dragonHeads().indexOf(head)*.16}
function shotPhase(p,head){return .45+(p-shotRelease(head))*.31/.23}
function dragonTargetX(head){return clip==='cast'&&star===3?(head==='L'?3.6:head==='R'?-3.6:0):0}
function poseDragon(t,T){let P=viewer.pose;const joint=(n)=>P[viewer.jidx[n]], r=(n,i,v)=>joint(n).r[i]+=v, tr=(n,i,v)=>joint(n).t[i]+=v;
 for(let i=0;i<viewer.J.length;i++){P[i].r=[...(MODELS.zmey.baseEuler[viewer.J[i].n]||[0,0,0])];P[i].t=[0,0,0]}
 let br=Math.sin(T*2.2), w=Math.sin(T*1.1),alive=clip==='death'?1-sst(.15,.80,t/durations.death):1;tr('Root',1,.075*br*alive);r('LowerTorso',2,1.5*w*alive);r('UpperTorso',0,2.4*br*alive);r('UpperTorso',1,1.4*w*alive);for(const [wing,sg] of [['WingL',1],['WingR',-1]]){r(wing,2,sg*(3.0*Math.sin(T*1.65+sg*.6))*alive);r(wing,1,sg*(2.5*Math.sin(T*1.2+1))*alive);}
 for(let [i,h] of ['C','L','R'].entries()){let phase=i*1.91;let focus=clip==='idle'?1:0.38;r('Neck'+h,0,4.0*Math.sin(T*1.7+phase)*alive);r('Neck'+h,1,3.2*Math.sin(T*.93+phase)*focus*alive);r('Neck'+h+'Mid',0,3*Math.sin(T*1.7+phase-.8)*alive);r('Neck'+h+'Mid',2,2.5*Math.sin(T*1.08+phase)*alive);r('Head'+h,1,7*Math.sin(T*.82+phase-.7)*focus*alive);r('Head'+h,2,2.7*Math.sin(T*1.4+phase)*alive);r('Head'+h,0,-2.5*Math.sin(T*1.7+phase-1.1)*alive);r('Jaw'+h,0,(1.7+1.7*Math.sin(T*2+phase))*alive)}
 const heads=['C','L','R'].slice(0,star);let p=t/durations[clip];let k=0;
 if(clip==='walk'){let q=t/durations.walk*Math.PI*2;for(let s of ['L','R'])for(let a of ['Front','Back']){let n=s+a,ph=q+((s==='L')===(a==='Front')?0:Math.PI), swing=Math.sin(ph);r(n,0,29*swing);r(n+'Shin',0,32*Math.max(0,-Math.cos(ph)));r(n+'Foot',0,-17*swing)}tr('Root',1,.14*Math.abs(Math.sin(q)));r('UpperTorso',1,4.5*Math.sin(q));r('LowerTorso',2,3.8*Math.sin(q));r('UpperTorso',2,-3.1*Math.sin(q));for(const [wing,sg] of [['WingL',1],['WingR',-1]])r(wing,2,sg*5*Math.sin(q-.5));for(let h of heads)r('Neck'+h+'Mid',0,4*Math.cos(q-.5));}
 if(clip==='attack'||clip==='cast'){let isQ=clip==='cast',wind=KF(p,[[0,0],[.28,1],[.46,0],[1,0]]),hit=KF(p,[[0,0],[.29,0],[.46,1],[isQ?.78:.62,1],[1,0]]);r('UpperTorso',0,-16*wind+10*hit);tr('Root',2,-.27*wind+.30*hit);tr('Root',1,-.12*wind+.07*hit);r('LowerTorso',0,5*wind-4*hit);let recoil=KF(p,[[0,0],[.44,0],[.49,1],[.58,-.35],[.75,0],[1,0]]);r('UpperTorso',0,-5*recoil);for(const [wing,sg] of [['WingL',1],['WingR',-1]]){r(wing,2,sg*(10*wind-9*hit+4*recoil));r(wing,1,sg*(5*wind-3*hit))}for(let q of ['LFront','RFront']){r(q,0,-12*wind+8*hit);r(q+'Shin',0,13*wind)};let active=isQ?(star===3?heads:['C']):heads;for(let h of active){let ph=isQ?p:shotPhase(p,h),w=KF(ph,[[0,0],[.28,1],[.45,0],[1,0]]),v=KF(ph,[[0,0],[.30,0],[.45,1],[isQ?.78:.51,1],[isQ?1:.72,0]]),kick=KF(ph,[[0,0],[.43,0],[.48,1],[.58,-.2],[.76,0]]);r('Neck'+h,0,-13*w+8*v);r('Neck'+h+'Mid',0,-9*w+5*v);r('Head'+h,0,7*w-22*v-4*kick);r('Jaw'+h,0,(isQ?35:28)*v+7*w);if(isQ){r('Neck'+h+'Mid',0,2.2*Math.sin(t*23+heads.indexOf(h))*v);r('Jaw'+h,0,2.5*Math.sin(t*31)*v);r('Head'+h,1,(h==='L'?8:h==='R'?-8:0)*v)}else{r('Head'+h,1,(h==='L'?-8:h==='R'?8:0)*v)}} }
 if(clip==='hit'){k=KF(p,[[0,0],[.18,1],[1,0]]);tr('Root',2,-.24*k);r('UpperTorso',0,-9*k);for(let h of heads)r('Head'+h,0,-18*k)}
 if(clip==='stun'){r('Root',2,3*Math.sin(T*5));for(let h of heads){r('Neck'+h,0,12);r('Head'+h,2,8*Math.sin(T*4));r('Jaw'+h,0,9)}}
 if(clip==='knock'){k=KF(p,[[0,0],[.22,1],[.55,.8],[1,0]]);tr('Root',2,-1.2*k);tr('Root',1,.40*Math.sin(Math.PI*p));r('Root',0,-18*k);for(let n of ['LFront','RFront','LBack','RBack'])r(n,0,23*k)}
 if(clip==='jump'){k=Math.sin(Math.PI*p);tr('Root',1,1.25*k);for(let n of ['LFront','RFront','LBack','RBack']){r(n,0,-22*k);r(n+'Shin',0,48*k)}}
 if(clip==='victory'){for(let h of heads){r('Neck'+h,0,-9);r('Head'+h,0,-10);r('Jaw'+h,0,16+10*Math.sin(T*4))}r('UpperTorso',0,-5)}
 if(clip==='death'){k=KF(p,[[0,0],[.17,0],[.78,1],[1,1]]);r('Root',2,-76*k);tr('Root',1,-.72*k);for(let h of heads){r('Neck'+h,0,24*k);r('Head'+h,0,14*k);r('Jaw'+h,0,8*k)}for(let n of ['LFront','RFront','LBack','RBack'])r(n,0,-25*k)}
 for(let i=0;i<7;i++){let amp=clip==='walk'?7:4.2;r('Tail'+i,1,amp*alive*Math.sin(T*(clip==='walk'?6:1.9)-i*.48));r('Tail'+i,0,alive*1.8*Math.sin(T*2-i*.57));if(clip==='attack'||clip==='cast'){let tailWind=KF(p,[[0,0],[.28,1],[.55,-.4],[1,0]]);r('Tail'+i,1,tailWind*(i+1)*1.1)}}
 // Rigid voxel wing surfaces with authored shoulder-pivot follow-through; no physics simulation.
 viewer._fk(0);
}
function setClip(c){mashaPoisonDemo=false;mashaPoisonCleanseAt=Infinity;if(id==='masha'&&(c==='cast'||c==='attack')){training.enabled=true;training.cache='';}if(id==='masha'&&training.enabled&&(c==='attack'||c==='cast')){state.yaw=118;state.pitch=17;state.zoom=1;auto=false;}if(id==='duckhealer')duckStartClip(c);if(id==='duckhealer'&&c==='cast'){training.enabled=true;training.preset='auto';training.cache='';}if((id==='ramrider'||id==='sirko'||id==='fox')&&c==='cast'){training.enabled=true;training.preset='auto';training.cache='';}forgeBeginTransition(c);if(id==='bull'&&c==='cast'){state.yaw=76;state.pitch=16;state.zoom=1;auto=false;viewer._forgeCamera=null;}if(id==='crayfish'&&training.enabled&&['attack','cast'].includes(c)){state.yaw=72;state.pitch=13;auto=false;}clip=c;clock=0;amb=0;roarPlayed=false;shotCache={key:'',socket:null};spawned=false;particles=[];flash=0;paused=false;$('#pause').textContent='Пауза';if(c==='attack')attackIndex++;if(id==='vovkulaka')viewer.setClip(c);$$('#states button').forEach(b=>b.classList.toggle('active',b.dataset.clip===c));$('#status').textContent=clips[c];$('#clipLabel').textContent=clips[c].toUpperCase();$('#mobileClip').value=c;training.cache='';syncTimeline();syncTraining()}
function props(){let p=[],sz=id==='kolobok'?16.8:id==='zmey'?7.8:9.2;function add(s,c,col,mesh='box',em=0){p.push({mesh,s,mat:mvTRS(c,[0,0,0,1]),col:mvHex(col),em})}add([sz,.14,sz],[0,-.12,0],'#202b23','cyl');add([sz-.2,.035,sz-.2],[0,-.035,0],'#344339','cyl');for(let i=-3;i<=3;i++){add([.015,.009,sz*.69],[i*.85,-.011,0],'#46574a');add([sz*.69,.009,.015],[0,-.011,i*.85],'#46574a')}return p}
function SoftViewer(canvas,model){this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('No canvas context');this.model=model;this.J=model.joints;this.jidx={};this.J.forEach((j,i)=>{this.jidx[j.n]=i;j.pi=j.p===null?-1:this.jidx[j.p]});this.parts=model.parts.map(p=>({ji:this.jidx[p.j],s:p.s,col:mvHex(p.col),em:p.em,st:p.st,mat:mvTRS(p.c,[0,0,0,1])}));this.clip='idle';this.time=0;this.speed=1;this.fade=0;this.prev=null;this.star=1;this.physics=false;this.flash=[0,0,0];this.pos=[0,0];this.face=0;this.lift=0;this.yaw=28;this.pitch=14;this.dist=22;this.target=[0,3.9,0];this.zoom=1;this.W=[];this.pose=this._emptyPose();this.chains={};}
SoftViewer.prototype=Object.create(DomViewer.prototype);
SoftViewer.prototype.constructor=SoftViewer;
SoftViewer.prototype.render=function(){let ctx=this.ctx,w=this.canvas.width,h=this.canvas.height,ya=this.yaw*Math.PI/180,pi=this.pitch*Math.PI/180,d=this.dist/this.zoom,t=this.target,eye=[t[0]+d*Math.cos(pi)*Math.sin(ya),t[1]+d*Math.sin(pi),t[2]+d*Math.cos(pi)*Math.cos(ya)],view=mvLookAt(eye,t,[0,1,0]),f=h/(2*Math.tan(.62/2));ctx.clearRect(0,0,w,h);let faces=[];function trans(m,x,y,z){return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]}function proj(p){let a=trans(view,...p),depth=-a[2];if(depth<.12)return null;return [w/2+a[0]*f/depth,h/2-a[1]*f/depth,depth]}
function path(pts,fill,stroke){if(pts.some(p=>!p))return;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.5;ctx.stroke()}}
const verts=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],ff=[[[0,3,2,1],[0,0,-1]],[[4,5,6,7],[0,0,1]],[[0,4,7,3],[-1,0,0]],[[1,2,6,5],[1,0,0]],[[3,7,6,2],[0,1,0]],[[0,1,5,4],[0,-1,0]]];function add(m,s,c,em){let v=verts.map(p=>trans(m,p[0]*s[0]/2,p[1]*s[1]/2,p[2]*s[2]/2)),screen=v.map(proj);for(let [ii,normal] of ff){let n=[m[0]*normal[0]+m[4]*normal[1]+m[8]*normal[2],m[1]*normal[0]+m[5]*normal[1]+m[9]*normal[2],m[2]*normal[0]+m[6]*normal[1]+m[10]*normal[2]],a=v[ii[0]],dot=n[0]*(eye[0]-a[0])+n[1]*(eye[1]-a[1])+n[2]*(eye[2]-a[2]);if(dot<=0)continue;let pts=ii.map(i=>screen[i]);if(pts.some(p=>!p))continue;let light=em?1.27:.54+.15*(n[1]+1)+.46*Math.max(0,-.4*n[0]+.75*n[1]+.5*n[2]);let rgb=c.map((x,i)=>Math.round(Math.min(1,x*light+(em?.07:0)+x*(this.flash?.[i]||0))*255));faces.push({pts,d:pts.reduce((a,p)=>a+p[2],0)/4,col:`rgb(${rgb.join(',')})`})}}
let rad=this.model.meta?.id==='zmey'?3.9:4.6;let circle=(y)=>Array.from({length:64},(_,i)=>proj([Math.sin(i/64*Math.PI*2)*rad,y,Math.cos(i/64*Math.PI*2)*rad]));path(circle(-.14),'#1c2921','#536357');path(circle(-.03),'#33433a','#647567');ctx.strokeStyle='#65796b44';ctx.lineWidth=.7;for(let i=-3;i<=3;i++){for(let j of [0,1]){let a=proj(j?[i*.85,-.02,-rad*.70]:[-rad*.70,-.02,i*.85]),b=proj(j?[i*.85,-.02,rad*.70]:[rad*.70,-.02,i*.85]);if(a&&b){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}}
for(let p of this.parts)if(p.st[0]<=this.star&&this.star<=p.st[1])add.call(this,mvMul(this.W[p.ji],p.mat),p.s,p.col,p.em);if(this.outline!==false){ctx.save();ctx.strokeStyle='#253036';ctx.lineWidth=Math.max(1.4,Math.min(3.2,2.4*(w/900)));ctx.lineJoin='round';for(let f of faces){if(!f.pts||f.pts.some(p=>!p))continue;ctx.beginPath();ctx.moveTo(f.pts[0][0],f.pts[0][1]);for(let p of f.pts.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.stroke()}ctx.restore()}for(let p of sceneParticles()){if(id==='masha'&&p.mashaShape){let v=proj(p.p);if(!v)continue;let s=p.scale||[p.s,p.s,p.s],alpha=p.mashaAlpha??1;faces.push({d:v[2],paint:()=>{ctx.save();ctx.globalAlpha=alpha;if(p.mashaShape==='ring'){let m=fxMat(p),pts=Array.from({length:44},(_,i)=>{let a=i*Math.PI*2/44;return proj(trans(m,.45*s[0]*Math.cos(a),.45*s[1]*Math.sin(a),0))});if(pts.every(Boolean)){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let pt of pts.slice(1))ctx.lineTo(pt[0],pt[1]);ctx.closePath();ctx.strokeStyle=p.col;ctx.lineWidth=Math.max(1,f*s[2]/v[2]*.45);ctx.stroke();}}else{let rx=Math.max(1,f*s[0]/v[2]*.5),ry=Math.max(1,f*s[1]/v[2]*.5);ctx.translate(v[0],v[1]);ctx.scale(rx,ry);let g=ctx.createRadialGradient(-.18,-.22,.07,0,0,1);g.addColorStop(0,p.em>.6?'#fff5cb':p.col);g.addColorStop(.47,p.col);g.addColorStop(1,p.col+'00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();}ctx.restore()}})}else add.call(this,fxMat(p),p.scale||[p.s,p.s,p.s],mvHex(p.col),p.em??1)}faces.sort((a,b)=>b.d-a.d);for(let f of faces){if(f.paint)f.paint();else path(f.pts,f.col,f.col);}};
function load(n){id=n;star=1;for(let el of ['duckRoundStatus','duckRoundReset']){let e=document.getElementById(el);if(e)e.hidden=true;}state.yaw=n==='mouse'?(new URLSearchParams(location.search).get('view')==='back'?180:24):training.enabled?42:28;state.pitch=14;state.zoom=1;particles=[];let old=viewer;try{if(old&&old.gl){old.parts=[];old.model=null;let gl=old.gl;for(let m of [old.box,old.cyl]){gl.deleteBuffer(m.vb);gl.deleteBuffer(m.nb);gl.deleteBuffer(m.ib)}gl.deleteProgram(old.pr)}try{viewer=new DomViewer($('#cv'),structuredClone(MODELS[id]));backend=threeView?'three':'webgl';}catch(e){let cv=$('#cv');if(!cv.getContext('2d')){let copy=cv.cloneNode();cv.replaceWith(copy);cv=copy;attachCamera(cv)}viewer=new SoftViewer(cv,structuredClone(MODELS[id]));backend=threeView?'three':'software';$('#rendererLabel').textContent=threeView?'Three.js · WebGL':'3D · Canvas fallback';}viewer.outline=true;viewer.props=props();let z=trainingDistance(),fit=training.enabled;viewer.target=id==='masha'?(fit?[0,1.05,z*.40]:[0,1.08,0]):id==='duckhealer'?(fit?[clip==='cast'&&star>=2?.48:0,1.25,z*.42]:[0,star===3?1.25:1.05,0]):id==='ivasyk'?(fit?[0,1.15,z*.43]:[0,1.15,0]):id==='ramrider'?[0,1.65,0]:id==='sirko'?[0,1.20,0]:id==='fox'?[0,1.30,0]:id==='bull'?[0,1.45,0]:id==='goats'?(goatSwarmOn()?[0,1,Math.max(3.2,z)*.50+.1]:[0,.95,-.65]):id==='crayfish'?[0,.95,.05]:id==='frog'?[0,1.05,.15]:id==='hare'?[0,1.4,.15]:id==='mouse'?[0,1.4,.15]:id==='zmey'?[0,2.35,.15]:[0,3.6,0];viewer.dist=id==='masha'?5.25:id==='duckhealer'?6.5:id==='ivasyk'?8.4:id==='ramrider'?8.1:id==='sirko'?6.8:id==='fox'?7.2:id==='bull'?7.8:id==='goats'?10.5:id==='crayfish'?6.65:id==='frog'?6.5:id==='hare'?7.8:id==='mouse'?9.5:id==='zmey'?14.8:20.8;viewer.zoom=1;viewer.star=star;if(id==='duckhealer')duckRoundReset();viewer.physics=false;viewer.chains={};if(id==='zmey')poseDragon(0,0);else if(id==='kolobok')koloPose(0);else if(id==='goats')goatsPose(0);else if(id==='crayfish')crayPose(0);else if(id==='duckhealer')duckPose(0);else if(id==='ivasyk')ivaPose(0);else if(id==='ramrider')ramPose(0);else if(id==='sirko')sirkoPose(0);else if(id==='fox')foxPose(0);else if(id==='bull')bullPose(0);else if(id==='frog')frogPose(0);else if(id==='hare')harePose(0);else if(id==='mouse')mousePose(0);else if(id==='masha')mashaPose(0);else viewer._update(0);if(threeView)threeView.rebuild();$('#error').style.display='none'}catch(e){console.error(e);$('#error').textContent='Помилка моделі: '+(e.message||String(e));$('#error').style.display='block';return}viewer._forgeTransition=null;viewer._forgeDisplayed=null;viewer._forgeCamera=null;setClip('idle');viewer._forgeTransition=null;renderInfo();renderCatalog();}
function renderCatalog(){let q=$('#search').value.toLowerCase();$('#catalog').innerHTML=Object.entries(info).filter(([k,v])=>v.name.toLowerCase().includes(q)).map(([k,v])=>`<button class="unit ${k===id?'active':''}" data-id="${k}"><span class="avatar">${k==='duckhealer'?'КК':k==='ramrider'?'ЦБ':k==='fox'?'ЛС':k==='bull'?'СБ':k==='zmey'?'ЗГ':k==='kolobok'?'К':k==='mouse'?'МШ':k==='goats'?'СК':k==='crayfish'?'РН':k==='frog'?'ЖС':k==='hare'?'ЗП':'ВК'}</span><span><strong>${v.name}</strong><small>№${v.no} · ${v.price} золота</small></span></button>`).join('');$$('.unit').forEach(b=>b.onclick=()=>{if(b.dataset.id!==id)load(b.dataset.id)})}
function renderInfo(){$('#mobilePick').value=id;let v=info[id];$('#tag').textContent=`№ ${v.no} / ЦІНА ${v.price} / ${v.role.toUpperCase()}`;$('#name').textContent=v.name;$('#subtitle').textContent=`${v.class} · ${v.origin}${id==='zmey'?' · масштаб 1.45×':''}`;$('#stats').innerHTML=[['HP',v.hp[star-1]],['ШКОДА',v.atk[star-1]],['ДАЛЬНІСТЬ',v.range],['ШВ. АТАКИ',v.as],['РУХ',v.move],['МАНА',v.mana]].map(([a,b])=>`<div>${a}<strong>${b}</strong></div>`).join('');$('#abilities').innerHTML=`<div class="eyebrow">УМІННЯ</div><h3><b>Q</b> · ${v.q}</h3><p class="info">${v.qt}</p><h3><b>P</b> · ${v.p}</h3><p class="info">${v.pt}</p><p class="info"><b>★2</b> ${v.e2}</p><p class="info"><b>★3</b> ${v.e3}</p>`;$('#ref').src=v.ref;$('#bigref').src=v.ref;$('#refnote').textContent=id==='zmey'?'Початковий зелений референс; модель переведена в багряну палітру. 1 → 2 → 3 голови.':id==='mouse'?'Воксельна модель за референсом: компактні пропорції, заглиблені очі, три стадії спорядження.':id==='kolobok'?'Ескіз трьох форм нової нативної моделі.':'Оригінальний референс з ZIP.';$('#palette').innerHTML=v.colors.map(c=>`<span class="swatch" title="${c}" style="background:${c}"></span>`).join('');$('#notes').textContent=v.notes;$('#count').textContent=`${viewer.count()} БОКСІВ · ${viewer.J.length} СУГЛОБІВ`;$$('#stars button').forEach(b=>b.classList.toggle('active',+b.dataset.star===star))}
function vfxPoint(m,x,y,z){return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]}
function vfxNorm(v){let d=Math.hypot(...v)||1;return v.map(x=>x/d)}
function mouthSocket(head){const H=viewer.W[viewer.jidx['Head'+head]],J=viewer.W[viewer.jidx['Jaw'+head]];const upper=vfxPoint(H,0,-.17,1.05),lower=vfxPoint(J,0,.025,.90),throat=vfxPoint(H,0,-.18,.32);const o=upper.map((v,i)=>(v+lower[i])*.5),f=vfxNorm(o.map((v,i)=>v-throat[i])),right=vfxNorm([H[0],H[1],H[2]]),up=vfxNorm([f[1]*right[2]-f[2]*right[1],f[2]*right[0]-f[0]*right[2],f[0]*right[1]-f[1]*right[0]]);return {o,f,right,up,upper,lower}}
function vfxRand(n){let x=Math.sin(n*127.1+311.7)*43758.5453123;return x-Math.floor(x)}
function vfxP(o,s,col,em=1,scale=null,rot=null){particles.push({p:o,s,col,em,scale:scale||[s,s,s],rot})}
function fxMat(p){return mvTRS(p.p,p.rot||[0,0,0,1])}
function fxLine(a,b,w,col,em=1){let delta=b.map((v,i)=>v-a[i]),len=Math.hypot(...delta);if(len<.009||w<.008)return;let p=a.map((v,i)=>(v+b[i])*.5);vfxP(p,w,col,em,[w,w,len+w*.35],mvSwing([0,0,1],delta.map(v=>v/len)))}
function fxBurst(at,t,seed,colors,count=28){let u=clamp(t,0,1);if(u<=0||u>=1)return;for(let i=0;i<count;i++){let a=i*2.39996+seed,v=.5+vfxRand(i+seed)*1.25,rad=.08+u*v,p=[at[0]+Math.cos(a)*rad,at[1]+Math.sin(a)*rad*.72+.3*u,at[2]+(vfxRand(i*3+seed)-.5)*u*1.6],s=(.045+.08*vfxRand(i*7+seed))*(1-u*.8);fxLine(p,p.map((x,k)=>x+[Math.cos(a),Math.sin(a),.25][k]*(.12+.32*u)*(1-u*.65)),s,colors[i%colors.length])}}
function fxRing(x,z,y,r,w,col,em=1){for(let i=0;i<24;i++){let a=i*Math.PI/12,b=(i+1)*Math.PI/12;fxLine([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],w,col,em)}}
const ZMEY_SCENE_SCALE=2.25;
let shotCache={key:'',socket:null};
function rangedAim(S,head,range){let z=training.enabled?trainingDistance():range;let aim=[dragonTargetX(head),2.25,z];let dir=vfxNorm(aim.map((v,i)=>v-S.o[i]));let max=Math.max(.2,(range-S.o[2])/Math.max(.15,dir[2]));let length=Math.min(Math.hypot(...aim.map((v,i)=>v-S.o[i])),max);let right=vfxNorm([dir[2],0,-dir[0]]),up=vfxNorm([dir[1]*right[2]-dir[2]*right[1],dir[2]*right[0]-dir[0]*right[2],dir[0]*right[1]-dir[1]*right[0]]);return {...S,f:dir,right,up,length};}
function releaseSocket(head){const key=[star,attackIndex,head].join('/');if(shotCache[head]?.key===key)return shotCache[head].socket;const oldPose=viewer.pose,oldW=viewer.W;viewer.pose=viewer._emptyPose();viewer.W=new Array(viewer.J.length);poseDragon(durations.attack*shotRelease(head),durations.attack*shotRelease(head));const s=mouthSocket(head);viewer.pose=oldPose;viewer.W=oldW;shotCache[head]={key,socket:s};return s;}
function fireball(p,head){const S=rangedAim(releaseSocket(head),head,info.zmey.range*ZMEY_SCENE_SCALE),u=clamp((p-.45)/.31,0,1);
 if(p<.45){let k=sst(.15,.39,p);if(k>.01){let m=mouthSocket(head);for(let i=0;i<14;i++){let a=i*2.39996+p*22,rad=(.26+.2*vfxRand(i))*(1-k*.7),pt=m.o.map((v,j)=>v+m.right[j]*Math.cos(a)*rad+m.up[j]*Math.sin(a)*rad+m.f[j]*.07);vfxP(pt,.055*k,i%2?'#ff8b21':'#ffce44',1);}}return;}
 if(p>.79)return;const distance=S.length*u,pos=S.o.map((v,i)=>v+S.f[i]*distance),q=mvSwing([0,0,1],S.f),sz=.45;
 vfxP(pos,sz,'#e95a18',1,[sz,sz,.54],q);particles[particles.length-1].projectile=true;particles[particles.length-1].head=head;
 vfxP(pos.map((v,i)=>v+S.f[i]*.05),.30,'#ffe19a',1,[.31,.31,.48],q);
 for(let i=0;i<36;i++){let a=i*2.39996+p*24,tail=Math.min(distance,i*.065),rad=(.10+.19*(i/36))*(.7+.3*Math.sin(a)),s=.22-.15*i/36,xyz=S.o.map((v,k)=>v+S.f[k]*(distance-tail)+S.right[k]*Math.cos(a)*rad+S.up[k]*Math.sin(a)*rad);vfxP(xyz,s,i%4===0?'#fff1c1':i%4===1?'#ffbc38':i%4===2?'#f97821':'#b63723',1,[s,s*.85,s*(1.4+i*.025)],q)}
 for(let i=0;i<10;i++){let a=i*2.39996+p*8,tail=Math.min(distance, .6+i*.16),rad=.17+i*.035,xyz=S.o.map((v,k)=>v+S.f[k]*(distance-tail)+S.right[k]*Math.cos(a)*rad+S.up[k]*Math.sin(a)*rad);fxLine(xyz,xyz.map((v,k)=>v-S.f[k]*(.15+i*.025)),.045,'#ffb84c')}
}
function dragonEffects(){
 const q=clip==='cast',p=clamp(clock/durations[clip],0,1),heads=['C','L','R'].slice(0,star),use=q?(star===3?heads:['C']):heads;
 if(!q){for(const head of use)fireball(shotPhase(p,head),head);return;}
 const start=.40,stop=.78,tail=.96,t=clock;
 if(p<start){const charge=sst(.12,.36,p);if(charge>.01)for(const head of use){let S=mouthSocket(head);for(let i=0;i<15;i++){let a=i*2.39996+t*16,rad=(.36+.16*vfxRand(i))*(1-.65*charge),d=.12+.21*vfxRand(i+52);let xyz=S.o.map((v,k)=>v+S.right[k]*Math.cos(a)*rad+S.up[k]*Math.sin(a)*rad+S.f[k]*d);vfxP(xyz,.05+.045*charge,i%3===0?'#ffeca8':'#e56b22');}}return;}
 if(p>tail)return;
 const power=sst(start,start+.065,p)*(1-sst(stop,tail,p));if(power<.005)return;
 for(let j=0;j<use.length;j++){
  const begin=particles.length;const S=rangedAim(mouthSocket(use[j]),use[j],4.4*ZMEY_SCENE_SCALE),seed=37+j*911+star*31,L=S.length,spread=1.05,rot=mvSwing([0,0,1],S.f);
  let length=L*power;
  const mouthPower=power*(1-sst(stop,stop+.06,p));if(mouthPower>.02){vfxP(S.o,.18*mouthPower,'#fff0ae');vfxP(S.o.map((v,k)=>v+S.f[k]*.16),.25*mouthPower,'#ffb52e',1,[.23*mouthPower,.23*mouthPower,.33],rot);}
  // Segmented, turbulent hot core plus an outer voxel flame envelope.
  for(let i=0;i<18;i++){let age=(i+.45)/18,d=.07+length*age,rad=(.07+.15*age)*power*(.8+.2*Math.sin(t*37-i*.74)),xyz=S.o.map((v,k)=>v+S.f[k]*d+S.right[k]*Math.sin(t*21-i*.78)*rad*.65+S.up[k]*Math.cos(t*18-i*.65)*rad*.5);let width=(.13+.23*Math.sin(Math.PI*age))*power;vfxP(xyz,width,age<.34?'#fff0b0':age<.65?'#ffd14d':'#ff9324',1,[width,width*.82,Math.max(.06,length/18*1.35)],rot);}
  let count=star===3?58:86;
  for(let i=0;i<count;i++){let k=i+seed,a=vfxRand(k*2+9)*Math.PI*2+t*2.8,age=((i/count+t*1.8)%1+1)%1,d=.04+length*age,env=spread*(.10+age*.9)*Math.sqrt(power),rad=Math.sqrt(vfxRand(k*5+4))*env,wob=.77+.23*Math.sin(t*26+i*2.7),xyz=S.o.map((v,l)=>v+S.f[l]*d+S.right[l]*Math.cos(a)*rad*wob+S.up[l]*Math.sin(a)*rad*.70+(l===1?age*age*.24:0));let sz=(.10+.25*Math.sin(Math.PI*age))*power*(.68+.54*vfxRand(k*7));let col=age<.26||i%8===0?(i%2?'#ffe9a4':'#ffc341'):age<.65?'#ff851e':i%3===0?'#a93420':'#ed5318';if(sz>.025)vfxP(xyz,sz,col,1,[sz,sz*.84,sz*(1.35+age*.7)],rot);}
  for(let i=0;i<12;i++){let age=(t*.93+i/12)%1,a=vfxRand(seed+200+i)*Math.PI*2,rad=spread*age*.93,xyz=S.o.map((v,k)=>v+S.f[k]*(.10+length*age)+S.right[k]*Math.cos(a)*rad+S.up[k]*Math.sin(a)*rad+(k===1?age*.35:0));fxLine(xyz,xyz.map((v,k)=>v+S.f[k]*(.09+.37*age)*power),.045*power,'#ffe5a0');}
  for(let i=0;i<10;i++){let age=(t*.67+i/10)%1,a=vfxRand(seed+300+i)*Math.PI*2,xyz=S.o.map((v,k)=>v+S.f[k]*length*(.55+.45*age)+S.right[k]*Math.cos(a)*age*.56+(k===1?.12+age*.75:0)),sz=.18*power*(.45+age);if(sz>.03)vfxP(xyz,sz,age>.5?'#49332e':'#715041',0,[sz,sz*1.3,sz],mvQeuler(age*31,age*73,i*13));}
  for(let n=begin;n<particles.length;n++){particles[n].head=use[j];particles[n].breath=true;}
 }
 if(star>=2&&p>.56){const heat=sst(.56,.65,p)*(1-sst(.86,1,p));for(const head of use){let S=rangedAim(mouthSocket(head),head,4.4*ZMEY_SCENE_SCALE),cx=S.o[0]+S.f[0]*S.length,cz=S.o[2]+S.f[2]*S.length;if(heat>.03){fxRing(cx,cz,.035,.92,.065*heat,'#bf4223');for(let i=0;i<20;i++){let a=i*2.39996,rad=.28+.73*vfxRand(i),height=.12+heat*.49*(.5+.5*Math.sin(t*21+i*3)),sz=.10*heat;vfxP([cx+Math.cos(a)*rad,height*.5,cz+Math.sin(a)*rad],sz,i%3===0?'#ffd053':'#e75e1e',1,[sz,height,sz]);}}}}
}
const WQ={roarEnd:.56,launch:.78,land:1.28,recover:1.76,end:4.55};
function wolfTravel(t){let z=training.enabled?trainingDistance():8.8,u=clamp((t-WQ.launch)/.5,0,1);return Math.max(0,z-4.1)*Math.pow(u,1.10)}
function wolfPose(t){
 const isQ=clip==='cast',J=n=>viewer.pose[viewer.jidx[n]],roar=isQ?KF(t,[[0,0],[.12,.8],[.27,1],[.48,1],[.59,0],[WQ.end,0]]):0;
 let sampleT=t;
 if(isQ){sampleT=t<WQ.launch?0:t<WQ.land?.42+(t-WQ.launch)*.45/.5:t<WQ.recover?.87+(t-WQ.land)*.43/.48:1.3;}
 viewer.amb=t;
 if(isQ&&t<WQ.launch){viewer._sample('idle',t,viewer.pose)}
 else if(isQ&&t>=WQ.recover){viewer._sample('idle',t-WQ.recover,viewer.pose)}
 else viewer._sample(clip,sampleT,viewer.pose);
 const root=J('Root'),chest=J('UpperTorso'),head=J('Head'),jaw=J('WolfJaw');
 jaw.r[0]=clip==='idle'?2+2*Math.sin(t*2.7):clip==='attack'?KF(t,[[0,3],[.13,15],[.21,29],[.35,8],[.66,3]]):clip==='death'?15:3;
 if(isQ){
  let crouch=KF(t,[[0,0],[.48,0],[.65,1],[.76,1],[.84,0],[WQ.end,0]]);
  let u=clamp((t-WQ.launch)/.5,0,1),flight=Math.sin(Math.PI*u),land=KF(t,[[0,0],[1.27,0],[1.34,1],[1.48,.3],[1.76,0],[WQ.end,0]]);
  let frenzy=sst(1.38,1.85,t)*(1-sst(4.0,4.55,t));
  root.t[2]+=wolfTravel(t)-.23*crouch;root.t[1]+=.22*roar-.66*crouch+flight*1.25-.35*land;
  chest.r[0]+=-23*roar+24*crouch+13*flight+6*land;head.r[0]+=-31*roar-18*crouch-11*flight-7*land;
  head.r[2]+=Math.sin(t*33)*2.5*roar;chest.r[2]+=Math.sin(t*26)*2*roar;root.r[2]+=.9*Math.sin(t*24)*roar;
  jaw.r[0]=3+roar*(47+3*Math.sin(t*34))+crouch*8+flight*18+land*25+frenzy*(5+4*Math.sin(t*9));
  for(const [side,sg] of [['R',1],['L',-1]]){
    J(side+'UpperArm').r[2]-=sg*(25*roar+8*crouch);
    J(side+'UpperArm').r[0]+=17*roar+16*crouch-15*flight;
    J(side+'LowerArm').r[0]-=21*roar+22*crouch;
    J(side+'UpperLeg').r[0]-=18*crouch;J(side+'LowerLeg').r[0]+=24*crouch;J(side+'Foot').r[0]-=9*crouch;
  }
  J('Tail').r[0]-=18*roar+24*flight;J('Tail').r[1]+=Math.sin(t*7)*12*(roar+flight)+frenzy*Math.sin(t*8)*5;
  chest.r[0]+=4*frenzy;head.r[0]-=3*frenzy;
 }
 else if(clip==='attack'){let recoil=KF(t,[[0,0],[.15,-1],[.21,1],[.33,.25],[.66,0]]);chest.r[2]+=3*recoil;head.r[0]-=4*recoil;}
 viewer._fk(0);
}
function clawPositions(t,sides){const op=viewer.pose,ow=viewer.W,oa=viewer.amb;viewer.pose=viewer._emptyPose();viewer.W=new Array(viewer.J.length);wolfPose(t);let out=[];for(const side of sides){let m=viewer.W[viewer.jidx[side+'LowerArm']];out.push([0,1,2,3].map(i=>vfxPoint(m,-.375+i*.24,-2.475,.50)))}viewer.pose=op;viewer.W=ow;viewer.amb=oa;return out;}
function wolfEffects(){let t=clock,q=clip==='cast',sides=q?['R','L']:viewer.atk===2?['R','L']:[viewer.atk===1?'L':'R'];
 // Trace claw positions from the actual rig, not a static slash decal.
 const a=q?1.19:.15,b=q?1.46:.32;
 if(t>a&&t<b+.14){let hi=Math.min(b,t),lo=Math.max(a,t-.14),prev=null;for(let j=0;j<=7;j++){let at=lo+(hi-lo)*j/7,pts=clawPositions(at,sides),strength=(.35+.65*j/7)*(1-sst(b,b+.14,t));if(prev)for(let k=0;k<pts.length;k++)for(let f=0;f<4;f++){fxLine(prev[k][f],pts[k][f],.10*strength,'#962d2b');fxLine(prev[k][f].map((x,i)=>x+(i===1?.025:0)),pts[k][f].map((x,i)=>x+(i===1?.025:0)),.045*strength,'#fff0cf');}prev=pts;}}
 if(q){
 let roar=sst(.10,.24,t)*(1-sst(.48,.60,t));
 if(roar>.015){
  const H=viewer.W[viewer.jidx.Head],mouth=vfxPoint(H,0,.49,1.57),dir=vfxNorm([H[8],H[9],H[10]]);
  for(let i=0;i<18;i++){let age=(t*2.4+i/18)%1,a=i*2.39996,rad=.08+age*.65,sz=.05*(1-age*.65)*roar;vfxP(mouth.map((v,k)=>v+dir[k]*(.15+age*1.10)+(k===0?Math.cos(a)*rad:k===1?Math.sin(a)*rad*.65:0)),sz,i%3===0?'#b4a49a':'#6d5350',0);}
  for(let i=0;i<3;i++){let age=(t*2.1+i/3)%1;fxRing(0,0,.055,.65+age*1.35,.035*(1-age)*roar,'#9b4537',0);}
 }
 let crouch=sst(.50,.66,t)*(1-sst(.78,.89,t));if(crouch>.04){for(let i=0;i<18;i++){let a=i*2.39996+t*7,rad=1.5*(1-.35*crouch);vfxP([Math.cos(a)*rad,.07+.22*vfxRand(i)*crouch,Math.sin(a)*rad],.075*crouch,'#b49a7b',0);}}
 if(t>WQ.launch&&t<WQ.land+.06){let u=clamp((t-WQ.launch)/.5,0,1),z=wolfTravel(t);for(let i=0;i<22;i++){let f=i/22,a=i*2.39996,sz=.06+.06*f;let xyz=[Math.cos(a)*(.65+.4*f),.22+1.15*Math.sin(Math.PI*u)*(1-f*.5)+vfxRand(i)*.35,z-f*1.9];fxLine(xyz,[xyz[0],xyz[1],xyz[2]-.30-.43*f],sz,i%3===0?'#b2a08c':'#af3e32',i%3===0?0:1);}}
 if(t>WQ.land&&t<WQ.land+.42){let u=(t-WQ.land)/.42,z=wolfTravel(WQ.land)+3.5;fxRing(0,z,.045,.32+u*1.55,.09*(1-u),'#dbad7b');fxBurst([0,.14,z],u,111,['#bda079','#8e694e','#edc799'],25);}
 if(t>1.45&&t<4.4){let power=sst(1.45,1.7,t)*(1-sst(4.0,4.4,t));for(let i=0;i<10;i++){let a=i*2.39996+t*1.7,rad=1.0+.45*vfxRand(i);vfxP([Math.cos(a)*rad,.06+.33*((i/10+t*.8)%1),wolfTravel(t)+Math.sin(a)*rad],.055*power,'#9f3a32',0);}}

 }
}
function effects(dt){particles=[];flash=0;if(!viewer)return;if(id==='masha'){mashaVFX();return}if(id==='duckhealer'){duckVFX();return}if(id==='ivasyk'){ivaVFX();return}if(id==='ramrider'){ramVFX();return}if(id==='sirko'){sirkoVFX();return}if(id==='fox'){foxVFX();return}if(id==='bull'){bullVFX();return}if(id==='goats'){goatsVFX();return}if(id==='crayfish'){crayVFX();return}if(id==='frog'&&['walk','idle','death','victory'].includes(clip)){frogVFX();return}if(id==='hare'&&['walk','idle','death','victory'].includes(clip)){hareVFX();return}if(id==='mouse'&&['walk','idle','death','victory'].includes(clip)){mouseVFX();return}if(!['cast','attack'].includes(clip))return;if(id==='zmey')dragonEffects();else if(id==='kolobok')koloVFX();else if(id==='crayfish')crayVFX();else if(id==='frog')frogVFX();else if(id==='hare')hareVFX();else if(id==='mouse')mouseVFX();else wolfEffects();}
function trainingDistance(){if(id==='masha')return training.preset==='near'?2.4:training.preset==='far'?4.5:3.6;if(id==='duckhealer')return duckDistance();if(id==='ivasyk')return ivaDistance();if(id==='ramrider')return ramDistance();if(id==='sirko')return sirkoDistance();if(id==='fox')return foxDistance();if(id==='bull')return bullDistance();if(id==='goats')return goatsDistance();if(id==='crayfish')return crayDistance();if(id==='frog')return frogDistance();if(id==="hare")return training.preset==="auto"?(clip==="cast"?4.5:1.85):training.preset==="near"?2:training.preset==="far"?9.5:training.distance;if(id==='mouse')return training.preset==='auto'?(clip==='cast'?5.8:1.85):training.preset==='near'?2:training.preset==='far'?9.5:training.distance;if(id==='kolobok')return training.preset==='auto'?(clip==='cast'?5.0:3.0):training.preset==='near'?2.6:training.preset==='far'?9.5:training.distance;return training.preset==='auto'?(id==='zmey'?(clip==='cast'?(star===3?9.0:9.5):7.0):(clip==='cast'?8.8:4.7)):training.preset==='near'?(id==='zmey'?3.5:4.7):training.preset==='far'?(id==='zmey'?12.5:clip==='cast'?12:7.5):training.distance}
function trainingVisible(){return training.enabled}
function dummyBoxesBase(z){if(id==='masha'||id==='duckhealer'||id==='ivasyk'||id==='ramrider'||id==='sirko'||id==='fox'||id==='bull'||id==='goats'||id==='crayfish'||id==='frog'||id==='hare'||id==='mouse')return [{c:[0,.09,z],s:[1.05,.18,.88],col:'#3e4843',base:true},{c:[0,.45,z],s:[.21,.75,.22],col:'#795238'},{c:[0,1.22,z],s:[.88,1.02,.58],col:'#b39159',hit:true},{c:[0,2.0,z],s:[.55,.51,.55],col:'#c9ae78',hit:true},{c:[-.64,1.42,z],s:[.48,.24,.31],col:'#927044',hit:true},{c:[.64,1.42,z],s:[.48,.24,.31],col:'#927044',hit:true},{c:[0,1.34,z-.33],s:[.36,.36,.09],col:'#713b2c'},{c:[0,1.34,z-.39],s:[.17,.17,.07],col:'#ffe3a2'}];return [
 {c:[0,.16,z],s:[1.65,.32,1.35],col:'#3e4843',base:true},
 {c:[0,.82,z],s:[.26,1.35,.27],col:'#795238'},
 {c:[0,2.1,z],s:[1.34,1.8,.72],col:'#b39159',hit:true},
 {c:[0,3.55,z],s:[.76,.83,.72],col:'#c9ae78',hit:true},
 {c:[0,3.03,z],s:[.30,.26,.40],col:'#76543c',hit:true},
 {c:[-1.15,2.60,z],s:[.98,.35,.37],col:'#927044',hit:true},
 {c:[1.15,2.60,z],s:[.98,.35,.37],col:'#927044',hit:true},
 ...(id==='vovkulaka'?[{c:[-1.92,2.47,z],s:[.72,1.3,.58],col:'#a08250',hit:true},{c:[1.92,2.47,z],s:[.72,1.3,.58],col:'#a08250',hit:true},{c:[-1.92,2.47,z-.31],s:[.39,.39,.07],col:'#713b2c'},{c:[1.92,2.47,z-.31],s:[.39,.39,.07],col:'#713b2c'}]:[]),
 {c:[0,2.48,z-.38],s:[.92,.17,.10],col:'#713b2c'},
 {c:[0,1.75,z-.38],s:[.92,.17,.10],col:'#713b2c'},
 {c:[0,2.12,z-.42],s:[.57,.57,.10],col:'#573f30'},
 {c:[0,2.12,z-.49],s:[.35,.35,.08],col:'#b34b33'},
 {c:[0,2.12,z-.55],s:[.13,.13,.06],col:'#ffe3a2'}
 ]}
function dragonTargets(){return (clip==='cast'&&star===3?dragonHeads():['C']).map(head=>({head,x:dragonTargetX(head),z:trainingDistance()}))}
function targetBoxes(target){return dummyBoxes(target.z).map(b=>({...b,c:[b.c[0]+target.x,b.c[1],b.c[2]]}))}
function overlapDummy(pos,scale,boxes){return boxes.some(b=>b.hit&&pos.every((v,k)=>Math.abs(v-b.c[k])<=(b.s[k]+scale[k])*.5))}
function trainingPose(t){if(id==='duckhealer'){duckPose(t);return}if(id==='ivasyk'){ivaPose(t);return}if(id==='sirko'){sirkoPose(t);return}if(id==='fox'){foxPose(t);return}if(id==='bull'){bullPose(t);return}if(id==='zmey'){poseDragon(t,t)}else if(id==='goats')goatsPose(t);else if(id==='crayfish')crayPose(t);else if(id==='frog')frogPose(t);else if(id==='hare')harePose(t);else if(id==='mouse')mousePose(t);else if(id==='masha')mashaPose(t);else wolfPose(t)}
function trainingContact(){if(id==='masha')return mashaContact();if(id==='duckhealer')return duckContact();if(id==='ivasyk')return ivaContact();if(id==='ramrider')return ramContact();if(id==='sirko')return sirkoContact();if(id==='fox')return foxContact();if(id==='bull')return bullContact();if(id==='goats')return goatsContact();if(id==='crayfish')return crayContact();if(id==='frog')return frogContact();if(id==="hare")return hareContact();if(id==='mouse')return mouseContact();if(id==='kolobok')return koloContact();
 if(!training.enabled||!viewer||!['attack','cast'].includes(clip))return null;
 const z=trainingDistance(),key=[id,star,clip,attackIndex,viewer.atk||0,z].join('/');
 if(training.cache===key)return training.contact;
 training.cache=key;training.contact=null;training.contacts=[];
 const pose=viewer.pose,W=viewer.W,saveClock=clock,saveAmb=viewer.amb,saveParts=particles,saveFlash=flash;
 const boxes=dummyBoxes(z),targets=id==='zmey'?dragonTargets().map(t=>({...t,boxes:targetBoxes(t)})):[];viewer.pose=viewer._emptyPose();viewer.W=new Array(viewer.J.length);
 const D=id==='vovkulaka'&&clip==='cast'?WQ.recover:clipDuration(),step=1/120;
 for(let t=0;t<=D+.0001;t+=step){clock=t;trainingPose(t);let hit=false,point=null;
  if(id==='zmey'){effects(step);for(const q of particles){if(!q.em||!(clip==='attack'?q.projectile:q.breath))continue;for(const target of targets){const hitKey=clip==='attack'?q.head:target.head;if(training.contacts.some(c=>c.key===hitKey))continue;if(overlapDummy(q.p,q.scale||[q.s,q.s,q.s],target.boxes)){const c={key:hitKey,head:q.head,target:target.head,time:t,point:q.p.slice(),x:target.x,z:target.z};training.contacts.push(c);if(!training.contact)training.contact=c;}}}if(training.contacts.length===(clip==='attack'?star:targets.length))break;}
  else {const active=clip==='attack'?(t>=.15&&t<=.36):(t>=WQ.land&&t<=WQ.land+.30);if(active){const sides=clip==='attack'?(viewer.atk===2?['R','L']:[viewer.atk===1?'L':'R']):['R','L'];for(const side of sides){const m=viewer.W[viewer.jidx[side+'LowerArm']];for(let j=0;j<4;j++){let v=vfxPoint(m,-.375+j*.24,-2.475,.50);if(overlapDummy(v,[.28,.28,.28],boxes)){hit=true;point=v;break}}if(hit)break}}}
  if(hit){training.contact={time:t,point};break}
 }
 viewer.pose=pose;viewer.W=W;viewer.amb=saveAmb;clock=saveClock;particles=saveParts;flash=saveFlash;return training.contact
}
function trainingVisuals(){if(!trainingVisible())return [];if(id==='zmey')return dragonTrainingVisuals();const z=trainingDistance(),hit=id==='hare'?(hareV3Contacts().filter(h=>h.time<=clock).at(-1)||null):training.contact,elapsed=hit?clock-hit.time:-1,impact=elapsed>=0&&elapsed<.30,shake=impact?Math.sin(elapsed*48)*.09*(1-elapsed/.30):0,arr=[];
 const add=(p,s,col,em=0)=>arr.push({p,s:s[0],scale:s,col,em});
 for(const b of dummyBoxes(z)){const p=b.c.slice();if(!b.base)p[2]+=shake;if(id==='bull'&&clip==='cast'&&hit&&elapsed>=0&&elapsed<bullResinTiming().pool&&b.base)p[1]-=.015;if(id==='kolobok'&&clip==='cast'&&hit&&elapsed>=0)p[2]+=.65*sst(0,.27,elapsed);add(p,b.s,impact&&b.hit?'#e7a666':b.col,0)}
 // dashed ruler on the floor, extending toward the target.
 for(let i=1;i<z-.65;i+=.5){add([0,.025,i],[.10,.035,.23],'#71806f');if(Math.abs(i-Math.round(i))<.01)add([0,.028,i],[.46,.036,.055],'#9caa92')}
 for(let a=0;a<16;a++){let angle=a*Math.PI/8;add([Math.cos(angle)*.92,.04,z+Math.sin(angle)*.92],[.13,.045,.13],impact?'#ffbf57':'#9e7f48',impact?1:0)}
 if(id==='vovkulaka'&&clip==='cast'&&hit&&elapsed>=0&&elapsed<3){for(let i=0;i<9;i++){let age=(elapsed*1.25+i/9)%1,xx=Math.sin(i*2.4)*.43;add([xx,2.85-age*1.65,z-.48-.08*Math.sin(i)],[.065,.11+.13*age,.065],'#a8322a',0)}for(let i=0;i<3;i++){let x=-.27+i*.27;add([x,2.23,z-.40],[.055,.43,.035],'#772e29',0)}}if(impact){let u=elapsed/.30;for(let i=0;i<25;i++){let a=i*2.39996;let radius=.1+u*.85;add([hit.point[0]+Math.cos(a)*radius,hit.point[1]+Math.sin(a)*radius+.12,hit.point[2]-.16-u*.35],[.09*(1-u)+.03,.12*(1-u)+.04,.09*(1-u)+.03],id==='zmey'?'#ffce44':'#f1e4c4',1)}}
 return arr
}
function dragonTrainingVisuals(){let arr=[];const add=(p,s,col,em=0)=>arr.push({p,s:s[0],scale:s,col,em});for(const target of dragonTargets()){const hits=(training.contacts||[]).filter(c=>c.target===target.head&&clock>=c.time),hit=hits.at(-1),elapsed=hit?clock-hit.time:-1,impact=elapsed>=0&&elapsed<.30,shake=impact?Math.sin(elapsed*48)*.09*(1-elapsed/.30):0;for(const b of targetBoxes(target)){let p=b.c.slice();if(!b.base)p[2]+=shake;add(p,b.s,impact&&b.hit?'#e7a666':b.col);}for(let a=0;a<16;a++){let angle=a*Math.PI/8;add([target.x+Math.cos(angle)*.92,.04,target.z+Math.sin(angle)*.92],[.13,.045,.13],impact?'#ffbf57':hit?'#b35b36':'#9e7f48',impact?1:0);}for(let f=.12;f<.95;f+=.075)add([target.x*f,.025,target.z*f],[.09,.035,.20],'#71806f');}return arr}
function sceneParticles(){if(id==='masha')return mashaTrainingVisuals().concat(particles);if(id==='duckhealer')return duckTrainingVisuals().concat(particles);if(id==='ivasyk')return trainingVisuals().concat(particles.filter(p=>!p.art&&(typeof document==='undefined'||backend!=='three'||!p.waterFX)));if(id==='ramrider')return trainingVisuals().concat(particles.filter(p=>!p.art));if(id==='sirko')return trainingVisuals().concat(particles.filter(p=>!p.art&&!p.sirkoLegacy));if(id==='mouse')return particles.concat(trainingVisuals());if(id==='zmey'){let old=particles;particles=old.slice();for(const hit of training.enabled?(training.contacts||[]):[]){let dt=clock-hit.time;if(dt>=0&&dt<.38){fxBurst(hit.point,dt/.38,91+dragonHeads().indexOf(hit.head)*17,['#fff1bb','#ffb33b','#f56b24'],22);fxRing(hit.x,hit.z,.045,.30+dt*3,.045,'#f28a36');}}let out=particles.concat(trainingVisuals());particles=old;return out;}let old=particles;let hit=training.enabled?training.contact:null;if(hit&&clock>=hit.time&&clock-hit.time<.38){particles=old.slice();fxBurst(hit.point,(clock-hit.time)/.38,91,id==='zmey'?['#fff1bb','#ffb33b','#f56b24']:['#f6dfbd','#bd4639','#d5ab73'],22);if(id==='zmey')fxRing(0,trainingDistance(),.045,.30+(clock-hit.time)*3,.045,'#f28a36');let out=particles.concat(trainingVisuals());particles=old;return out;}return old.concat(trainingVisuals())}
function sirkoGuardPreview(){if(id!=='sirko')return;training.enabled=true;training.preset='near';training.cache='';setClip('hit');}
function syncTraining(){mashaPoisonPanel();syncMouseLab();let sb=$('#sirkoGuardTest');if(sb)sb.hidden=id!=='sirko';if(goatSwarmOn()){let st=goatSwarmState(clock),el=$('#trainingStatus');el.hidden=false;$('#dummyToggle').classList.add('active');$('#dummyToggle').setAttribute?.('aria-pressed','true');$('#dummyDistance').value=goatsDistance();el.textContent='Зграя: '+st.count+'/'+st.max+' · ATK ватажка '+st.atk.toFixed(1)+' (+'+Math.round(st.bonus*100)+'%) · ATK побратима '+(st.atk*st.factor).toFixed(1)+' · вороги '+st.enemies.filter(e=>e.hp>0).length+'/5';$('#dummyValue').textContent=goatsDistance().toFixed(1)+' u';return;}let z=trainingDistance(),el=$('#trainingStatus'),a=['attack','cast'].includes(clip);$('#dummyDistance').value=z;$('#dummyValue').textContent=z.toFixed(1)+' u';$('#dummyToggle').classList.toggle('active',training.enabled);$('#dummyToggle').setAttribute?.('aria-pressed',String(training.enabled));el.hidden=!training.enabled;if(!training.enabled)return;if(id==='duckhealer'&&clip==='cast'){el.textContent=z>5.5?'ПОЗА ДАЛЬНІСТЮ':clock<1.46?'Q · ЦІЛЮЩЕ ПІР’Я':star>=2?'ЛІКУВАННЯ · 2 СОЮЗНИКИ':'ЛІКУВАННЯ · 1 СОЮЗНИК';el.style.color='#9ed3c1';return;}if(id==='sirko'&&clip!=='attack'){let ev=sirkoEvents(clock),heal=ev.some(e=>e.type==='heal'),guard=ev.some(e=>e.type==='guardMitigation');el.textContent=clip==='cast'?(heal?'ЛІКУВАННЯ'+(star>=2?' + СУСІДИ':'')+(star===3?' + ФІЗИЧНИЙ ЩИТ':''):z>6.5?'ПОЗА ДАЛЬНІСТЮ':'Q · НАКОПИЧЕННЯ'):clip==='hit'?(guard?'ОХОРОНЕЦЬ · ПОГЛИНАННЯ':sirkoGuardAlly(z)?'P · ОЧІКУВАННЯ УДАРУ':'ПОЗА АУРОЮ'):sirkoGuardAlly(z)?'СОЮЗНИК ПІД ЗАХИСТОМ':'СОЮЗНИК ПОЗА АУРОЮ';el.style.color='#9ed3c1';return;}let hit=trainingContact(),past=hit&&clock>=hit.time,ended=a&&clock>=clipDuration()-.02;let bleed=id==='vovkulaka'&&clip==='cast'&&past?Math.max(0,3-(clock-hit.time)):0;let resin=id==='bull'&&clip==='cast'&&past?bullResinTiming():null;let resinAge=resin?clock-hit.time:0;let label=resin&&resinAge<resin.stun?'ОЦІПЕНІННЯ '+(resin.stun-resinAge).toFixed(1)+' с':resin&&resinAge<resin.pool?'У СМОЛІ '+(resin.pool-resinAge).toFixed(1)+' с':id==='zmey'&&a?((clip==='cast'?'ЦІЛІ ':'ВЛУЧАННЯ ')+(training.contacts||[]).filter(c=>clock>=c.time).length+'/'+(clip==='cast'?dragonTargets().length:star)+(ended?' · КІНЕЦЬ':'')):!a?'МАНЕКЕН':bleed>0?'КРОВОТЕЧА '+bleed.toFixed(1)+' с':past?'КОНТАКТ '+hit.time.toFixed(2)+' с':ended?'ПРОМАХ':'ОЧІКУВАННЯ';el.textContent=(id==='masha'||id==='duckhealer'||id==='zmey'||id==='ivasyk'?'RANGED · ': 'MELEE · ')+label+' · '+z.toFixed(1)+' u';el.style.color=past?'#9ed3a2':ended?'#e8a17e':'#e4b96c'}
function setTrainingPreset(value){training.preset=value;$('#dummyPreset').value=value;training.cache='';syncTraining()}
let soundOn=false,audioCtx=null,roarPlayed=false;
function playRoar(){if(!soundOn||!audioCtx||audioCtx.state!=='running')return;let A=audioCtx,now=A.currentTime,d=.56,buffer=A.createBuffer(1,Math.floor(A.sampleRate*d),A.sampleRate),data=buffer.getChannelData(0),phase=0,lp=0;for(let i=0;i<data.length;i++){let t=i/A.sampleRate,u=t/d,env=Math.sin(Math.PI*u)**.7;phase+=2*Math.PI*(75+38*Math.sin(Math.PI*u)-14*u)/A.sampleRate;let noise=(vfxRand(i*3+91)*2-1);lp=.84*lp+.16*noise;data[i]=env*(.39*Math.sin(phase+.7*Math.sin(phase*.47))+.28*Math.sin(phase*2)+.32*lp)*(1+.12*Math.sin(t*49));}let src=A.createBufferSource(),filter=A.createBiquadFilter(),gain=A.createGain();src.buffer=buffer;filter.type='lowpass';filter.frequency.value=720;gain.gain.value=.45;src.connect(filter);filter.connect(gain);gain.connect(A.destination);src.start(now);}
function mouseDuration(){return ({idle:4.2,walk:.54,attack:.94,cast:star===3&&training.mouseKill?2.84:1.42,hit:.4,stun:1.2,knock:.72,jump:.72,death:2.55,victory:3.2})[clip]||1.2}
function mousePose(t,skipDrop=false){
 const P=viewer.pose;for(const p of P){p.r=[0,0,0];p.t=[0,0,0];p.w=0}
 const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v;
 const K=keys=>KF(t,keys),cycle=clip==='idle'?4.2:3,s=Math.sin(t*Math.PI*2/cycle),p=clamp(t/mouseDuration(),0,1);
 tr('Root',1,-.025+.018*s);r('Body',0,10);r('Body',2,1.5*s);r('Head',0,-8);r('Head',1,3*Math.sin(t*Math.PI*2/cycle));r('EarL',2,-5+2*s);r('EarR',2,5+2*s);r('Cape',0,-9+4*s);r('Cape',2,3*s);
 for(let i=0;i<6;i++){r('Tail'+i,0,i===0?-14:6);r('Tail'+i,1,10*Math.sin(t*4*Math.PI/cycle-i*.65));}
 for(let [n,k] of [['L',1],['R',-1]]){r(n+'UpperArm',2,k*22);r(n+'UpperArm',0,-12);r(n+'LowerArm',0,-28);r(n+'UpperLeg',2,k*5);r(n+'UpperLeg',0,-13);r(n+'LowerLeg',0,24);r(n+'Foot',0,-11)}
 r('Blade',0,-18);r('Shard',0,-18);
 if(clip==='walk'){
  const phase=t/.54*2*Math.PI,w=Math.sin(phase),c=Math.cos(phase);
  tr('Root',1,-.075+.065*Math.abs(w));r('Body',0,17);r('Body',1,9*w);r('Body',2,5*w);r('Head',0,-12);r('Head',1,-7*w);r('Cape',0,-48+9*Math.sin(phase-.9));r('Cape',2,9*Math.sin(phase-.7));
  for(let [n,k] of [['L',1],['R',-1]]){let q=phase+(k===1?0:Math.PI),v=Math.sin(q),lift=Math.max(0,Math.cos(q));
   r(n+'UpperLeg',0,47*v);r(n+'LowerLeg',0,49*lift-8);r(n+'Foot',0,-21*lift-13*v);r(n+'UpperArm',0,-37*v+16);r(n+'LowerArm',0,-10*lift);r(n+'UpperArm',2,-k*10);}
  for(let i=0;i<6;i++){r('Tail'+i,0,-12);r('Tail'+i,1,12*Math.sin(phase-i*.8));}
  r('EarL',0,6*c);r('EarR',0,6*Math.cos(phase-.4));
 }

 if(clip==='idle'){
  let q=t%4.2,phase=q/4.2*2*Math.PI;
  const flick=KF(q,[[0,0],[.80,0],[1.02,1],[1.16,-.28],[1.43,0],[4.2,0]]),check=KF(q,[[0,0],[2.12,0],[2.50,1],[2.88,1],[3.32,0],[4.2,0]]);
  r('RHand',0,8*Math.sin(phase+.3)-15*check);r('RHand',1,13*Math.sin(phase)+30*check);r('RHand',2,-8*Math.sin(phase+.3)-18*check);
  r('LHand',0,9*Math.sin(phase+2.1)-38*flick);r('LHand',1,14*Math.sin(phase+1.6)+64*flick);r('LHand',2,9*Math.sin(phase+1.6)+22*flick);
  r('LUpperArm',0,-11*flick);r('LLowerArm',0,-16*flick);r('RUpperArm',0,-20*check);r('RLowerArm',0,-36*check);r('RUpperArm',2,-5*check);
  r('Head',1,-13*check+5*flick);r('Head',0,8*check);r('Body',1,-5*check+3*flick);
 }
 if(clip==='attack'){
  const v=mouseAttackVariant(),left=v===1,n=left?'L':'R',other=left?'R':'L',k=left?1:-1,blade=left?'Shard':'Blade',stab=v===2;
  const wind=K([[0,0],[.16,1],[.28,0],[.94,0]]),drive=K([[0,0],[.16,0],[.33,1],[.42,.88],[.67,0],[.94,0]]),follow=K([[0,0],[.32,0],[.43,1],[.55,.65],[.94,0]]),snap=K([[0,0],[.20,0],[.30,1],[.39,.8],[.49,-.18],[.64,0],[.94,0]]),reset=K([[0,0],[.50,0],[.66,1],[.83,0],[.94,0]]);
  const reach=training.enabled?Math.min(stab?1.12:.98,Math.max(.35,trainingDistance()-.88)):(stab?.88:.62);
  tr('Root',2,-.12*wind+reach*drive+.12*follow);tr('Root',1,-.14*wind-.075*drive);
  r('Body',1,k*((stab?19:39)*wind-(stab?29:48)*drive-12*follow));r('Body',0,-6*wind+14*drive);r('Body',2,-k*9*drive);r('Head',1,-k*27*wind+k*27*drive);r('Head',0,-9*drive);
  r(n+'UpperArm',0,(stab?27:49)*wind-(stab?106:92)*drive-12*follow);r(n+'UpperArm',2,k*((stab?10:32)*wind-(stab?32:40)*drive-10*follow));r(n+'LowerArm',0,-22*wind+(stab?35:19)*drive);
  r(n+'Hand',0,-12*wind+(stab?-14:12)*snap+12*reset);r(n+'Hand',1,k*((stab?12:38)*wind-(stab?15:48)*snap+22*reset));r(n+'Hand',2,k*((stab?5:12)*wind-(stab?8:24)*snap));
  r(blade,0,-29*wind-25*drive);r(blade,2,k*(18*wind-25*drive));
  r(other+'UpperArm',0,-20*wind+28*drive-12*reset);r(other+'UpperArm',2,k*12*drive);r(other+'LowerArm',0,-20*wind+12*follow);r(other+'Hand',1,-k*20*wind+k*22*follow);r(other+'Hand',2,-k*12*drive);
  r(n+'UpperLeg',0,-34*drive);r(n+'LowerLeg',0,23*drive);r(n+'Foot',0,15*drive);r(other+'UpperLeg',0,30*drive);r(other+'LowerLeg',0,17*wind);r('Cape',0,-30*drive+12*wind);r('Cape',2,k*22*follow);
 }

 r('Sheath',0,65);r('Sheath',2,-12);
 if(clip==='cast'){
  const tt=mouseCastLocal(t),H=keys=>KF(tt,keys);
  const reach=H([[0,0],[.15,1],[.33,.75],[.40,0],[1.42,0]]),wind=H([[0,0],[.36,0],[.58,1],[.68,.7],[.74,0],[1.42,0]]),throwing=H([[0,0],[.61,0],[.73,1],[.84,.85],[1.03,0],[1.42,0]]),recover=H([[0,0],[.90,0],[1.12,1],[1.42,0]]);
  tr('Root',1,-.06*reach-.09*wind-.045*throwing);tr('Root',2,-.08*wind+.25*throwing);r('Body',1,12*reach+39*wind-48*throwing+12*recover);r('Body',0,10*reach-17*wind+18*throwing);r('Head',1,-8*reach-30*wind+31*throwing);r('Head',0,-8*throwing);
  r('RUpperArm',0,-15*wind+25*throwing);r('RUpperArm',2,-16*wind+9*throwing);r('RLowerArm',0,-12*wind);
  r('LUpperLeg',0,-24*throwing+8*wind);r('RUpperLeg',0,20*throwing-6*wind);r('LFoot',0,11*throwing);r('Cape',0,-26*throwing+10*wind);r('Cape',2,-15*throwing+10*wind);
  r('CrystalPouchFlap',0,H([[0,0],[.23,0],[.30,-108],[.42,-108],[.50,0],[1.42,0]]));
 }

 if(clip==='hit'){let a=KF(p,[[0,0],[.2,1],[1,0]]);tr('Root',2,-.19*a);r('Body',0,-30*a);r('Head',0,-16*a);r('LUpperArm',2,22*a);r('RUpperArm',2,-22*a);}

 if(clip==='death'){
  const shock=K([[0,0],[.12,1],[.34,0],[2.55,0]]),stagger=K([[0,0],[.20,1],[.40,-.7],[.61,.3],[.85,0],[2.55,0]]),kneel=K([[0,0],[.25,0],[.76,1],[1.05,1],[1.65,0],[2.55,0]]),fall=K([[0,0],[.98,0],[1.20,.18],[1.55,1],[2.55,1]]),settle=K([[0,0],[1.55,0],[1.70,1],[1.91,-.20],[2.12,0],[2.55,0]]),end=K([[0,0],[1.58,0],[2.12,1],[2.55,1]]);
  tr('Root',1,-.32*kneel-.54*fall+.025*settle);tr('Root',2,-.19*shock-.14*stagger+.52*fall);tr('Root',0,.12*stagger-.14*fall);r('Root',0,77*fall);r('Root',2,11*stagger-9*fall);r('Root',1,-13*stagger+15*fall);
  r('Body',0,-26*shock+37*kneel+9*fall);r('Body',2,-9*stagger);r('Head',0,-22*shock+20*kneel+7*fall);r('Head',1,14*stagger-10*fall);
  r('LUpperLeg',0,-43*kneel+12*fall);r('LLowerLeg',0,73*kneel-8*fall);r('LFoot',0,-18*kneel);r('RUpperLeg',0,28*kneel+9*fall);r('RLowerLeg',0,48*kneel-4*fall);r('RFoot',0,-25*kneel);
  r('LUpperArm',0,-30*shock-25*kneel-50*fall);r('RUpperArm',0,22*shock-55*kneel-36*fall);r('LUpperArm',2,24*shock+22*fall);r('RUpperArm',2,-18*shock-27*fall);r('LLowerArm',0,18*fall);r('RLowerArm',0,-15*kneel+22*fall);r('LHand',2,24*fall);r('RHand',2,-20*fall);
  r('EarL',2,32*fall);r('EarR',2,-30*fall);r('Cape',0,20*kneel+18*fall-9*settle);r('Cape',2,10*stagger);for(let i=0;i<6;i++){j('Tail'+i).r[0]=i===0?-14*(1-fall):6*(1-fall);j('Tail'+i).r[1]*=1-end;}
  if(t>.85)for(let n of ['EyeL','EyeR'])tr(n,2,-.10*KF(t,[[.85,0],[1.15,1],[2.55,1]]));
  // Remove residual breathing and ear wobble in the final, settled pose.
  if(end>0){tr('Root',1,-.018*s*end);r('Body',2,-1.5*s*end);r('Head',1,-3*Math.sin(t*Math.PI*2/cycle)*end);r('EarL',2,-2*s*end);r('EarR',2,-2*s*end);r('Cape',0,-4*s*end);r('Cape',2,-3*s*end);}
 }
 if(clip==='victory'){
  const look=K([[0,0],[.32,1],[.63,0],[3.2,0]]),cross=K([[0,0],[.38,0],[.72,1],[.94,1],[1.25,0],[3.2,0]]),flourish=K([[0,0],[.90,0],[1.30,1],[1.65,.8],[2.05,0],[3.2,0]]),salute=K([[0,0],[1.65,0],[2.13,1],[2.56,1],[2.94,.72],[3.2,.72]]),bow=K([[0,0],[2.25,0],[2.48,1],[2.75,0],[3.2,0]]);
  tr('Root',1,.065*salute-.07*bow);r('Body',0,-9*salute+12*bow);r('Body',1,-14*look+12*flourish-5*salute);r('Head',1,22*look-9*flourish);r('Head',0,-9*salute+17*bow);
  r('LUpperArm',0,-43*cross-12*flourish-10*salute);r('RUpperArm',0,-48*cross-66*flourish-95*salute);r('LUpperArm',2,-32*cross+24*flourish+8*salute);r('RUpperArm',2,29*cross-32*flourish-12*salute);
  r('LLowerArm',0,-48*cross+12*flourish);r('RLowerArm',0,-42*cross-12*salute);r('LHand',1,42*cross-35*flourish);r('RHand',1,-45*cross+105*flourish);r('RHand',2,-38*flourish+16*salute);r('RHand',0,-20*salute+17*flourish);r('LHand',2,24*cross);
  r('LUpperLeg',0,-10*bow);r('RUpperLeg',0,-10*bow);r('LLowerLeg',0,16*bow);r('RLowerLeg',0,16*bow);r('Cape',0,-24*flourish+8*bow);r('Cape',2,12*flourish);
 }
 if(clip==='idle'&&t%4.2>3.64&&t%4.2<3.79){for(let n of ['EyeL','EyeR'])tr(n,2,-.085);}

 if(clip==='jump'){let a=Math.sin(p*Math.PI);tr('Root',1,.65*a);r('Body',0,12*a);for(let n of ['L','R']){r(n+'UpperLeg',0,-25*a);r(n+'LowerLeg',0,45*a)}}
 if(clip==='stun'){r('Head',2,12*Math.sin(t*9));r('Body',2,8*Math.sin(t*7))}
 if(clip==='knock'){let a=Math.sin(p*Math.PI);tr('Root',2,-.38*a);tr('Root',1,.18*a);r('Body',0,-28*a)}
 viewer.amb=t;viewer._fk(0);if(clip==='cast')mouseCastGrip(t);if(clip==='death'){mouseGroundBody(t);if(!skipDrop)mouseDropDaggers(t);}
}
function mouseAttackVariant(){return ((attackIndex%3)+3)%3;}
function mouseGroundBody(t){
 const W=viewer.W,src=viewer.model.parts;let low=Infinity;
 for(const p of src){if(p.j==='Blade'||p.j==='Shard'||(p.st&&(star<p.st[0]||star>p.st[1])))continue;let M=W[viewer.jidx[p.j]],cy=vfxPoint(M,...p.c)[1],extent=(Math.abs(M[1])*p.s[0]+Math.abs(M[5])*p.s[1]+Math.abs(M[9])*p.s[2])*.5;low=Math.min(low,cy-extent);}
 if(!Number.isFinite(low))return;let shift=Math.max(0,.022-low);if(t>1.55&&low>.022)shift=-(low-.022)*KF(t,[[1.55,0],[1.88,1],[2.55,1]]);
 for(const M of W)M[13]+=shift;
}
function mouseDropDaggers(t){
 const W=viewer.W,P=viewer.pose,A=viewer.amb;for(const [name,release,k] of [['Shard',.46,1],['Blade',.89,-1]]){
  if(t<release)continue;
  viewer.pose=viewer._emptyPose();viewer.W=[];mousePose(release,true);
  const M=viewer.W[viewer.jidx[name]],start=[M[12],M[13],M[14]],q=mvMatQuat(M),end=[start[0]+k*.31,.065,start[2]+.28],endQ=mvQeuler(90,0,k*35);
  const u=clamp((t-release)/.42,0,1),pos=vlerp(start,end,u);pos[1]=Math.max(.065,start[1]*(1-u*u)+end[1]*u*u+.055*Math.sin(u*Math.PI));
  W[viewer.jidx[name]]=mvTRS(pos,mouseMixQ(q,endQ,u));viewer.pose=P;viewer.W=W;viewer.amb=A;
 }
}
function mouseCastLocal(t){return star===3&&training.mouseKill&&t>=1.42?t-1.42:t}
function mouseMixQ(a,b,u){let sign=a.reduce((s,v,i)=>s+v*b[i],0)<0?-1:1,q=a.map((v,i)=>v*(1-u)+b[i]*u*sign),l=Math.hypot(...q)||1;return q.map(v=>v/l)}
function mouseCastGrip(t){
 const tt=mouseCastLocal(t),W=viewer.W,I=viewer.jidx,B=W[I.Body],origin=m=>[m[12],m[13],m[14]],bq=mvMatQuat(B),inv=mvQconj(bq),local=v=>mvQrotV(inv,v.map((x,k)=>x-B[12+k])),world=v=>vfxPoint(B,...v),oldHand=W[I.LHand],oldDagger=W[I.Shard],socket=W[I.Sheath],socketQ=mvMatQuat(socket),oldP=local(origin(oldHand));
 const keys=[[0,oldP],[.17,[.67,.15,-.10]],[.22,[.67,.15,-.10]],[.33,[.55,.18,.23]],[.39,[.55,.18,.23]],[.49,[.79,.65,.15]],[.59,[.69,.82,-.18]],[.65,[.68,.80,-.22]],[.73,[.59,.70,.40]],[.84,[.47,.36,.48]],[.96,[.65,.18,.15]],[1.12,[.67,.15,-.10]],[1.17,[.67,.15,-.10]],[1.42,oldP]];
 let target=[0,1,2].map(k=>KF(tt,keys.map(x=>[x[0],x[1][k]])));
 // Elbow-guided, two-bone IK in body space: fixed bone lengths, elbow bends outward.
 let S=local(origin(W[I.LUpperArm])),delta=target.map((v,k)=>v-S[k]),len=Math.hypot(...delta)||1,dir=delta.map(v=>v/len);
 const A=.27,C=Math.hypot(.24,.03),dist=clamp(len,.055,A+C-.004),along=(A*A-C*C+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,A*A-along*along));
 const pole=[1,-.1,-.15],dot=pole.reduce((s,v,k)=>s+v*dir[k],0),side=vfxNorm(pole.map((v,k)=>v-dot*dir[k]));
 const elbow=S.map((v,k)=>v+dir[k]*along+side[k]*height),hand=S.map((v,k)=>v+dir[k]*dist);
 const U=vfxNorm(elbow.map((v,k)=>v-S[k])),L=vfxNorm(hand.map((v,k)=>v-elbow[k])),upperQ=mvQmul(bq,mvSwing([0,-1,0],U)),lowerQ=mvQmul(bq,mvSwing(vfxNorm([0,-.24,.03]),L));
 const throwQ=mvQmul(bq,mvQeuler(KF(tt,[[0,0],[.39,-20],[.59,-140],[.65,-150],[.73,-80],[.84,10],[1.42,0]]),0,-20));
 const lock=KF(tt,[[0,0],[.17,1],[.22,1],[.33,0],[.96,0],[1.12,1],[1.17,1],[1.42,0]]);
 const handQ=mouseMixQ(throwQ,socketQ,lock),blend=KF(tt,[[0,0],[.17,1],[1.17,1],[1.42,0]]);
 const poseMat=(original,p,q)=>mvTRS(vlerp(origin(original),world(p),blend),mouseMixQ(mvMatQuat(original),q,blend));
 W[I.LUpperArm]=poseMat(W[I.LUpperArm],S,upperQ);W[I.LLowerArm]=poseMat(W[I.LLowerArm],elbow,lowerQ);W[I.LHand]=poseMat(oldHand,hand,handQ);
 const activeGrip=mvTRS(origin(W[I.LHand]),mvMatQuat(W[I.LHand]));
 const held=mvTRS(vlerp(origin(oldDagger),origin(activeGrip),blend),mouseMixQ(mvMatQuat(oldDagger),mvMatQuat(activeGrip),blend));
 // Exactly one dagger mesh: hand until stow, then belt socket, then back to hand.
 W[I.Shard]=tt>=.20&&tt<1.15?socket:held;
}
function mouseHandAt(t){
 const P=viewer.pose,W=viewer.W,A=viewer.amb;viewer.pose=viewer._emptyPose();viewer.W=[];mousePose(t);
 const H=viewer.W[viewer.jidx.LHand],out={p:vfxPoint(H,0,-.02,.04),dir:vfxNorm([H[8],H[9],H[10]])};
 viewer.pose=P;viewer.W=W;viewer.amb=A;return out;
}
function mouseBladeAt(t,name){
 const P=viewer.pose,W=viewer.W,A=viewer.amb;viewer.pose=viewer._emptyPose();viewer.W=[];
 mousePose(t);let m=viewer.W[viewer.jidx[name]],k=name==='Blade'?-1:1;
 let result=[vfxPoint(m,0,-.22,0),vfxPoint(m,k*(star===3?.64:.43),star===3?-1.03:-.81,0)];
 viewer.pose=P;viewer.W=W;viewer.amb=A;return result;
}
function mouseContact(){
 if(!training.enabled||!['attack','cast'].includes(clip))return null;
 const z=trainingDistance(),key=[id,star,clip,attackIndex,z].join('/');
 if(training.cache===key)return training.contact;
 training.cache=key;training.contact=null;
 if(clip==='cast'){if(z<=9)training.contact={time:1.06,point:[0,1.34,z-.36]};return training.contact;}
 if(z>2.7)return null;
 let boxes=dummyBoxes(z),name=mouseAttackVariant()===1?'Shard':'Blade';
 for(let t=.20;t<=.55;t+=1/90){let [a,b]=mouseBladeAt(t,name);for(let n=0;n<=12;n++){let p=a.map((v,k)=>v+(b[k]-v)*n/12);if(overlapDummy(p,[.23,.23,.23],boxes)){training.contact={time:t,point:p};return training.contact;}}}
 return null;
}
function mouseCombatEvents(t=clock){
 const events=[],isolated=training.mouseIsolated===true,alliance=training.mouseAlliance??1;
 const hit=training.enabled?mouseContact():training.mouseHitConfirmed?{time:clip==='cast'?1.06:.33,point:[0,1.34,clip==='cast'?5.44:1.25]}:null;
 if(!hit||t<hit.time)return events;
 if(clip==='attack'){
  events.push({type:'hit',time:hit.time,point:hit.point});
  if(isolated){events.push({type:'isolatedBonus',time:hit.time,point:hit.point,level:alliance});
   if(alliance>=3){let amount=Math.max(0,Math.min(10,training.mouseTargetMana??60,65-(training.mouseHeroMana??25)));if(amount>0)events.push({type:'manaSteal',time:hit.time,point:hit.point,amount});}}
 }
 if(clip==='cast'){
  events.push({type:'crystalHit',time:hit.time,point:hit.point});
  if(star>=2){let amount=Math.min(15,Math.max(0,training.mouseTargetMana??60));if(amount>0)events.push({type:'manaBurn',time:hit.time,point:hit.point,amount});}
  if(star===3&&training.mouseKill&&t>=2.48){events.push({type:'repeatCrystal',time:2.48,point:hit.point});let amount=Math.min(15,Math.max(0,(training.mouseTargetMana??60)-15));if(amount>0)events.push({type:'manaBurn',time:2.48,point:hit.point,amount});}
 }
 return events;
}
function mouseCrystalFX(pt,dir,t,col,core,size=1){
 const q=mvSwing([0,0,1],dir),right=vfxNorm([dir[2],0,-dir[0]]),up=vfxNorm([dir[1]*right[2]-dir[2]*right[1],dir[2]*right[0]-dir[0]*right[2],dir[0]*right[1]-dir[1]*right[0]]);
 for(let i=0;i<7;i++){let f=i/6,w=(.055+Math.sin(f*Math.PI)*.17)*size,d=(f-.5)*.49*size,c=pt.map((x,k)=>x+dir[k]*d);vfxP(c,w,i===3?core:col,.85,[w,w,.092*size],q);}
 for(let k=0;k<4;k++){let a=t*17+k*Math.PI/2,offset=pt.map((x,i)=>x+(right[i]*Math.cos(a)+up[i]*Math.sin(a))*.115*size);vfxP(offset,.05*size,k%2?core:col,.75,[.045*size,.045*size,.24*size],q);}
}
function mouseEventFX(){
 for(const e of mouseCombatEvents()){
  const dt=clock-e.time,pt=e.point;
  if(e.type==='isolatedBonus'&&dt<.32){
   const u=dt/.32;for(let i=0;i<4;i++){let a=i*Math.PI/2+.785;let x=Math.cos(a)*(.34+.22*u),y=Math.sin(a)*(.34+.22*u);fxLine([pt[0]+x,pt[1]+y,pt[2]-.07],[pt[0]+x*.64,pt[1]+y*.64,pt[2]-.08],.045*(1-u)+.01,'#f1ba58',.85);}
   if(e.level>=2)fxRing(0,pt[2]+.3,.05,.22+u*.48,.023*(1-u)+.009,'#d99b42',.6);
  }
  if(e.type==='manaSteal'&&dt<.48){
   const u=dt/.48,heart=vfxPoint(viewer.W[viewer.jidx.Body],0,.38,.35);
   for(let i=0;i<6;i++){let v=clamp(u*1.35-i*.06,0,1),a=i*2.399+v*5;let p=pt.map((x,k)=>x+(heart[k]-x)*v+(k===0?Math.cos(a)*.23*Math.sin(v*Math.PI):k===1?.40*Math.sin(v*Math.PI):0));
    if(v>0&&v<1){let next=p.map((x,k)=>x+(heart[k]-pt[k])*.13);fxLine(p,next,.047*(1-v)+.014,i%2?'#40c7ff':'#8ce9ff',1);vfxP(p,.075,'#b3f5ff',1);}}
   if(u<.5)fxRing(0,pt[2]+.3,.07,.28+u*.42,.032,'#42c9ff',1);
   if(u>.65){let q=(u-.65)/.35;for(let i=0;i<6;i++){let a=i*1.047;vfxP([heart[0]+Math.cos(a)*.24*q,heart[1]+Math.sin(a)*.24*q,heart[2]],.06*(1-q)+.015,'#9eeaff',1);}}
  }
  if(e.type==='manaBurn'&&dt<.40){
   const u=dt/.40;for(let i=0;i<9;i++){let a=i*2.399,rad=.08+u*.55;let p=[pt[0]+Math.cos(a)*rad,pt[1]+.15+u*.55,pt[2]+Math.sin(a)*rad];fxLine(p,[p[0],p[1]+.17*(1-u)+.045,p[2]],.048*(1-u)+.012,i%2?'#3f7eff':'#a0c5ff',.85);}
   fxRing(0,pt[2]+.3,.055,.28+u*.4,.031*(1-u)+.009,'#4d83ff',.9);
  }
 }
}
function mouseVFX(){
 const z=training.enabled?trainingDistance():5.8;

 if(clip==='idle'){
  let t=clock%4.2;for(const [n,at] of [['Shard',1.04],['Blade',2.52]]){let u=(t-at)/.17;if(u>=0&&u<1){let [a,b]=mouseBladeAt(t,n),p=vlerp(a,b,.8),s=Math.sin(Math.PI*u);fxLine([p[0]-.08*s,p[1],p[2]],[p[0]+.08*s,p[1],p[2]],.012+.012*s,'#f1e8ca',.7);fxLine([p[0],p[1]-.08*s,p[2]],[p[0],p[1]+.08*s,p[2]],.012+.012*s,'#f1e8ca',.7);}}return;
 }
 if(clip==='death'){
  for(const [name,at] of [['Shard',.88],['Blade',1.31]]){let u=(clock-at)/.23;if(u>=0&&u<1){let M=viewer.W[viewer.jidx[name]],p=[M[12],.06,M[14]];for(let i=0;i<7;i++){let a=i*2.399,rad=.08+u*.20;vfxP([p[0]+Math.cos(a)*rad,.055+.13*Math.sin(u*Math.PI),p[2]+Math.sin(a)*rad],.035*(1-u)+.012,i%2?'#c3ab80':'#7b6959',0);}}}
  let u=(clock-1.55)/.43;if(u>=0&&u<1){let R=viewer.W[viewer.jidx.Root],p=[R[12],.06,R[14]+.42];for(let i=0;i<12;i++){let a=i*2.399,rad=.2+u*.48;vfxP([p[0]+Math.cos(a)*rad,.06+.2*Math.sin(u*Math.PI),p[2]+Math.sin(a)*rad],.07*(1-u)+.017,i%2?'#807364':'#b1a08b',0);}}
  let fade=clamp((clock-1.48)/.75,0,1);if(fade>0&&fade<1)for(let i=0;i<6;i++){let a=i*2.399;vfxP([-.2+Math.cos(a)*.33,.25+fade*.52,.55+Math.sin(a)*.30],.055*(1-fade)+.012,'#b75d91',.65);}return;
 }
 if(clip==='victory'){
  if(clock>=1.05&&clock<1.85){for(const name of ['Blade','Shard']){let last=null;for(let i=0;i<7;i++){let t=clock-i*.026;if(t<1.05||t>1.72)continue;let [a,b]=mouseBladeAt(t,name),f=1-i/7,pt=vlerp(a,b,.87);if(last)fxLine(pt,last,.035*f+.009,star===3?'#edbd62':'#b7a3ef',.7);last=pt;}}}
  let u=(clock-2.13)/.45;if(u>=0&&u<1){let [a,b]=mouseBladeAt(clock,'Blade'),p=vlerp(a,b,.83),r=.07+.17*u;for(let i=0;i<4;i++){let a=i*Math.PI/2;fxLine([p[0]+Math.cos(a)*r*.35,p[1]+Math.sin(a)*r*.35,p[2]],[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r,p[2]],.026*(1-u)+.01,'#ffe1a3',.9);}}return;
 }

 if(clip==='walk'){
  let t=clock%.54;for(let n=0;n<12;n++){let age=(t+n*.045)%.54;if(age>.23)continue;let s=1-age/.23,k=n%2?1:-1;vfxP([k*(.22+.16*vfxRand(n)),.045+age*.40,-.20-age*2.2],.055*s+.018,n%3?'#8f8271':'#c5ad8f',0);}
  return;
 }
 if(clip==='attack'){
  const name=mouseAttackVariant()===1?'Shard':'Blade',col=star===3?'#f05780':'#a47bff',tipColor=star===3?'#ffe5ee':'#eee6ff';
  if(clock>=.21&&clock<.57){let last=null;for(let i=0;i<10;i++){let t=clock-i*.017;if(t<.21||t>.46)continue;let blade=mouseBladeAt(t,name),f=1-i/10;
   if(last){let [a,b]=blade;for(let k=0;k<5;k++){let v=.45+k*.1375,at=a.map((x,j)=>x+(b[j]-x)*v),bt=last[0].map((x,j)=>x+(last[1][j]-x)*v);fxLine(at,bt,(k===4?.045:.073)*f+.009,k===4?tipColor:col,k===4?1:.6);}}
   last=blade;
  }}
  let hit=training.enabled?mouseContact():{time:.33,point:[0,1.05,1.25]};
  if(hit){let u=(clock-hit.time)/.25;if(u>=0&&u<1){fxBurst(hit.point,u,17,[tipColor,col,'#eacfa4'],15);for(let n=0;n<5;n++){let a=n*1.257,pt=[hit.point[0]+Math.cos(a)*u*.6,hit.point[1]+Math.sin(a)*u*.45,hit.point[2]-.1];fxLine(pt,[pt[0]+Math.cos(a)*.12,pt[1]+Math.sin(a)*.12,pt[2]-.08],.035*(1-u)+.01,tipColor);}flash=.22*(1-u);}}
  mouseEventFX();return;
 }
 if(clip==='cast'){
  for(let n=0;n<(star===3&&training.mouseKill?2:1);n++){
   let t=clock-n*1.42,release=.73,impact=1.06,from=mouseHandAt(n*1.42+release).p,dest=[0,1.34,Math.min(z,9)-.36],col=n?'#e8446e':'#ac58e9',core=n?'#fff0d6':'#f1d0ff';
   const path=u=>from.map((v,k)=>v+(dest[k]-v)*u+(k===1?.18*Math.sin(u*Math.PI):0));

   // Same physical shard visible first in the open pouch, then in the gripping hand, then in flight.
   if(t>=.29&&t<release){
    const B=viewer.W[viewer.jidx.Body],H=viewer.W[viewer.jidx.LHand],pocket=vfxPoint(B,.55,.09,.24),hand=vfxPoint(H,0,-.02,.04),u=KF(t,[[.29,0],[.33,0],[.39,1],[release,1]]);
    const at=vlerp(pocket,hand,u),heldDir=vfxNorm(vlerp([0,1,0],[H[8],H[9],H[10]],u)),flightDir=vfxNorm(dest.map((v,k)=>v-from[k])),dir=vfxNorm(vlerp(heldDir,flightDir,KF(t,[[.64,0],[release,1]])));
    mouseCrystalFX(at,dir,t,col,core,star===3?1.2:1);
    if(t>.49)for(let k=0;k<5;k++){let a=t*24+k*1.257;vfxP([at[0]+Math.cos(a)*.14,at[1]+Math.sin(a)*.14,at[2]],.025,col,.75);}
   }

   if(t>=release&&t<=impact){let u=(t-release)/(impact-release),pt=path(u),ahead=path(Math.min(1,u+.02)),dir=vfxNorm(ahead.map((v,k)=>v-pt[k]));if(u>.98)dir=vfxNorm(dest.map((v,k)=>v-from[k]));mouseCrystalFX(pt,dir,t,col,core,star===3?1.2:1);
    for(let i=1;i<=12;i++){let v=Math.max(0,u-i*.027),w=1-i/13;fxLine(path(v),path(Math.max(0,v-.035)),.09*w+.009,i<3?core:col,.9);if(i%3===0){let a=path(v);vfxP([a[0]+(vfxRand(i)-.5)*.24,a[1]+(vfxRand(i+3)-.5)*.20,a[2]],.045*w,col,.8);}}
   }
   let u=(t-impact)/.35;if(u>=0&&u<1&&z<=9){fxBurst(dest,u,23+n,[core,col,'#a85bdf'],20);for(let i=0;i<8;i++){let a=i*2.399,rad=.08+u*.66,pt=[dest[0]+Math.cos(a)*rad,dest[1]+Math.sin(a)*rad*.65+.16*u,dest[2]-.12-u*.26];mouseCrystalFX(pt,vfxNorm([Math.cos(a),Math.sin(a)*.6,-.5]),t,col,core,.34*(1-u)+.08);}fxRing(0,z,.045,.18+u*.72,.034*(1-u)+.009,col,.75);flash=Math.max(flash,.14*(1-u));
    if(n){for(let i=0;i<3;i++){let y=dest[1]+(i-1)*.14;fxLine([-.5*(1-u),y,z-.43],[.5*(1-u),y+.32,z-.43],.04*(1-u)+.012,'#ff7789',1);}}
   }
  }
  mouseEventFX();
 }
}
function hareLanding(z){return [0,0,z+1.35]}
function harePath(t,z){
 let u=clamp((t-.23)/.55,0,1),v=u*u*(3-2*u),end=hareLanding(z)[2],zz=end*v;
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const x=1.65*smooth(zz/Math.max(.35,Math.min(1,z-.65)))*(1-smooth((zz-z-.65)/.70));
 return [x,1.52*Math.sin(Math.PI*u),zz];
}
function hareColor(){return star===3?'#8ef2cd':star===2?'#c2dc89':'#f3d9ac'}
function hareEvents(t){let z=trainingDistance(),e=[];if(clip==='attack')return hareV3Contacts().filter(h=>t>=h.time);if(clip==='cast'&&z<=9){if(t>=.23&&t<.78)e.push({type:'evasion_window',source:'hare',preview:true});if(t>=.78)e.push({type:'land',point:hareLanding(z),distance:1.35});for(const h of hareV3Contacts())if(t>=h.time)e.push(h);if(star>=2&&t>=.78)e.push({type:'attack_speed_buff',preview:true});if(star===3&&t>=.23&&t<1.43)e.push({type:'decoy',point:[0,0,0],duration:1.2,preview:true});}return e}
function hareDuration(){return ({idle:3,walk:.62,attack:star>=2?.72:.85,cast:1.55,hit:.42,death:1.65,victory:2.5})[clip]||1.2}
function harePose(t){
 const P=viewer.pose;for(const p of P){p.r=[0,0,0];p.t=[0,0,0];p.w=0}
 const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v;
 const K=(...keys)=>KF(t,keys),s=Math.sin(t*5),p=clamp(t/hareDuration(),0,1);
 tr('Root',1,-.11+.025*s);r('Body',0,8);r('Head',0,-8);r('Head',1,5*Math.sin(t*2.7));r('Scarf',0,8+8*s);r('ScarfTip',1,12*Math.sin(t*6-.6));r('Tail',0,10*s);
 for(let [side,k] of [['L',1],['R',-1]]){r('Ear'+side,2,-k*10+3*s);r('Ear'+side,0,9+4*Math.sin(t*5+k));r('EarTip'+side,0,7*Math.sin(t*6+k));r(side+'UpperArm',2,k*23);r(side+'UpperArm',0,-18);r(side+'LowerArm',0,-25);r(side+'UpperLeg',2,k*10);r(side+'UpperLeg',0,-18);r(side+'LowerLeg',0,33);r(side+'Foot',0,-15);}
 if(clip==='walk'){let a=t/.62*Math.PI*2;tr('Root',1,.10+.14*Math.abs(Math.sin(a)));r('Body',0,16);r('Head',0,-10);r('Scarf',0,-30);for(let [side,k] of [['L',1],['R',-1]]){let w=Math.sin(a)*k;r(side+'UpperLeg',0,48*w);r(side+'LowerLeg',0,35*Math.max(0,-w));r(side+'Foot',0,-20*w);r(side+'UpperArm',0,-32*w);r('Ear'+side,0,-22+10*Math.cos(a));}}
 if(clip==='attack'){let w=K([0,0],[.16,1],[.28,0],[.85,0]),a=K([0,0],[.16,0],[.31,1],[.42,.4],[.85,0]),b=K([0,0],[.34,0],[.51,1],[.65,.3],[.85,0]);tr('Root',2,-.18*w+.40*a+.24*b);r('Body',1,-40*w+65*a-65*b);r('RUpperArm',0,55*w-95*a);r('RUpperArm',2,-45*w+65*a);r('RLowerArm',0,20*w-20*a);r('LUpperArm',0,-75*b);r('LUpperArm',2,-60*b);r('Head',1,18*w-25*a+20*b);}

 if(clip==='cast'){
  let z=training.enabled?trainingDistance():4.5;
  if(z<=9){
   let c=K([0,0],[.18,1],[.23,1],[.38,0],[1.55,0]),u=clamp((t-.23)/.55,0,1),flight=Math.sin(Math.PI*u),pos=harePath(t,z),land=K([0,0],[.77,0],[.81,1],[.91,0],[1.55,0]),strike=K([0,0],[.83,0],[.91,1],[1.05,.35],[1.22,0]),back=K([0,0],[1.02,0],[1.13,1],[1.26,.15],[1.55,0]);
   tr('Root',0,pos[0]);tr('Root',1,pos[1]-.28*c-.16*land);tr('Root',2,pos[2]);
   let next=harePath(Math.min(.78,t+.015),z),prev=harePath(Math.max(.23,t-.015),z),yaw=Math.atan2(next[0]-prev[0],next[2]-prev[2])*180/Math.PI;
   if(t<.23)yaw=0;if(t>.65){let q=clamp((t-.65)/.13,0,1);yaw=yaw*(1-q)+180*q}if(t>=.78)yaw=180;
   r('Root',1,yaw);r('Body',0,32*c+25*flight+20*land+22*strike+12*back);r('Body',1,-27*strike+37*back);r('Head',0,-20*c-10*flight);r('Scarf',0,-45*flight);r('ScarfTip',0,-25*flight);
   for(let side of ['L','R']){r(side+'UpperLeg',0,-40*c-38*flight-18*land);r(side+'LowerLeg',0,44*c+40*flight+20*land);r(side+'UpperArm',0,-65*flight);r('Ear'+side,0,-40*flight+17*land);r('EarTip'+side,0,-25*flight);}
   r('RUpperArm',0,-95*strike);r('RUpperArm',2,45*strike);r('RLowerArm',0,-18*strike);r('LUpperArm',0,-85*back);r('LUpperArm',2,-55*back);r('LHand',1,32*back);
  }else{r('Head',1,15*Math.sin(t*5));r('EarL',0,20*Math.sin(t*6));}
 }
 if(clip==='hit'){let a=Math.sin(p*Math.PI);tr('Root',2,-.19*a);r('Body',0,-24*a);r('Head',0,-20*a);r('EarL',0,-35*a);r('EarR',0,-35*a);}
 if(clip==='death'){let k=K([0,0],[.32,1],[.64,1],[1.65,0]),fall=K([0,0],[.52,0],[1.25,1],[1.65,1]);tr('Root',1,-.42*k-.92*fall);r('Body',0,38*k);r('Root',2,80*fall);r('RUpperLeg',0,-50*k);r('LUpperLeg',0,-45*k);r('RLowerLeg',0,62*k);r('LUpperLeg',0,55*k);r('EarL',0,-65*fall);r('EarR',0,-45*fall);}
 if(clip==='victory'){let hop=Math.max(0,Math.sin(t*5.2));tr('Root',1,.28*hop);r('Body',1,15*Math.sin(t*4));r('RUpperArm',2,-65*hop);r('LUpperArm',2,65*hop);r('RLowerArm',0,-55*hop);r('LUpperArm',0,-45*hop);}
 if(clip==='jump'){let a=Math.sin(p*Math.PI);tr('Root',1,.75*a);for(let n of ['L','R']){r(n+'UpperLeg',0,-35*a);r(n+'LowerLeg',0,50*a)}}if(clip==='stun'){r('Head',2,14*Math.sin(t*9));r('Body',2,8*Math.sin(t*7))}if(clip==='knock'){let a=Math.sin(p*Math.PI);tr('Root',2,-.38*a);tr('Root',1,.18*a);r('Body',0,-28*a)}if(clip==='idle'&&t%2.8>2.65){for(let n of ['EyeL','EyeR'])tr(n,2,-.07);}if(clip==='idle'){let f=Math.sin(t*2.1);r('Body',1,5*f);r('Head',2,-3*f);r('LHand',1,12*Math.sin(t*2.8));r('RHand',1,-13*Math.sin(t*2.4));r('EarTipL',2,5*Math.sin(t*3));r('EarTipR',2,-7*Math.sin(t*2.3));tr('Root',0,.025*f);}if(clip==='victory'){let f=K([0,0],[.45,0],[.8,1],[1.3,1],[1.8,0],[2.5,0]);r('RHand',1,100*f);r('RUpperArm',0,-55*f);r('LHand',2,-40*f);r('Head',0,-12*f);}if(clip==='death'){let f=K([0,0],[.20,1],[.48,.2],[1.65,0]);r('Body',1,35*f);r('Head',2,-18*f);r('LUpperArm',0,-38*f);r('RUpperArm',0,40*f);r('LHand',1,50*f);}viewer.amb=t;viewer._fk(0);hareGround(t);
}
function hareGround(t){
 let low=Infinity,W=viewer.W;
 for(const p of viewer.model.parts){
  if(p.st&&(star<p.st[0]||star>p.st[1]))continue;
  if(clip!=='death'&&!p.j.endsWith('Foot'))continue;
  if(p.j.endsWith('Blade'))continue;
  let m=W[viewer.jidx[p.j]],cy=vfxPoint(m,...p.c)[1],extent=(Math.abs(m[1])*p.s[0]+Math.abs(m[5])*p.s[1]+Math.abs(m[9])*p.s[2])*.5;
  low=Math.min(low,cy-extent);
 }
 if(!Number.isFinite(low))return;
 let flying=(clip==='cast'&&t>.23&&t<.78&&(training.enabled?trainingDistance():4.5)<=9)||clip==='jump'||clip==='walk'||clip==='victory';
 let shift=flying?Math.max(0,.026-low):.026-low;
 for(const m of W)m[13]+=shift;
}
function hareSampleBlade(t,side){
 const P=viewer.pose,W=viewer.W,A=viewer.amb;viewer.pose=viewer._emptyPose();viewer.W=[];
 harePose(clamp(t,0,hareDuration()));
 const M=viewer.W[viewer.jidx[side+'Blade']],k=side==='L'?1:-1;
 const result={base:vfxPoint(M,0,-.20,0),tip:vfxPoint(M,k*.43,-.72,0),centers:viewer.model.parts.filter(p=>p.j===side+'Blade'&&(star===3?p.n.startsWith('enchanted crescent'):p.n.startsWith('crescent'))).map(p=>vfxPoint(M,...p.c))};
 viewer.pose=P;viewer.W=W;viewer.amb=A;return result;
}
function hareV3Contacts(){
 if(!training.enabled||!['attack','cast'].includes(clip))return [];
 const z=trainingDistance(),key=[star,clip,z].join('/');
 if(viewer.hareContactCache?.key===key)return viewer.hareContactCache.hits;
 let hits=[];
 if((clip==='cast'&&z<=9)||(clip==='attack'&&z<=2.7)){
  let windows=clip==='cast'?[['R',.82,1.10],['L',1.10,1.38]]:[['R',.12,.39],['L',.39,.70]];
  for(let [side,start,end] of windows){
   for(let i=0;i<=Math.ceil((end-start)*120);i++){
    let t=Math.min(end,start+i/120),pts=hareSampleBlade(t,side).centers;
    let hit=pts.find(p=>Math.abs(p[0])<=.50&&p[1]>=.66&&p[1]<=1.80&&Math.abs(p[2]-z)<=.36);
    if(hit){hits.push({time:t,point:hit,blade:side,type:'hit'});break;}
   }
  }
 }
 viewer.hareContactCache={key,hits};return hits;
}
function hareBladeTrail(side,t,start,end,c){
 if(t<start||t>end+.12)return;
 let alpha=clamp((end+.12-t)/.12,0,1),step=.018;
 for(let i=0;i<7;i++){
  let a=t-i*step,b=a-step;if(b<start||a>end)continue;
  const A=hareSampleBlade(a,side),B=hareSampleBlade(b,side);
  let w=(.065-.006*i)*alpha;
  fxLine(A.tip,B.tip,w,c,1);fxLine(A.base.map((v,k)=>v*.35+A.tip[k]*.65),B.base.map((v,k)=>v*.35+B.tip[k]*.65),w*.55,'#fff0ce',.8);
 }
}
function hareHitFX(t,c){
 for(const h of hareV3Contacts()){
  let u=(t-h.time)/.25;if(u<0||u>1)continue;
  fxBurst(h.point,u,42+(h.blade==='L'?13:0),[c,'#fff4d9','#d5a35b'],18);
  if(u<.23){let w=.095*(1-u/.23);vfxP(h.point,w,'#fff9e9',1);flash=Math.max(flash,.09*(1-u/.23));}
 }
}
function hareContact(){return hareV3Contacts()[0]||null;}
function hareGhost(x,y,z,f,c){if(f<=.02)return;let k=.72+.28*f;const box=(p,s)=>vfxP([x+p[0]*k,y+p[1]*k,z+p[2]*k],.08,c,.25*f,s.map(v=>v*k*f));box([0,1.15,0],[.56,.65,.42]);box([0,1.83,.08],[.63,.60,.54]);for(let d of [-1,1]){box([d*.21,2.38,.05],[.20,.75,.16]);box([d*.23,.49,0],[.23,.62,.22]);box([d*.46,1.06,0],[.19,.53,.20]);}box([0,1.72,.38],[.30,.18,.20]);}
function hareArc(x,y,z,angle,u,c,reverse=false){
 for(let i=0;i<18;i++){let q=angle-i*.105*(reverse?-1:1),q2=q+.105*(reverse?-1:1),w=(.026+.064*(1-i/18))*(1-u*.68);let A=[x+Math.cos(q)*.91,y+.14*Math.sin(q),z+Math.sin(q)*.91],B=[x+Math.cos(q2)*.91,y+.14*Math.sin(q2),z+Math.sin(q2)*.91];fxLine(A,B,w,c,1);if(i<9)fxLine([A[0],A[1]+.045,A[2]],[B[0],B[1]+.045,B[2]],w*.43,'#fff5dc',1);}
}
function hareVFX(){
 const z=training.enabled?trainingDistance():4.5,c=hareColor(),t=clock;
 if(clip==='walk'){let u=(t%.31)/.31;fxBurst([0,.08,-.24],u,5,['#a89a7b','#c1bba4'],9);for(let n=0;n<3;n++)fxLine([-.32+n*.32,.12,-.18],[ -.32+n*.32,.10,-.62-u*.45],.024*(1-u),c,.4);}
 if(clip==='attack'){hareBladeTrail('R',t,.16,.40,c);hareBladeTrail('L',t,.37,.67,c);hareHitFX(t,c);}
 if(clip==='cast'&&z<=9){
  let start=(t-.16)/.27;if(start>=0&&start<=1){fxRing(0,0,.045,.18+start*.75,.05*(1-start),c);fxBurst([0,.08,0],start,3,['#b7a18b',c],22);}
  if(t>.23&&t<.84){let pos=harePath(t,z);for(let i=1;i<=12;i++){let aa=harePath(Math.max(.23,t-i*.028),z),bb=harePath(Math.max(.23,t-(i-1)*.028),z);fxLine([aa[0],aa[1]+.85,aa[2]],[bb[0],bb[1]+.85,bb[2]],.10*(1-i/13),c);if(i%3===0)fxLine([aa[0]+.28,aa[1]+1.8,aa[2]],[bb[0]+.28,bb[1]+1.8,bb[2]],.033*(1-i/13),c);}
   for(let i=1;i<=2;i++){let tt=t-i*.095;if(tt>.24){let p=harePath(tt,z);hareGhost(p[0],p[1],p[2],.32-i*.07,c);}}
  }
  let end=hareLanding(z)[2],h=(t-.78)/.38;if(h>=0&&h<=1){fxRing(0,end,.04,.18+h*.65,.06*(1-h),c);fxRing(0,end,.06,.12+h*.48,.035*(1-h),'#f8eaca');fxBurst([0,.10,end],h,8,['#baa98b',c],28);}
  hareBladeTrail('R',t,.83,1.10,c);hareBladeTrail('L',t,1.04,1.38,c);hareHitFX(t,c);
  if(star>=2&&t>.78){let u=(t-.78)/.77;for(let i=0;i<3;i++){let a=t*12+i*2.094;fxLine([Math.cos(a)*.5,.20,end+Math.sin(a)*.5],[Math.cos(a+.6)*.5,.30,end+Math.sin(a+.6)*.5],.045*(1-u),'#85e7b6');}}
  if(star===3&&t>.23&&t<1.43){let f=clamp((1.43-t)/.40,0,1);hareGhost(0,0,0,.62*f,'#65cbb2');fxRing(0,0,.04,.48,.035*f,'#84e7bf');for(let i=0;i<4;i++){let a=t*4+i*1.57;vfxP([Math.cos(a)*.4,.4+((t+i*.13)%1)*1.6,Math.sin(a)*.4],.045*f,'#a8ffe1',.8);}}
 }
 if(clip==='victory'){let u=(t%1.25)/1.25;fxRing(0,0,.035,.24+u*.48,.025*(1-u),c,.5);}
 if(clip==='death'&&star===3){let u=clamp((t-.8)/.85,0,1);fxBurst([0,.48,0],u,23,[c,'#315c60'],18);}
}
function bullDuration(){return ({idle:3.2,walk:1.12,attack:1.38,cast:5.25,hit:.72,stun:1.8,knock:1.25,jump:1.12,victory:2.6,death:2.5})[clip]||1.2}
function bullDistance(){return training.preset==='auto'?(clip==='cast'?2.8:1.95):training.preset==='near'?1.95:training.preset==='far'?9.5:training.distance}
function bullRadius(){return [1,1.25,1.5][star-1]}
function bullAttackStyle(){return ((typeof attackIndex==='number'?attackIndex:0)%3+3)%3}
function bullPose(t){
 let P=viewer.pose;for(let i=0;i<P.length;i++){P[i].r=(viewer.J[i].br||[0,0,0]).slice();P[i].t=[0,0,0];P[i].w=0}
 const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v,K=(...keys)=>KF(t,keys),D=bullDuration(),u=clamp(t/D,0,1),s=Math.sin(2*Math.PI*t/D); // BULL_POLISH_R2
 r('Body',0,2.4*s);r('RLowerArm',0,-16);r('RHand',0,7); // BULL_GRIP_R5r('Head',0,-2*s);r('Tail',2,11*Math.sin(2*Math.PI*t/D-.75));r('Mane',0,2*s);r('Tail',0,7*Math.sin(2*Math.PI*t/D-.4));r('TailMiddle',2,14*Math.sin(2*Math.PI*t/D-1.1));r('TailTip',2,22*Math.sin(2*Math.PI*t/D-1.8));
 for(let [side,k] of [['L',1],['R',-1]]){r(side+'UpperArm',0,2*s*k);r(side+'Ear',2,3*Math.sin(2*Math.PI*t/D+k));r(side+'Brow',2,-k*2*s)}

 if(clip==='walk'){const q=2*Math.PI*t/D;for(let [n,k] of [['L',1],['R',-1]]){let a=q+(k<0?Math.PI:0),stride=Math.sin(a),lift=Math.pow(Math.max(0,Math.cos(a)),2),plant=Math.pow(Math.max(0,-Math.cos(a)),2);r(n+'UpperLeg',0,31*stride-5*lift);r(n+'LowerLeg',0,-43*lift+7*plant);r(n+'Foot',0,-22*stride+32*lift-6*plant);r(n+'UpperLeg',2,k*(2+3*lift));r(n+'UpperArm',0,-24*Math.sin(a-.42));r(n+'LowerArm',0,-10*lift+5*plant);r(n+'Hand',1,5*stride);}
 r('Body',2,5.5*Math.sin(q-.32));r('Body',1,7*Math.sin(q+.25));r('Body',0,3*Math.cos(q*2-.25));r('Head',2,-4*Math.sin(q-.32));r('Head',0,-3*Math.cos(q*2-.25));r('RHand',0,6*Math.sin(q-.7));r('Tail',2,13*Math.sin(q-1));r('TailMiddle',2,12*Math.sin(q-1.6));tr('Root',0,.073*Math.sin(q));tr('Root',1,.036*(1-Math.cos(q*2)))}


 if(clip==='attack'){
 const style=bullAttackStyle(),wind=K([0,0],[.13,.25],[.34,1],[.43,.88],[.55,0],[D,0]),hit=K([0,0],[.39,0],[.55,1],[.68,.82],[.84,.22],[1.10,0],[D,0]),follow=K([0,0],[.56,0],[.79,1],[1.17,0],[D,0]);
 // Three distinct anticipation and follow-through paths converge only at the forward contact zone.
 const reverse=style===1,over=style===2,dir=reverse?-1:1;
 r('Body',1,(reverse?20:over?-12:-31)*wind+39*hit+(reverse?-22:18)*follow);
 r('Body',0,(over?-18:-9)*wind+(over?13:10)*hit);r('Body',2,dir*7*wind-7*hit+dir*6*follow);
 r('Head',1,dir*15*wind-22*hit);r('Head',0,8*wind-9*hit);
 r('RUpperArm',0,-(over?139:reverse?58:83)*wind-(over?68:62)*hit+(over?34:18)*follow);
 r('RUpperArm',2,(reverse?22:over?-16:-55)*wind+(reverse?22:over?20:24)*hit+dir*18*follow);
 r('RUpperArm',1,(reverse?-60:over?12:48)*wind-64*hit+(reverse?28:-20)*follow);
 r('RLowerArm',0,-(over?47:reverse?62:35)*wind+(over?18:26)*hit);r('RHand',0,(over?5:reverse?-13:17)*wind-(over?12:22)*hit);
 r('RHand',2,(reverse?-18:over?0:12)*wind-14*hit+dir*9*follow);
 r('LUpperArm',0,26*wind-28*hit);r('LLowerArm',0,-22*wind-24*hit);r('LUpperLeg',0,9*wind-18*hit);r('LLowerLeg',0,-15*wind+10*hit);r('RUpperLeg',0,-12*wind+17*hit);r('RLowerLeg',0,-12*hit);
 tr('Root',0,dir*(-.045*wind)+.06*hit);tr('Root',2,-.08*wind+.30*hit);r('TailMiddle',2,-dir*18*follow);r('Jaw',0,10*hit);
 }


 if(clip==='cast'){
 // BULL_Q_READABLE_R8: anticipation, hold, snap, recoil, recover; feet support the visible mass shift.
 const brace=K([0,0],[.18,.85],[.34,1],[.62,.75],[.79,.25],[.92,0],[D,0]),
 gulp=K([0,0],[.22,.15],[.48,1],[.70,1],[.79,.82],[.85,0],[D,0]),
 snap=K([0,0],[.72,0],[.85,1],[.99,.92],[1.12,.50],[1.32,0],[D,0]),
 recoil=K([0,0],[.85,0],[1.10,1],[1.28,.45],[1.62,0],[D,0]),
 recover=K([0,0],[1.12,0],[1.42,1],[1.82,0],[D,0]),
 watch=K([0,0],[1.38,0],[1.85,1],[D-.40,1],[D,0]);
 r('Body',0,-22*gulp+10*snap-10*recoil);r('Body',1,-13*brace+13*snap);r('Body',2,9*brace-10*snap);
 r('Head',0,-12*gulp-15*snap+8*recoil+3*recover);r('Head',1,12*brace-12*snap+3*watch);
 r('Jaw',0,6*gulp+32*snap+6*recoil);tr('Head',2,.085*snap-.035*gulp);tr('Head',1,.10*snap);
 tr('Root',1,-.16*brace-.04*snap);tr('Root',2,-.14*brace+.19*snap-.08*recoil);
 for(const [n,k] of [['L',1],['R',-1]]){
 r(n+'UpperArm',0,(n==='R'?16:38)*brace-(n==='R'?9:49)*snap);
 r(n+'UpperArm',2,k*(15*brace+14*snap));r(n+'LowerArm',0,-21*gulp-15*snap);
 r(n+'UpperLeg',0,17*brace-11*snap);r(n+'LowerLeg',0,-27*brace+8*snap);r(n+'Foot',0,-9*brace+4*snap);
 r(n+'Brow',2,-k*15*gulp+k*10*snap);r(n+'Ear',2,k*(14*gulp-26*snap+12*recoil));
 tr('Cheek'+n,0,k*.085*gulp);tr('Cheek'+n,1,-.024*gulp);
 }
 r('RHand',0,-12*brace+13*snap);r('Tail',0,-16*brace+19*recoil);
 r('TailMiddle',2,-23*gulp+36*snap);r('TailTip',2,42*recoil-19*recover);
 r('Body',0,1.8*watch*Math.sin(t*7));r('Jaw',0,2.4*watch*Math.sin(t*9));
 }
 if(clip==='hit'||clip==='knock'){let v=K([0,0],[.10,1],[D,0]);r('Body',0,-17*v);r('Head',0,-16*v);r('Mane',0,18*v);tr('Root',2,-.25*v);r('RUpperArm',0,26*v)}
 if(clip==='stun'){r('Body',2,7*Math.sin(4*Math.PI*u));r('Head',2,-11*Math.sin(4*Math.PI*u));r('Jaw',0,8*Math.sin(Math.PI*u)**2)}
 if(clip==='jump'){let a=Math.sin(Math.PI*u);tr('Root',1,a*.64);r('Body',0,-11*a);for(let n of ['L','R']){r(n+'UpperLeg',0,-24*a);r(n+'LowerLeg',0,47*a)}}
 if(clip==='victory'){let a=Math.sin(Math.PI*u);r('Body',0,-11*a);r('RUpperArm',0,-125*a);r('LUpperArm',0,-70*a);r('Jaw',0,24*a);r('Mane',0,-13*a)}
 if(clip==='death'){let k=K([0,0],[.48,1],[D,1]),fall=K([0,0],[.65,0],[1.65,1],[D,1]);r('Body',0,21*k);r('Root',2,-85*fall);r('RUpperLeg',0,35*k);r('LUpperLeg',0,25*k);r('RLowerLeg',0,-48*k);r('LLowerLeg',0,-45*k);tr('Root',1,-.67*fall);r('Jaw',0,14*fall)}
 for(let i=0;i<P.length;i++){if(!/Quill/.test(viewer.J[i].n))continue;let q=2*Math.PI*t/D;P[i].r[0]+=(clip==='walk'?4:1.7)*Math.sin(q*(clip==='walk'?2:1)-i*.24);P[i].r[2]+=1.4*Math.sin(q-i*.33)}
 viewer.amb=t;viewer._fk(0);
 let low=Infinity;for(let part of viewer.model.parts){if(part.st&&(star<part.st[0]||star>part.st[1]))continue;if(clip!=='death'&&!part.j.endsWith('Foot'))continue;const m=viewer.W[viewer.jidx[part.j]],y=vfxPoint(m,...part.c)[1],ext=(Math.abs(m[1])*part.s[0]+Math.abs(m[5])*part.s[1]+Math.abs(m[9])*part.s[2])*.5;low=Math.min(low,y-ext)}if(Number.isFinite(low)&&clip!=='jump'){let sh=.023-low;for(let m of viewer.W)m[13]+=sh}
}
function bullResinTiming(){const z=training.enabled?bullDistance():2.8,range=5.8,goal=Math.min(range,z),release=.85,impact=release+.34+.47*goal/range;return {z,goal,range,release,impact,pool:[2.6,2.9,3.2][star-1],stun:[.8,1,1.2][star-1],radius:bullRadius()}}
let bullCombatCache=null;
function bullOBB(m,part,box){
 const center=vfxPoint(m,...part.c),u=[[m[0],m[1],m[2]],[m[4],m[5],m[6]],[m[8],m[9],m[10]]],a=part.s.map(x=>x*.5),b=box.s.map(x=>x*.5),d=center.map((x,i)=>box.c[i]-x);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),world=[[1,0,0],[0,1,0],[0,0,1]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 for(const axis of [...world,...u,...u.flatMap(x=>world.map(y=>cross(x,y)))]){
  if(dot(axis,axis)<1e-10)continue;
  const r=a.reduce((s,v,i)=>s+v*Math.abs(dot(axis,u[i])),0)+b.reduce((s,v,i)=>s+v*Math.abs(axis[i]),0);
  if(Math.abs(dot(d,axis))>r+1e-7)return null;
 }
 return center.map((v,i)=>Math.max(box.c[i]-b[i],Math.min(box.c[i]+b[i],v)));
}
function bullSwingData(){
 const z=bullDistance(),style=bullAttackStyle(),key=[star,style,z,training.enabled].join('/');
 if(bullCombatCache?.key===key)return bullCombatCache;
 const oldP=viewer.pose,oldW=viewer.W,oldAmb=viewer.amb;
 viewer.pose=oldP.map(p=>({...p,r:p.r.slice(),t:p.t.slice()}));viewer.W=oldW.map(m=>Array.from(m));
 const boxes=training.enabled?dummyBoxesBase(z).filter(b=>b.hit):[],head=viewer.model.parts.filter(p=>p.j==='Club'&&(/straw mace core|straw mace reed|club tar cap/.test(p.n))&&(!p.st||star>=p.st[0]&&star<=p.st[1]));
 let frames=[],contact=null;
 try{for(let i=0;i<=Math.ceil(bullDuration()*120);i++){let t=Math.min(bullDuration(),i/120);bullPose(t);const m=viewer.W[viewer.jidx.Club],p=vfxPoint(m,0,-.66,0),tip=vfxPoint(m,0,-.84,0);
 frames.push({t,p,tip});
 if(!contact&&t>=.39&&t<=.81){outer:for(const part of head)for(const box of boxes){let point=bullOBB(m,part,box);if(point){contact={type:'hit',time:t,point,preview:true,style,part:part.n,collision:'mace_obb'};break outer}}}
 }}finally{viewer.pose=oldP;viewer.W=oldW;viewer.amb=oldAmb;}
 return bullCombatCache={key,frames,contact};
}
function bullContact(){
 if(!training.enabled||!['attack','cast'].includes(clip))return null;
 let result;if(clip==='attack')result=bullSwingData().contact;
 else{let z=bullDistance(),c=bullResinTiming();result=z<=c.range?{type:'hit',time:c.impact,point:[0,1.15,z-.25],preview:true}:null}
 training.contact=result;return result;
}
function bullEvents(t){let e=[],hit=bullContact(),c=bullResinTiming();if(clip==='cast'&&t>=c.release)e.push({type:'projectile',time:c.release,impact:c.impact,origin:'Head',socket:'MouthOpening',source:bullQLaunch(c).slice(),target:hit?hit.point:[0,.13,c.goal],effect:'resin',preview:true});if(clip==='cast'&&t>=c.impact){e.push({type:'area_root',time:c.impact,duration:c.pool,radius:c.radius,point:[0,0,c.goal],rootWhileInside:true,preview:true});if(hit)e.push({type:'stun',time:c.impact,duration:c.stun,target:'primary',preview:true})}if(hit&&t>=hit.time)e.push(hit);return e}
function bullVFX(){let t=clock,g='#ecc36d',brown='#98703c',bright='#ffe6a4',pitch='#352018',amber='#9c5122',glint='#df9d42';if(clip==='walk'){let u=(t%.56)/.56,n=Math.floor(t/.56)%2?'L':'R',p=vfxPoint(viewer.W[viewer.jidx[n+'Foot']],0,-.10,0);fxBurst([p[0],.06,p[2]],u,17,[brown,g],9)}

 if(clip==='attack'){
 const data=bullSwingData(),style=bullAttackStyle(),contact=bullContact(),at=vfxPoint(viewer.W[viewer.jidx.Club],0,-.66,0);
 // Trail follows sampled weapon positions instead of an unrelated rotating ring.
 if(t>=.40&&t<=.91){const tail=style===2?.18:.14,i=Math.floor(t*120);for(let n=0;n<18;n++){let j=i-n,k=j-1;if(k<0||j>=data.frames.length||data.frames[j].t<.39)continue;let a=data.frames[j],b=data.frames[k],fade=1-n/18;if(t-a.t>tail)continue;
 fxLine(a.p,b.p,.085*fade+.012,style===1?'#92522d':'#d19141',.18);
 fxLine(a.tip,b.tip,.04*fade+.009,'#f7cb78',.62*fade);
 if(n%3===0){let f=.7*fade;fxLine(a.p,a.tip,.035*f+.009,pitch,0);vfxP(a.tip,.037*f,amber,.12,[.045*f,.04*f,.06*f])}
 }}
 if(contact){let age=t-contact.time,u=age/(style===2?.50:.38);if(age>=0&&u<1){const p=contact.point,colors=[pitch,amber,g,brown];fxBurst(p,u,style*17+26,colors,style===2?38:25);
 for(let i=0;i<(style===2?20:13);i++){let a=i*2.39996,rr=.08+u*(.4+vfxRand(i+92)*.8),q=[p[0]+Math.cos(a)*rr,p[1]+.45*Math.sin(Math.PI*u)*(1+vfxRand(i+7)),p[2]+Math.sin(a)*rr];fxLine(q,[q[0]-.12*Math.cos(a),q[1]-.12*(1-u),q[2]-.12*Math.sin(a)],.047*(1-u)+.009,i%3?pitch:glint,.1)}
 if(style===2){fxRing(p[0],p[2],.06,.12+u*1.35,.052*(1-u)+.009,amber,.2);if(u<.5)fxRing(p[0],p[2],.07,.08+u*.85,.025,bright,.24)}
 else if(u<.65){for(let i=0;i<8;i++){let a=(i-3.5)*.24+(style===1?Math.PI:0),q=[p[0]+Math.cos(a)*u*.65,p[1]+.04+i*.035,p[2]+Math.sin(a)*u*.65];fxLine(q,[q[0]+.12*Math.cos(a),q[1]+.04,q[2]+.12*Math.sin(a)],.022*(1-u)+.009,g,.5)}}
 flash=Math.max(flash,.14*(1-u));}}
 }
 if(clip==='cast')bullResinFX(t);
 if(clip==='death'){let u=(t-.95)/.85;if(u>0&&u<1)fxBurst([0,.42,0],u,33,[brown,g],32)}
 if(clip==='stun'){for(let i=0;i<5;i++){let a=i*1.257+t*4;vfxP([Math.cos(a)*.45,2.58+.07*Math.sin(a*2),Math.sin(a)*.45+.2],.055,g,.8)}}
}
let bullQSocketCache=null;
function bullMouthOpening(){const head=viewer.W[viewer.jidx.Head],jaw=viewer.W[viewer.jidx.Jaw],upper=vfxPoint(head,0,-.265,.61),lower=vfxPoint(jaw,0,.025,.285);return upper.map((v,i)=>v*.56+lower[i]*.44+(i===2?.055:0));}
function bullQSocket(t){const oldP=viewer.pose,oldW=viewer.W,amb=viewer.amb;viewer.pose=oldP.map(p=>({...p,r:p.r.slice(),t:p.t.slice()}));viewer.W=oldW.map(m=>Array.from(m));try{bullPose(t);return bullMouthOpening()}finally{viewer.pose=oldP;viewer.W=oldW;viewer.amb=amb}}
function bullQLaunch(c){let key=[star,c.release].join('/');if(bullQSocketCache?.key!==key)bullQSocketCache={key,p:bullQSocket(c.release)};return bullQSocketCache.p}
function bullGlob(p,s,seed=0,stretch=1,fade=1){if(s<.008||fade<=0)return;const d='#352018',a='#8b4721',g='#e5a14b',hi='#ffe3ad';let w=s*fade;
 vfxP(p,w,d,0,[w*.88,w*.78,w*1.04*stretch]);vfxP([p[0],p[1]-.02*w,p[2]],w,a,.04,[w*.69,w*.95,w*.72*stretch]);vfxP([p[0],p[1]-.19*w,p[2]+.07*w],w*.42,g,.08,[w*.56,w*.28,w*.70*stretch]);vfxP([p[0]-.20*w,p[1]+.31*w,p[2]-.10*w],w*.15,hi,.18,[w*.38,w*.085,w*.26*stretch]);
 for(let i=0;i<3;i++){let x=.32*Math.sin(seed+i*2.4),z=.28*Math.cos(seed+i*2.4);vfxP([p[0]+x*w,p[1]-.10*w,p[2]+z*w*stretch],w*.42,i===1?a:d,0,[w*.40,w*.50,w*.40*stretch]);}}
function bullResinFX(t){
 const c=bullResinTiming(),age=t-c.impact,contact=bullContact(),pitch='#352018',dark='#241815',amber='#9c5122',glint='#d99542',gold='#ffd08a',mouth=bullMouthOpening();
 const sat=x=>clamp(x,0,1),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
 if(t>.06&&t<.29){let u=(t-.06)/.23;for(let n of ['L','R']){let p=vfxPoint(viewer.W[viewer.jidx[n+'Foot']],0,-.05,0);fxBurst([p[0],.065,p[2]],u,12+(n==='L'?3:7),['#a78d60','#c3a16b','#806241'],8)}}
 if(t>.17&&t<c.release){let f=smooth((t-.17)/.42),pulse=1+.10*Math.sin(t*29);bullGlob(mouth,(.075+.13*f)*pulse,4,0.82);
 for(let i=0;i<6;i++){let k=i*2.39996,rr=.15+.035*Math.sin(i),p=[mouth[0]+Math.cos(k)*rr*f,mouth[1]-.04+Math.sin(k)*rr*.55*f,mouth[2]-.02],q=[p[0]+.015*Math.sin(t*19+i),p[1]-(.04+.07*f),p[2]];fxLine(p,q,.021+.015*f,amber,.06);bullGlob(q,.043*f,i,.7)}
 for(let i=0;i<5;i++){let a=t*9+i*1.256,rr=.23*(1-.5*f),p=[mouth[0]+Math.cos(a)*rr,mouth[1]+Math.sin(a)*rr*.65,mouth[2]+.015];vfxP(p,.028,glint,.18,[.025,.025,.05]);}
 }
 const launch=bullQLaunch(c),goal=contact?contact.point:[0,.13,c.goal];
 const path=u=>launch.map((x,i)=>x+(goal[i]-x)*u+(i===1?.44*Math.sin(Math.PI*u):0));
 if(t>=c.release&&t<c.impact){const u=sat((t-c.release)/(c.impact-c.release)),p=path(u),w=[.40,.45,.50][star-1],squash=1+.20*Math.sin(u*19);
 bullGlob(p,w*(.43+.57*smooth(u/.22)),3,squash);
 for(let i=0;i<8;i++){let q=Math.max(0,u-(i+1)*.025),q2=Math.max(0,q-.027),a=path(q),b=path(q2),f=1-i/9;fxLine(a,b,.14*f+.014,pitch,0);fxLine([a[0]-.024,a[1]+.035,a[2]],[b[0]-.024,b[1]+.035,b[2]],.036*f+.009,glint,.10);}
 if(u<.48){let f=1-u/.48;for(let i=0;i<4;i++){let a=i*1.57,off=.07*f,q=[mouth[0]+Math.cos(a)*off,mouth[1]+Math.sin(a)*off,mouth[2]],r=[p[0]+Math.cos(a)*w*.27,p[1]+Math.sin(a)*w*.23,p[2]-.06];fxLine(q,r,.022*f+.009,i%2?amber:pitch,.06);}}
 for(let i=0;i<12;i++){let q=u-.04-i*.012;if(q<0)continue;let r=path(q),a=i*2.39996,sep=.05+(u-q)*.7;r[0]+=Math.cos(a)*sep;r[1]+=Math.sin(a)*sep-.16*(u-q)**2;bullGlob(r,.047+(i%3)*.016,i,1.18);}
 }
 if(age<0||age>=c.pool)return;
 const fade=smooth((c.pool-age)/.40),grow=smooth(age/.28),radius=c.radius,visualR=radius*(.20+.80*grow)*(.72+.28*fade);
 // Full gameplay radius is shown immediately; liquid spreads to fill the area.
 for(let i=0;i<24;i++){const a=i*Math.PI/12,b=a+Math.PI/18;fxLine([Math.cos(a)*radius,.035,c.goal+Math.sin(a)*radius],[Math.cos(b)*radius,.035,c.goal+Math.sin(b)*radius],.018*fade+.008,'#d99b55',.15*fade);}
 for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){let d=Math.hypot(x,z),edge=4.8+.24*Math.sin(x*2.4+z*1.8);if(d>edge)continue;let w=visualR*.225,xx=x*visualR/5,zz=c.goal+z*visualR/5,top=.063+.018*(1-d/5),col=d>4.1?'#69391f':((x*13+z*17)%7===0?'#4c291c':dark);vfxP([xx,top,zz],w,col,0,[w,.04+.025*(1-d/5),w]);if((x*7+z*11)%13===0)vfxP([xx,top+.033,zz],w*.4,amber,.025,[w*.66,.013,w*.25]);}
 for(let i=0;i<28;i++){let a=i*2*Math.PI/28,b=(i+1)*2*Math.PI/28;let r=k=>visualR*(.91+.036*Math.sin(k*7)+.035*Math.cos(k*11));let p=[Math.cos(a)*r(a),.068,c.goal+Math.sin(a)*r(a)],q=[Math.cos(b)*r(b),.068,c.goal+Math.sin(b)*r(b)];fxLine(p,q,.042*fade+.009,amber,.05);if(i%3===0)fxLine([p[0]*.97,.086,c.goal+(p[2]-c.goal)*.97],[q[0]*.97,.086,c.goal+(q[2]-c.goal)*.97],.015*fade+.009,glint,.12);}
 // Viscous crown rises and collapses back into the puddle; each strand follows gravity.
 if(age<.70){let u=sat(age/.70),env=Math.sin(Math.PI*u);const base=contact?contact.point:[0,.12,c.goal];
 for(let i=0;i<12;i++){let a=i*2.39996,dx=Math.cos(a),dz=Math.sin(a),speed=.48+.68*vfxRand(i+67),rr=(.10+u*speed)*radius,hh=(.48+.85*vfxRand(i+21))*env;let p=[dx*rr,Math.max(.09,base[1]*(1-u)**2+hh),c.goal+dz*rr],q=[dx*rr*.76,Math.max(.09,p[1]-.24*env),c.goal+dz*rr*.76];fxLine(p,q,.06*(1-u)+.012,pitch,0);bullGlob(p,.11*(1-u)+.035,i,1.05);if(i%2===0)fxLine(q,[dx*rr*.40,.095,c.goal+dz*rr*.40],.025*(1-u)+.009,amber,.07);}
 if(u<.6)fxRing(0,c.goal,.095,Math.max(.10,radius*u*1.25),.036*(1-u)+.009,glint,.18);
 }
 // slow bubbles, bright curved meniscus, and ripple rings.
 for(let i=0;i<8;i++){let a=i*2.39996,rr=visualR*(.25+.58*vfxRand(i+11)),phase=(age*.83+i*.173)%1,p=[Math.cos(a)*rr,.108,c.goal+Math.sin(a)*rr],f=Math.sin(Math.PI*phase);
 if(phase<.72){let w=(.05+.075*vfxRand(i+47))*f*fade;bullGlob([p[0],p[1]+w*.20,p[2]],w,i,.88);}
 else{let u=(phase-.72)/.28,r=.035+u*.14;for(let k=0;k<8;k++){let a=k*Math.PI/4,b=(k+1)*Math.PI/4;fxLine([p[0]+Math.cos(a)*r,.109,p[2]+Math.sin(a)*r],[p[0]+Math.cos(b)*r,.109,p[2]+Math.sin(b)*r],.018*(1-u)+.008,amber,.04);}}
 }
 if(contact){let bind=smooth(age/.14)*fade;
 // Coating drains from the impact point to the feet and stays anchored.
 for(let i=0;i<6;i++){let x=(i%5-2)*.13,yy=1.48-.12*Math.floor(i/5)-Math.min(age,1.1)*.36-.04*Math.sin(i);if(age<1.6){let f=1-smooth((age-.9)/.7);bullGlob([x,yy,c.goal-.31],(.10+.03*(i%2))*f,i,.65);}}
 for(let i=0;i<8;i++){let a=i*Math.PI/4,rr=visualR*.78,p=[Math.cos(a)*rr,.095,c.goal+Math.sin(a)*rr],mid=[Math.cos(a)*.47,.13+.04*Math.sin(age*5+i),c.goal+Math.sin(a)*.36],end=[Math.cos(a)*.24,.29+.17*Math.sin(a)**2,c.goal+Math.sin(a)*.21];fxLine(p,mid,.055*bind+.009,pitch,0);fxLine(mid,end,.075*bind+.009,amber,.04);fxLine([mid[0],mid[1]+.028,mid[2]],[end[0],end[1]+.028,end[2]],.016*bind+.009,glint,.10);}
 if(age<c.stun){let fade=smooth((c.stun-age)/.20),y=2.40;for(let i=0;i<3;i++){let a=age*3.5+i*2.094,p=[Math.cos(a)*.45,y+.055*Math.sin(a*2),c.goal+Math.sin(a)*.45];for(let k=0;k<4;k++){let q=k*Math.PI/2+age*2;fxLine(p,[p[0]+Math.cos(q)*.105,p[1]+Math.sin(q)*.105,p[2]],.025*fade+.008,gold,.72*fade);} }fxRing(0,c.goal,y-.04,.48,.018*fade+.008,gold,.35*fade);}
 }
}
function ramDuration(){return ({idle:3.2,walk:.76,attack:1.28,cast:2.25,hit:.64,stun:1.6,knock:1.15,jump:1.08,victory:2.8,death:2.3})[clip]||1.2}
function ramDistance(){return training.preset==='auto'?(clip==='cast'?3.7:2.35):training.preset==='near'?2.35:training.preset==='far'?8.5:training.distance}
function ramPoseBase(t){
 let P=viewer.pose;for(let i=0;i<P.length;i++){P[i].r=(viewer.J[i].br||[0,0,0]).slice();P[i].t=[0,0,0];P[i].w=0}
 const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v,D=ramDuration(),u=clamp(t/D,0,1),q=2*Math.PI*t/D,s=Math.sin(q),K=(...keys)=>KF(t,keys);
 r('RamHead',0,2*s);r('RamHead',1,3*Math.sin(q*.999));r('RamEarL',2,5*Math.sin(q));r('RamEarR',2,-5*Math.sin(q));r('RamTail',1,14*Math.sin(q));r('RiderBody',2,2*s);r('RiderHead',1,4*s);r('Cape',0,5*s);
 function gait(phase,a){let z=0;for(let [n,ph] of [['LFront',0],['RFront',.5],['LBack',.5],['RBack',0]]){let w=phase+ph*2*Math.PI,v=Math.sin(w),lift=Math.max(0,Math.cos(w));r(n,0,a*v);r(n+'Shin',0,-a*.8*lift);r(n+'Foot',0,-a*.35*v);z+=lift;}tr('Root',1,.065*a/32*(1-Math.cos(phase*2)));r('RiderHip',0,-a*.10*Math.sin(phase*2));r('RiderBody',0,3*Math.cos(phase*2));r('Cape',0,8+6*Math.sin(phase));}
 if(clip==='walk'){gait(q,31);r('RamBody',0,3*Math.sin(q*2));}
 if(clip==='attack'){
 let v=(attackIndex%3+3)%3,z=ramDistance(),l=Math.min(.55,Math.max(0,z-1.6));
 let step=K([0,0],[.22,-.13],[.48,l],[.65,l],[1.1,0],[D,0]);tr('Root',2,step);r('RamHead',0,K([0,0],[.24,-20],[.48,30],[.66,8],[1.14,0]));
 if(v===0){r('RiderBody',1,K([0,0],[.29,-28],[.56,43],[.77,10],[D,0]));r('ArmR',2,K([0,0],[.30,64],[.55,-25],[.8,22],[D,0]));r('ArmR',0,K([0,0],[.26,-85],[.55,-35],[D,0]));}
 else if(v===1){r('ArmR',0,K([0,0],[.29,-135],[.60,-18],[.88,-40],[D,0]));r('RiderBody',0,K([0,0],[.29,-14],[.60,30],[D,0]));r('ArmRFore',0,K([0,0],[.31,-40],[.60,34],[D,0]));}
 else{r('RamBody',0,K([0,0],[.25,-12],[.50,16],[.73,-5],[D,0]));r('LFront',0,K([0,0],[.24,-42],[.46,18],[.75,0]));r('RFront',0,K([0,0],[.24,-42],[.46,18],[.75,0]));r('ArmR',0,K([0,0],[.28,-80],[.55,-20],[D,0]));}
 }
 if(clip==='cast'){
 let z=ramDistance(),reach=Math.min(star===3?5.0:3.3,Math.max(0,z-1.20)),end=star===3?Math.min(5.3,reach+1.15):reach;
 let run=K([0,0],[.36,-.35],[.88,reach],[1.25,end],[1.48,end],[2.25,0]);tr('Root',2,run);
 let amp=K([0,0],[.35,12],[.48,36],[.86,40],[1.05,12],[1.32,25],[1.65,24],[D,0]);gait(t*18,amp);
 r('RamHead',0,K([0,0],[.31,-22],[.65,18],[.88,34],[1.12,-6],[D,0]));r('RamBody',0,K([0,0],[.35,-10],[.88,11],[1.12,-5],[D,0]));
 r('RiderBody',0,K([0,0],[.36,12],[.9,22],[1.09,-18],[1.34,26],[D,0]));r('ArmR',0,K([0,0],[.52,-80],[1.05,-135],[1.32,-18],[1.52,-35],[D,0]));r('ArmR',2,K([0,0],[.8,33],[1.1,57],[1.35,-12],[D,0]));r('RiderBody',1,K([0,0],[.86,-20],[1.10,-36],[1.33,30],[D,0]));r('Cape',0,-amp*.5);
 }
 if(clip==='hit'||clip==='knock'){let a=Math.sin(Math.PI*u);tr('Root',2,-.32*a);r('RamBody',0,-13*a);r('RiderBody',0,-25*a);r('RamHead',0,-18*a);}
 if(clip==='stun'){r('RiderHead',2,13*s);r('RamHead',1,9*s);r('RiderBody',2,5*s);}
 if(clip==='jump'){tr('Root',1,.75*Math.sin(Math.PI*u));for(let n of ['LFront','RFront','LBack','RBack'])r(n,0,-25*Math.sin(Math.PI*u));}
 if(clip==='victory'){r('ArmR',0,-60*(.5+.5*s));r('ArmR',2,30+20*s);r('RiderHead',0,-8*s);r('RamHead',0,-8*s);r('LFront',0,-18*Math.max(0,s));}
 if(clip==='death'){let f=clamp(u*1.6,0,1);f=f*f*(3-2*f);r('Root',2,76*f);tr('Root',1,-.38*f);r('RiderHip',2,-45*f);tr('RiderHip',0,.52*f);tr('RiderHip',1,-.32*f);r('ArmR',0,35*f);r('RamHead',0,20*f);}
 viewer.amb=t;viewer._fk(0);let low=Infinity;for(let p of viewer.model.parts){if(p.st&&(star<p.st[0]||star>p.st[1]))continue;if(clip!=='death'&&!p.j.endsWith('Foot'))continue;const m=viewer.W[viewer.jidx[p.j]],y=vfxPoint(m,...p.c)[1],ext=(Math.abs(m[1])*p.s[0]+Math.abs(m[5])*p.s[1]+Math.abs(m[9])*p.s[2])*.5;low=Math.min(low,y-ext)}if(Number.isFinite(low)&&clip!=='jump')for(let m of viewer.W)m[13]+=.025-low;
}
function ramPolishK(t,keys){if(t<=keys[0][0])return keys[0][1].slice();for(let i=1;i<keys.length;i++){if(t<=keys[i][0]){let a=keys[i-1],b=keys[i],u=clamp((t-a[0])/(b[0]-a[0]),0,1);u=u*u*(3-2*u);return a[1].map((x,k)=>x+(b[1][k]-x)*u)}}return keys.at(-1)[1].slice()}
function ramPolishPose(t){
 ramPoseBase(t);let P=viewer.pose,W=viewer.W,I=viewer.jidx,D=ramDuration(),u=clamp(t/D,0,1),ph=2*Math.PI*u,v=(attackIndex%3+3)%3;
 const j=n=>P[I[n]],r=(n,i,x)=>j(n).r[i]+=x,tr=(n,i,x)=>j(n).t[i]+=x,K=(...k)=>KF(t,k);
 // Anticipation, weight shift, asynchronous ear and tail motion, breathing and blinking.
 r('RamEarL',1,5*Math.sin(ph+1.2));r('RamEarR',1,-5*Math.sin(ph+.2));r('GoatEarL',2,5*Math.sin(ph*2+.7));r('GoatEarR',2,-4*Math.sin(ph*2+2));
 r('RiderHead',2,2.4*Math.sin(ph+1.4));r('CapeMid',0,7*Math.sin(ph-1));r('CapeTip',0,10*Math.sin(ph-1.9));r('CapeTip',2,4*Math.sin(ph-.8));
 if(clip==='idle'){let paw=Math.max(0,Math.sin(ph*2-1.5))**8;r('LFront',0,-24*paw);r('LFrontShin',0,35*paw);r('RamHead',0,7*Math.sin(ph*2-.5));r('RamJaw',0,5*Math.max(0,Math.sin(ph*3)));r('GoatJaw',0,4*Math.max(0,Math.sin(ph*2-1.4)));r('RiderBody',1,3*Math.sin(ph));}
 if(clip==='walk'){r('RiderBody',1,5*Math.sin(ph));r('RiderHead',0,-4*Math.sin(ph*2));r('CapeMid',0,12+9*Math.sin(ph-1));r('CapeTip',0,17+11*Math.sin(ph-1.6));}
 if(clip==='attack'){
   const push=clamp(ramDistance()-1.42,0,1.18),f=K([0,0],[.20,-.11],[.43,push*.45],[.58,push],[.73,push*.87],[1.13,0],[D,0]);
   j('Root').t[2]=f;j('Root').t[0]=-.16*K([0,0],[.26,0],[.58,1],[.80,.75],[D,0]);
   j('RiderBody').r=[0,0,0];j('RamBody').r=[0,0,0];j('RiderHip').r=[0,0,0];
   if(v===0){r('RiderBody',1,K([0,0],[.27,-32],[.55,24],[.76,16],[D,0]));r('RiderBody',0,K([0,0],[.27,-10],[.58,21],[.83,6],[D,0]));}
   if(v===1){r('RiderBody',0,K([0,0],[.27,-22],[.58,32],[.85,10],[D,0]));r('RiderBody',2,K([0,0],[.31,-8],[.59,8],[D,0]));}
   if(v===2){r('RamBody',0,K([0,0],[.25,-11],[.50,16],[.73,-3],[D,0]));r('RiderBody',0,K([0,0],[.25,9],[.57,19],[D,0]));r('RamJaw',0,K([0,0],[.34,6],[.51,14],[.8,0]));}
   r('GoatJaw',0,K([0,0],[.28,5],[.56,13],[.90,0]));
 }
 if(clip==='cast'){let z=ramDistance(),reach=clamp(z-1.45,0,star===3?4.8:3.05),extra=clamp(z-1.18,0,star===3?5.25:3.32),exit=star===3?Math.min(5.3,extra+.95):extra;
 j('Root').t[2]=K([0,0],[.34,-.32],[.88,reach],[1.06,reach-.08],[1.32,extra],[1.49,extra],[1.70,exit],[2.25,0]);
 r('RamJaw',0,K([0,0],[.45,5],[.88,16],[1.16,2],[D,0]));r('GoatJaw',0,K([0,0],[.8,4],[1.14,16],[1.50,0],[D,0]));r('CapeMid',0,-17*K([0,0],[.6,1],[1.2,1],[D,0]));r('CapeTip',0,-20*K([0,0],[.6,1],[1.2,1],[D,0]));
 }
 if(clip==='victory'){r('GoatJaw',0,8+8*Math.sin(ph));r('RamJaw',0,6*Math.max(0,Math.sin(ph*2)));r('RamHead',0,-6*Math.sin(ph*2));}
 if(clip==='death'){r('GoatJaw',0,10*Math.sin(Math.PI*u));r('RamJaw',0,13*u);r('CapeMid',0,16*u);}
 // Eyelids represented by non-penetrating local eye scaling after FK (no eye popping).
 viewer._fk(0);
 let low=Infinity;for(let p of viewer.model.parts){if(p.st&&(star<p.st[0]||star>p.st[1]))continue;if(clip!=='death'&&!p.j.endsWith('Foot'))continue;const M=W[I[p.j]]||viewer.W[I[p.j]],y=vfxPoint(M,...p.c)[1],ext=(Math.abs(M[1])*p.s[0]+Math.abs(M[5])*p.s[1]+Math.abs(M[9])*p.s[2])*.5;low=Math.min(low,y-ext);}
 if(Number.isFinite(low)&&clip!=='jump')for(let M of viewer.W)M[13]+=.025-low;
 W=viewer.W;
 let blink=(1-.92*Math.max(0,1-Math.abs(u-.69)/.038));for(let n of ['GoatEyeL','GoatEyeR','RamEyeL','RamEyeR']){let M=W[I[n]],z=n.startsWith('Ram')?1-.90*Math.max(0,1-Math.abs(u-.36)/.040):blink; // scaling only eye local vertical axis; no FK children
 if(clip==='idle'||clip==='walk')for(let k=4;k<7;k++)M[k]*=z;}
 ramGrip(t);ramStrikeGrip(t);
}
function ramCollisionMeta(){
 let all=viewer._ramCollisionMeta||(viewer._ramCollisionMeta=new Map());if(all.has(star))return all.get(star);
 let groups=new Map(),weapon=[],allowed=new Set(['RiderHead','RiderBody','RiderHip','RiderLegR','RiderLegL','RamHead','RamBody','ArmR','ArmRFore','ArmL','ArmLFore','HandL']);
 for(let p of viewer.model.parts){if(p.st&&(star<p.st[0]||star>p.st[1]))continue;let r=Math.hypot(...p.s)*.5;
  if(p.j==='Axe'){weapon.push({p,r});continue;}if(!allowed.has(p.j))continue;
  let g=groups.get(p.j);if(!g){g={j:p.j,ji:viewer.jidx[p.j],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],parts:[]};groups.set(p.j,g);}
  g.parts.push({p,r});for(let i=0;i<3;i++){g.lo[i]=Math.min(g.lo[i],p.c[i]-r);g.hi[i]=Math.max(g.hi[i],p.c[i]+r);}
 }
 let m={weapon,groups:[...groups.values()]};all.set(star,m);return m;
}
function ramAnyCollision(A,upper=null,fore=null){
 const {weapon,groups}=ramCollisionMeta(),W=viewer.W;
 for(let a of weapon){let p=a.p,c=vfxPoint(A,...p.c),pr=a.r;
  for(let g of groups){if(g.j==='ArmRFore'&&p.c[1]<.16)continue;
   let M=g.j==='ArmR'&&upper?upper:g.j==='ArmRFore'&&fore?fore:W[g.ji],dx=c[0]-M[12],dy=c[1]-M[13],dz=c[2]-M[14];
   let x=M[0]*dx+M[1]*dy+M[2]*dz,y=M[4]*dx+M[5]*dy+M[6]*dz,z=M[8]*dx+M[9]*dy+M[10]*dz;
   if(x<g.lo[0]-pr||x>g.hi[0]+pr||y<g.lo[1]-pr||y>g.hi[1]+pr||z<g.lo[2]-pr||z>g.hi[2]+pr)continue;
   for(let b of g.parts){let q=b.p.c,xx=x-q[0],yy=y-q[1],zz=z-q[2],rr=pr+b.r-.015;if(xx*xx+yy*yy+zz*zz>rr*rr)continue;if(ramObb(A,p,M,b.p,.015))return true;}
  }
 }
 return false;
}
function ramGrip(t){
 const W=viewer.W,I=viewer.jidx,B=W[I.RiderBody],D=ramDuration(),v=(attackIndex%3+3)%3,q=t/D*2*Math.PI;
 const add=sirkoAdd,sub=sirkoSub,scale=sirkoScale,dot=sirkoDot,norm=sirkoNorm,cross=sirkoCross;
 const bodyVec=p=>[0,1,2].map(i=>B[i]*p[0]+B[4+i]*p[1]+B[8+i]*p[2]);
 const at=p=>vfxPoint(B,...p),rest=[-.56,.26,.32],restAxis=[-.45,.74,.50];
 let k=[[0,rest],[D,rest]],ax=[[0,restAxis],[D,restAxis]];
 if(clip==='idle'){k=[[0,rest],[1.1,[-.59,.23,.27]],[2.25,[-.53,.31,.36]],[D,rest]];ax=[[0,restAxis],[1.1,[-.60,.70,.38]],[2.25,[-.37,.77,.51]],[D,restAxis]];}
 if(clip==='walk'){k=[[0,rest],[D*.25,[-.56,.31,.33]],[D*.50,[-.57,.24,.34]],[D*.75,[-.55,.29,.30]],[D,rest]];}
 if(clip==='attack'){
 if(v===0){k=[[0,rest],[.24,[-.80,.43,-.11]],[.37,[-.82,.50,.02]],[.57,[-.58,.42,.49]],[.73,[-.52,.25,.41]],[D,rest]];ax=[[0,restAxis],[.24,[-.88,.29,-.38]],[.37,[-.97,.20,.12]],[.57,[-.19,.16,.97]],[.73,[-.63,.37,.68]],[D,restAxis]];}
 if(v===1){k=[[0,rest],[.26,[-.64,.86,-.05]],[.40,[-.66,.86,.06]],[.58,[-.52,.51,.51]],[.74,[-.57,.30,.39]],[D,rest]];ax=[[0,restAxis],[.26,[-.56,.81,-.19]],[.40,[-.52,.85,.11]],[.58,[-.20,-.06,.98]],[.74,[-.65,.37,.66]],[D,restAxis]];}
 if(v===2){k=[[0,rest],[.25,[-.69,.13,.04]],[.40,[-.79,.23,.10]],[.58,[-.63,.43,.48]],[.78,[-.55,.27,.35]],[D,rest]];ax=[[0,restAxis],[.25,[-.86,-.32,-.38]],[.40,[-.93,-.13,.33]],[.58,[-.21,.35,.91]],[.78,[-.60,.68,.42]],[D,restAxis]];}
 }
 if(clip==='cast'){k=[[0,rest],[.35,[-.60,.22,.16]],[.86,[-.66,.38,.16]],[1.10,[-.67,.88,-.02]],[1.20,[-.69,.82,.16]],[1.34,[-.53,.47,.52]],[1.56,[-.60,.28,.40]],[D,rest]];ax=[[0,restAxis],[.35,[-.70,.57,.42]],[.86,[-.62,.76,.17]],[1.10,[-.58,.81,-.12]],[1.20,[-.61,.73,.31]],[1.34,[-.15,.03,.99]],[1.56,[-.61,.37,.70]],[D,restAxis]];}
 if(clip==='victory'){k=[[0,rest],[.65,[-.68,.88,.08]],[1.55,[-.72,.86,.03]],[2.10,[-.59,.45,.36]],[D,rest]];ax=[[0,restAxis],[.65,[-.40,.90,.12]],[1.55,[-.51,.85,.10]],[D,restAxis]];}
 if(clip==='death'){k=[[0,rest],[.8,[-.72,.19,-.08]],[D,[-.69,.15,.05]]];ax=[[0,restAxis],[.8,[-.76,.49,.42]],[D,[-.86,.19,.47]]];}
 if(clip==='hit'||clip==='knock'){k=[[0,rest],[D*.36,[-.66,.50,.08]],[D,rest]];}
 const makeArm=(side,target)=>{let n='Arm'+side,sh=at(viewer.J[I[n]].t),hand=at(target),delta=sub(hand,sh),len=Math.hypot(...delta),dir=norm(delta),l1=.32,l2=.31,d=clamp(len,.11,l1+l2-.008);hand=add(sh,scale(dir,d));let a=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-a*a)),hint=bodyVec([side==='R'?-1:1,-.28,-.48]),perp=norm(sub(hint,scale(dir,dot(hint,dir)))),el=add(add(sh,scale(dir,a)),scale(perp,height));W[I[n]]=sirkoBone(sh,el,bodyVec([0,0,1]));W[I[n+'Fore']]=sirkoBone(el,hand,bodyVec([0,0,1]));return {hand,el};};
 let target=ramPolishK(t,k);target[0]=Math.min(-.59,target[0]);let right=makeArm('R',target),left=makeArm('L',[.49,.18+.025*Math.sin(q),.42+.02*Math.cos(q)]);
 let ldir=norm(sub(left.el,left.hand)),lf=bodyVec([0,0,1]),lx=norm(cross(ldir,lf)),lz=cross(lx,ldir);W[I.HandL]=sirkoMat(lx,ldir,lz,left.hand);
 const aim=norm(ramPolishK(t,ax)),axis=norm(bodyVec(aim));
 // The blade normal points away from the torso; handle is held transversely, not along forearm.
 const buildAxe=(Y,roll=0)=>{let outside=bodyVec([1,0,0]),X=norm(sub(outside,scale(Y,dot(outside,Y))));if(Math.abs(dot(outside,Y))>.96){let d=bodyVec([0,0,-1]);X=norm(sub(d,scale(Y,dot(d,Y))))}let Z=norm(cross(X,Y));X=norm(cross(Y,Z));if(roll){let c=Math.cos(roll),s=Math.sin(roll),xx=add(scale(X,c),scale(Z,s));Z=norm(cross(xx,Y));X=xx}return sirkoMat(X,Y,Z,right.hand)};
 const collides=A=>ramAnyCollision(A);
 let A=buildAxe(axis);
 if(collides(A)){
  // Search safe orientations ordered by distance from the authored pose; also permit a blade roll around the grip.
  let candidates=[];for(let dir of [aim,[-.62,.50,.61],[-.75,.65,.15],[-.52,.10,.85],[-.91,.37,.18],[-.53,.81,.24],[-.63,-.16,.76],[-.33,.24,.91],[-.35,.86,.37],[0,0,1],[-1,0,0],[0,1,0]]){
   let d=norm(dir),Y=norm(bodyVec(d));for(let roll of [0,.45,-.45,.9,-.9,1.57,-1.57])candidates.push({Y,roll,score:1-dot(d,aim)+Math.abs(roll)*.065});
  }candidates.sort((a,b)=>a.score-b.score);for(let c of candidates){let q=buildAxe(c.Y,c.roll);if(!collides(q)){A=q;break;}}
 }
 W[I.Axe]=A;
 // Palm is centered on the wrapped grip. Its finger axis crosses the shaft, wrist axis follows forearm.
 let Y=[A[4],A[5],A[6]],Z=norm(sub(right.el,right.hand)),X=norm(cross(Y,Z));Z=norm(cross(X,Y));W[I.HandR]=sirkoMat(X,Y,Z,right.hand);
}
function ramObb(A,a,B,b,margin=0){
 const U=[[A[0],A[1],A[2]],[A[4],A[5],A[6]],[A[8],A[9],A[10]]],V=[[B[0],B[1],B[2]],[B[4],B[5],B[6]],[B[8],B[9],B[10]]],d=sirkoSub(vfxPoint(B,...b.c),vfxPoint(A,...a.c)),e=a.s.map(x=>Math.max(.001,x*.5-margin)),f=b.s.map(x=>Math.max(.001,x*.5-margin));
 for(let n of [...U,...V,...U.flatMap(u=>V.map(v=>sirkoCross(u,v)))]){if(Math.hypot(...n)<1e-6)continue;let r=e.reduce((s,x,i)=>s+x*Math.abs(sirkoDot(U[i],n)),0)+f.reduce((s,x,i)=>s+x*Math.abs(sirkoDot(V[i],n)),0);if(Math.abs(sirkoDot(d,n))>r)return false;}return true
}
function ramPose(t){ramPolishPose(t)}
function ramPoseFast(t,exact=false){
 const key=[star,clip,((attackIndex%3)+3)%3,ramDistance()].join('/'),cache=viewer._ramPoseCache||(viewer._ramPoseCache=new Map());
 let group=cache.get(key);if(!group){if(cache.size>=12)cache.delete(cache.keys().next().value);group=new Map();cache.set(key,group);}
 const D=ramDuration(),time=exact?t:Math.min(D,Math.round(t*60)/60),k=Math.round(time*1000000);
 let W=group.get(k);if(!W){ramPose(time);W=viewer.W.map(m=>Array.from(m));group.set(k,W);}else viewer.W=W.map(m=>m.slice());
}
function ramStrikeGrip(t){
 if(!['attack','cast'].includes(clip))return;
 const I=viewer.jidx,W=viewer.W,B=W[I.RiderBody],D=ramDuration(),v=(attackIndex%3+3)%3,z=ramDistance(),cast=clip==='cast',impact=cast?1.32:.58;
 const phase=(t-impact)/(cast?.26:.27),gain=1-forgeEase(Math.abs(phase));
 if(gain<=.001)return;
 const add=sirkoAdd,sub=sirkoSub,scale=sirkoScale,dot=sirkoDot,norm=sirkoNorm,cross=sirkoCross;
 const oldA=W[I.Axe],oldH=W[I.HandR],oldU=W[I.ArmR],oldF=W[I.ArmRFore],sh=vfxPoint(B,...viewer.J[I.ArmR].t),oldY=oldA.slice(4,7),oldX=oldA.slice(0,3),oldP=oldA.slice(12,15),l1=.32,l2=.31;
 const max=cast?(star===3?6.25:4.5):2.6,goalZ=Math.min(z,max)-.27;
 // Side cut, downward chop, rising hook: each has a different leading-edge vector.
 const dir=norm(cast?[.14,-.86,.49]:v===0?[.14,-.86,.49]:v===1?[.14,-.86,.49]:[.05,-.90,.43]);
 const y=cast?1.88:v===1?1.88:v===2?1.88:1.88;
 const travel=phase<=0?phase:-phase*.95;const goal=[-.19+dir[0]*travel*.43,y+dir[1]*travel*.43,goalZ+dir[2]*travel*.43];
 const g=forgeEase(gain);let edgeOld=vfxPoint(oldA,-.446,.75,0),aim=edgeOld.map((x,i)=>x+(goal[i]-x)*g);
 // Cutting edge is local -X. Project shaft onto a plane perpendicular to the actual edge direction.
 const Xtarget=scale(dir,-1),seed=norm(sub([0,0,1],scale(Xtarget,dot([0,0,1],Xtarget)))),crossSeed=cross(Xtarget,seed);
 let candidates=[];
 for(let i=0;i<36;i++){let ang=i*Math.PI/18,Yt=add(scale(seed,Math.cos(ang)),scale(crossSeed,Math.sin(ang)));
  let X=norm(add(scale(oldX,1-g),scale(Xtarget,g))),Y0=norm(add(scale(oldY,1-g),scale(Yt,g))),Y=norm(sub(Y0,scale(X,dot(Y0,X))));if(Math.hypot(...cross(X,Y))<.8)continue;
  let Z=norm(cross(X,Y));Y=norm(cross(Z,X));let hand=sub(aim,add(scale(X,-.446),scale(Y,.75))),delta=sub(hand,sh),len=Math.hypot(...delta);
  if(len>l1+l2-.004||len<.13)continue;
  let bodySide=dot(sub(hand,B.slice(12,15)),B.slice(0,3));if(bodySide>-.27)continue;
  let score=Math.hypot(...sub(hand,oldP))*.8+(1-dot(Y,Yt))*.1+(1-dot(Y,oldY))*.08;
  candidates.push({X,Y,Z,hand,len,score});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(let c of candidates){
  let direction=norm(sub(c.hand,sh)),al=(l1*l1-l2*l2+c.len*c.len)/(2*c.len),height=Math.sqrt(Math.max(0,l1*l1-al*al)),hint=norm([-1,-.28,-.45]),perp=norm(sub(hint,scale(direction,dot(hint,direction)))),el=add(add(sh,scale(direction,al)),scale(perp,height));
  let upper=sirkoBone(sh,el,[0,0,1]),fore=sirkoBone(el,c.hand,[0,0,1]),A=sirkoMat(c.X,c.Y,c.Z,c.hand);
  let bad=ramAnyCollision(A,upper,fore);
  if(bad)continue;
  W[I.ArmR]=upper;W[I.ArmRFore]=fore;W[I.Axe]=A;
  let hy=c.Y,hz=norm(sub(el,c.hand)),hx=norm(cross(hy,hz));hz=norm(cross(hx,hy));W[I.HandR]=sirkoMat(hx,hy,hz,c.hand);return;
 }
}
function ramBladeHits(z){
 const A=viewer.W[viewer.jidx.Axe],boxes=dummyBoxesBase(z).filter(b=>b.hit),edges=viewer.model.parts.filter(p=>p.j==='Axe'&&p.c[0]<-.32&&p.c[1]>.6&&(!p.st||star>=p.st[0]&&star<=p.st[1]));
 for(let p of edges)for(let box of boxes){if(ramObb(A,p,mvTRS(box.c,[0,0,0,1]),{c:[0,0,0],s:box.s},.003)){let q=vfxPoint(A,-.446,.75,0);return q.map((x,i)=>clamp(x,box.c[i]-box.s[i]*.5,box.c[i]+box.s[i]*.5));}}return null;
}
function ramImpactContacts(){
 if(!['attack','cast'].includes(clip))return [];
 const z=ramDistance(),max=clip==='cast'?(star===3?6.25:4.5):2.6;
 if(z>max)return [];
 let key=[star,clip,attackIndex%3,z].join('/'),cache=viewer._ramR6Contacts;
 if(cache?.key===key)return cache.hits;
 const W=viewer.W,P=viewer.pose,amb0=viewer.amb,clk=clock;
 let hits=[];
 try{
  viewer.W=W.map(m=>Array.from(m));viewer.pose=P.map(p=>({...p,r:p.r.slice(),t:p.t.slice()}));
  function sample(t){clock=t;ramPoseFast(t,true);}
  if(clip==='cast'){
   const parts=viewer.model.parts.filter(p=>p.j==='RamHead'&&(!p.st||star>=p.st[0]&&star<=p.st[1]));
   const boxes=dummyBoxesBase(z).filter(b=>b.hit);
   for(let t of [.88,.92,.96,1.00,1.04]){
    sample(t);let M=viewer.W[viewer.jidx.RamHead],contact=null;
    for(let p of parts){for(let box of boxes){if(ramObb(M,p,mvTRS(box.c,[0,0,0,1]),{c:[0,0,0],s:box.s},.003)){let q=vfxPoint(M,...p.c);contact=q.map((x,i)=>clamp(x,box.c[i]-box.s[i]*.5,box.c[i]+box.s[i]*.5));break}}if(contact)break}
    if(contact){hits.push({type:'hit',source:'ram',time:t,point:contact});break}
   }
  }
  let t=clip==='cast'?1.32:.58;sample(t);let point=ramBladeHits(z),A=viewer.W[viewer.jidx.Axe];
  if(point&&A[1]>.55&&-A[2]>.20)hits.push({type:'hit',source:'rider',time:t,point,stun:clip==='cast'&&star>=2});
 }finally{viewer.W=W;viewer.pose=P;viewer.amb=amb0;clock=clk;}
 viewer._ramR6Contacts={key,hits};return hits;
}
function ramContact(){
 if(!training.enabled||!['attack','cast'].includes(clip))return null;
 let hits=ramImpactContacts(),c=hits.filter(h=>h.time<=clock).at(-1)||hits[0]||null;
 training.contact=c;return c;
}
function ramEvents(t){
 if(!training.enabled)return [];
 const e=[];
 for(let h of ramImpactContacts().filter(x=>x.time<=t)){
  e.push({...h});
  if(clip==='attack'){let stacks=Math.min(5,Math.max(1,attackIndex+1));e.push({type:'passiveStack',time:h.time,stacks,bonus:stacks*(star===1?.06:.10)});if(star===3)e.push({type:'armorReduction',time:h.time,duration:2});}
  if(clip==='cast'&&h.source==='rider'&&star>=2)e.push({type:'stun',time:h.time,duration:star===3?1.5:1});
  if(clip==='cast'&&h.source==='ram'&&star===3)e.push({type:'rowPierce',time:h.time,distance:1.15});
 }
 return e;
}
const RAM_FX={amber:'#ffb13c',white:'#fff2bd',orange:'#f16b25',red:'#9c3920',dust:'#9a7151',coal:'#4f3628'};
function ramArt(kind,p,alpha,data={}){
 if(alpha<=.008||!p.every(Number.isFinite))return;
 particles.push({p:p.slice(),s:.04,scale:[.04,.04,.04],col:RAM_FX.amber,em:clamp(alpha,0,1),art:{kind,...data}});
}
function ramFxTrack(){
 const key=[star,clip,((attackIndex%3)+3)%3,ramDistance()].join('/'),tracks=viewer._ramFxTracks||(viewer._ramFxTracks=new Map());
 let track=tracks.get(key);if(!track){if(tracks.size>=12)tracks.delete(tracks.keys().next().value);track=new Map();tracks.set(key,track);}
 const W=viewer.W,P=viewer.pose,amb0=viewer.amb,clk=clock,frames=[],step=1/30,D=ramDuration(),start=Math.max(0,Math.floor((clock-.40)/step)),end=Math.min(Math.ceil(D/step),Math.floor(clock/step));
 try{
  viewer.W=W.map(m=>Array.from(m));viewer.pose=P.map(p=>({...p,r:p.r.slice(),t:p.t.slice()}));
  for(let n=start;n<=end;n++){let fr=track.get(n);if(!fr){let t=Math.min(D,n*step);clock=t;ramPoseFast(t,true);let I=viewer.jidx,V=viewer.W,A=V[I.Axe],R=V[I.Root];fr={t,blade:[vfxPoint(A,-.405,.57,0),vfxPoint(A,-.405,.94,0)],root:R.slice(12,15),head:V[I.RamHead].slice(12,15),feet:['RFrontFoot','LFrontFoot','RBackFoot','LBackFoot'].map(n=>vfxPoint(V[I[n]],0,-.17,.07))};track.set(n,fr);}frames.push(fr);}
 }finally{viewer.W=W;viewer.pose=P;viewer.amb=amb0;clock=clk;}
 return {key,frames,step};
}
function ramVFX(){
 const t=clock,z=ramDistance(),D=ramDuration(),rank=star-1,F=RAM_FX,I=viewer.jidx,W=viewer.W,A=W[I.Axe],R=W[I.Root].slice(12,15),H=W[I.RamHead],edge=vfxPoint(A,-.446,.75,0),ease=(a,b,x)=>forgeEase(clamp((x-a)/(b-a),0,1)),en=(a,b,c,d,x)=>ease(a,b,x)*(1-ease(c,d,x)),rand=i=>{let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 const art=(kind,p,a,data)=>ramArt(kind,p,a,data);
 const ring=(p,r,a,col=F.amber,w=.035,phase=0)=>art('ring',[p[0],.065,p[2]],a,{r,col,w,phase});
 function dust(p,age,r,n=13){if(age<0||age>.8)return;let u=age/.8;for(let i=0;i<n;i++){let k=i*2.399,rr=r*(.18+u)*(.55+.55*rand(i+9)),y=.08+(.10+.38*rand(i+5))*Math.sin(Math.PI*u);art('smoke',[p[0]+Math.cos(k)*rr,y,p[2]+Math.sin(k)*rr],(1-u)**1.7*.48,{r:(.12+.30*rand(i+19))*(.60+u*1.65),col:i%3===0?F.coal:F.dust});}}
 function sparks(p,age,power,seed,kind){
  if(age<0||age>.68)return;
  for(let i=0;i<32+rank*5;i++){let ang=i*2.399+seed,vel=(.65+rand(i+seed)*2.1)*power,h=(.4+rand(i+seed+8)*2.2)*power,dt=age,px=p[0]+Math.cos(ang)*vel*dt,py=p[1]+h*dt-3.7*dt*dt,pz=p[2]+Math.sin(ang)*vel*dt;
   if(py<.065)continue;let alpha=(1-age/.68)**1.5,pp=[px,py,pz],tail=[px-Math.cos(ang)*vel*.045,py-(h-7.4*dt)*.045,pz-Math.sin(ang)*vel*.045];
   art('spark',pp,alpha,{tail,col:i%5===0?F.white:i%3===0?F.orange:F.amber,r:.016+.019*rand(i+81)});
  }
  if(kind==='ram')for(let i=0;i<17+rank*4;i++){let ang=i*2.399+seed,rr=(.5+rand(i+7)*2.1)*power*age,y=.08+(1+rand(i+71)*2.8)*age-4.8*age*age;if(y<.07)continue;let size=(.055+.10*rand(i+92))*(1-age/.9);vfxP([p[0]+Math.cos(ang)*rr,y,p[2]+Math.sin(ang)*rr],size,i%3===0?'#b18c60':'#67513f',0,[size*1.35,size*.72,size],mvQeuler(age*260+i*53,i*71,age*180));}
 }
 function impact(hit){
  let age=t-hit.time,ram=hit.source==='ram',p=hit.point,power=(clip==='cast'?1.13: .77)+rank*.22;
  if(age<0||age>1.0)return;
  let u=age/(ram?.86:.64),f=1-clamp(u,0,1);
  if(age<.19){let a=(1-age/.19)**2;art('flash',p,a,{r:(ram?.46:.31)*power,col:ram?F.orange:F.amber,spokes:ram?9:5,phase:hit.time*7});flash=Math.max(flash,a*(ram?.38:.23));}
  sparks(p,age,power,ram?41:11,ram?'ram':'axe');
  if(ram){
   dust(p,age,1.05*power,20);
   for(let j=0;j<3;j++){let v=(age-j*.065)/.63;if(v>0&&v<1)ring(p,.22+2.05*power*v,(1-v)**1.4*(j===0?.95:.48),j===0?F.white:F.orange,.055*(1-v)+.014,j*.34);}
   if(age<.83)art('crack',[p[0],.07,p[2]],(1-age/.83)**1.35,{r:1.55*power,seed:42});
  }else{
   if(age<.36)art('cut',p,(1-age/.36)**1.7,{r:.48*power,angle:clip==='cast'?-1.15:((attackIndex%3+3)%3===1?-1.25:-.55),col:F.white});
   if(u<1)ring(p,.28+1.15*u*power,f*.62,F.amber,.022);
   dust(p,age,.53*power,8);
  }
  if(clip==='cast'&&hit.source==='rider'&&star>=2&&age<.8)art('stun',[0,2.50,z],(1-age/.8)*.9,{r:.42+rank*.04,phase:age*5,count:star+2});
  if(clip==='cast'&&ram&&star===3&&age<.65)art('wave',[p[0],.08,p[2]],(1-age/.65)**1.1,{r:.45+age*2.1,z:age*2.0,col:F.amber});
 }
 if(clip==='attack'||clip==='cast'){
  const cast=clip==='cast',begin=cast?1.00:.28,end=cast?1.62:.91,hitT=cast?1.32:.58,tr=(t>begin&&t<end||cast&&t>.30&&t<1.10)?ramFxTrack():{frames:[],step:1/30};
  if(t>begin&&t<end){
   const f=en(begin,begin+.10,hitT+.10,end,t),start=Math.max(begin,t-(cast?.27:.22)),strips=[];
   for(let fr of tr.frames){if(fr.t>=start&&fr.t<t)strips.push(fr.blade);}
   strips.push([vfxPoint(A,-.405,.57,0),vfxPoint(A,-.405,.94,0)]);
   if(strips.length>1)art('slash',edge,f,{strips,style:(attackIndex%3+3)%3,power:cast?1.22+rank*.10:1+rank*.08});
   if(f>.1){art('orb',edge,f*.64,{r:.105+rank*.028,col:F.amber});for(let i=0;i<7;i++){let q=strips[Math.max(0,strips.length-1-i*2)]?.[1];if(q)art('spark',q,f*(1-i/8),{tail:[q[0]-.06,q[1]+.045,q[2]-.10],col:F.white,r:.014});}}
  }
  let contacts=ramImpactContacts();for(let hit of contacts)impact(hit);
  if(!cast&&contacts.length){
   let hit=contacts.find(h=>h.source==='rider'),age=hit?t-hit.time:-1,stacks=Math.min(5,Math.max(1,attackIndex+1));if(age>=0&&age<.66){art('stack',[0,2.59,z],en(0,.08,.40,.66,age),{count:stacks,phase:age*2});if(stacks===5)art('flash',edge,Math.sin(Math.PI*age/.66)*.46,{r:.23,col:F.amber,spokes:5,phase:age});}
  }
  if(cast){
   const wind=en(.04,.25,.37,.53,t),charge=en(.30,.46,.88,1.10,t);
   if(wind>.01){art('charge',[R[0],.06,R[2]],wind,{r:.76+rank*.13,phase:t*8});for(let s of [-1,1]){let p=vfxPoint(H,s*.48,.30,.05);art('orb',p,wind*.72,{r:.15+rank*.045,col:F.orange});}}
   if(charge>.01){
    // Samples anchored to the mount's actual traveled path; hoof dust stays in world space.
    for(let fr of tr.frames){let age=t-fr.t;if(age<0||age>.36||fr.t<.30||fr.t>.94)continue;if(Math.round(fr.t/tr.step)%3!==0)continue;
     let a=(1-age/.36)**2*charge;
     for(let s of [-1,1])art('smoke',[fr.root[0]+s*(.35+age*.60),.13+age*.50,fr.root[2]-.50-age*.22],a*.53,{r:.15+age*.62,col:F.dust});
     for(let k=0;k<2;k++){let p=fr.feet[(Math.floor(fr.t*12)+k*2)%4];art('hoof',[p[0],.045,p[2]],a*.57,{r:.10+rank*.015});}
    }
    const p=vfxPoint(H,0,.03,.53);art('bow',p,charge,{r:.68+rank*.13,phase:t,root:R});
   }
   if(t>1.0&&t<1.32){let f=en(1.0,1.15,1.26,1.32,t);art('orb',edge,f*.8,{r:.19+rank*.05,col:F.orange});}
  }
 }
 if(clip==='walk'){
  for(let k=0;k<4;k++){let n=['RFrontFoot','LFrontFoot','RBackFoot','LBackFoot'][k],p=vfxPoint(W[I[n]],0,-.14,.08),q=(t/D+(k%2)*.5)%1;if(q<.18&&p[1]<.14)dust(p,q*.65,.24,4);}
 }
 if(clip==='idle'||clip==='victory'){
  let a=.10+rank*.07;for(let s of [-1,1]){let p=vfxPoint(H,s*.49,.25,.06);art('orb',p,a*(.8+.2*Math.sin(t*3+s)),{r:.12+rank*.025,col:F.amber});}
  if(clip==='victory'){let f=en(.16,.42,1.9,2.6,t);art('charge',[R[0],.06,R[2]],f*.64,{r:1.05,phase:t*2});}
 }
}
function ramMobile(){return typeof window!=='undefined'&&(window.matchMedia?.('(pointer: coarse)').matches||window.innerWidth<900);}
function ramArtDraw(w,h){
 let cv=document.getElementById('ramArtCanvas');if(id!=='ramrider'){if(cv)cv.hidden=true;return;}
 if(!cv){cv=document.createElement('canvas');cv.id='ramArtCanvas';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';document.getElementById('viewport').appendChild(cv);}
 cv.hidden=false;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}const ctx=cv.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,w,h);
 const ya=viewer.yaw*Math.PI/180,pi=viewer.pitch*Math.PI/180,d=viewer.dist/viewer.zoom,t=viewer.target,eye=[t[0]+d*Math.cos(pi)*Math.sin(ya),t[1]+d*Math.sin(pi),t[2]+d*Math.cos(pi)*Math.cos(ya)],view=mvLookAt(eye,t,[0,1,0]),f=h/(2*Math.tan(.62/2)),F=RAM_FX;
 const pr=p=>{let a=vfxPoint(view,...p),depth=-a[2];return depth>.12?[w/2+a[0]*f/depth,h/2-a[1]*f/depth,depth]:null;};
 const c=(s,a)=>{let n=parseInt(s.slice(1),16);return 'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+clamp(a,0,1)+')';};
 function path(ps,close=false){if(ps.length<2||ps.some(p=>!p))return false;ctx.beginPath();ctx.moveTo(ps[0][0],ps[0][1]);for(let p of ps.slice(1))ctx.lineTo(p[0],p[1]);if(close)ctx.closePath();return true;}
 function line(ps,ww,col,a,blur=0,close=false){if(a<=.007||!path(ps,close))return;ctx.save();ctx.globalAlpha=clamp(a,0,1);ctx.strokeStyle=col;ctx.lineWidth=Math.max(.65,ww);ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor=col;ctx.shadowBlur=ramMobile()?0:Math.min(blur,6);ctx.stroke();ctx.restore();}
 function fill(ps,col,a){if(a<=.007||!path(ps,true))return;ctx.save();ctx.globalAlpha=clamp(a,0,1);ctx.fillStyle=col;ctx.fill();ctx.restore();}

 const sprites=viewer._ramGlowSprites||(viewer._ramGlowSprites=new Map());
 function glow(q,r,col,a,white=false){
  if(!q||r<.6||a<.01)return;
  let key=col+'/'+white,sprite=sprites.get(key);
  if(!sprite){sprite=document.createElement('canvas');sprite.width=sprite.height=96;let c2=sprite.getContext('2d'),g=c2.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,c(white?F.white:col,.95));g.addColorStop(.24,c(col,.68));g.addColorStop(.58,c(col,.20));g.addColorStop(1,c(col,0));c2.fillStyle=g;c2.fillRect(0,0,96,96);sprites.set(key,sprite);}
  ctx.save();ctx.globalAlpha=clamp(a,0,1);ctx.drawImage(sprite,q[0]-r,q[1]-r,r*2,r*2);ctx.restore();
 }
 function circle(p,r,a0=0,span=2*Math.PI,n=64){return Array.from({length:n+1},(_,i)=>{let v=a0+span*i/n;return pr([p[0]+r*Math.cos(v),p[1],p[2]+r*Math.sin(v)])});}
 function slash(x,a){
  let ss=x.strips.map(p=>p.map(pr)).filter(p=>p.every(Boolean));if(ss.length<2)return;
  const N=ss.length;
  // Tapered layered strip follows both ends of the moving cutting edge.
  for(let i=1;i<N;i++){let g=(i/(N-1))**1.25*a,prev=ss[i-1],next=ss[i],center=p=>[(p[0][0]+p[1][0])*.5,(p[0][1]+p[1][1])*.5],spread=(p,k)=>{let C=center(p);return p.map(Q=>[C[0]+(Q[0]-C[0])*k,C[1]+(Q[1]-C[1])*k]);},p=spread(prev,.35+.8*i/N),q=spread(next,.35+.8*(i+1)/N);
   fill([p[0],p[1],q[1],q[0]],F.orange,g*.45);let p2=spread(prev,.26+.47*i/N),q2=spread(next,.26+.47*(i+1)/N);fill([p2[0],p2[1],q2[1],q2[0]],F.amber,g*.74);
   line([prev[1],next[1]],2.2*x.power,F.white,g*.95,5*x.power);line([prev[0],next[0]],1.3*x.power,F.amber,g*.78,4);
  }
  let last=ss.at(-1),q=[(last[0][0]+last[1][0])/2,(last[0][1]+last[1][1])/2,last[0][2]];glow(q,Math.max(8,Math.hypot(last[0][0]-last[1][0],last[0][1]-last[1][1])*.8),F.amber,a*.45,true);
 }
 const arts=particles.filter(p=>p.art&&p.em>.008);
 for(let e of arts){let x=e.art,p=e.p,q=pr(p),a=e.em;if(!q)continue;let s=f/q[2];ctx.globalCompositeOperation=x.kind==='smoke'?'source-over':'lighter';
  if(x.kind==='smoke'){glow(q,s*x.r,x.col,a*.70);continue;}
  if(x.kind==='slash'){slash(x,a);continue;}
  if(x.kind==='orb'){glow(q,s*x.r*2.6,x.col,a*.8,true);glow(q,s*x.r*.65,F.white,a*.8,true);continue;}
  if(x.kind==='spark'){let tail=pr(x.tail);if(tail){line([tail,q],s*x.r*2,x.col,a,5);line([tail,q],s*x.r*.65,F.white,a*.90,1);}continue;}
  if(x.kind==='ring'){let ps=circle(p,x.r);line(ps,s*x.w*3.2,x.col,a*.26,s*x.w*2);line(ps,s*x.w,x.col,a*.85,4);line(ps,s*x.w*.28,F.white,a*.65,2);continue;}
  if(x.kind==='flash'){let r=s*x.r;glow(q,r*2.4,x.col,a*.83,true);glow(q,r*.65,F.white,a,true);for(let i=0;i<x.spokes;i++){let k=x.phase+i*2.399,rr=r*(1.1+(i%3)*.28);fill([[q[0]+Math.cos(k)*rr,q[1]+Math.sin(k)*rr],[q[0]+Math.cos(k+.28)*r*.23,q[1]+Math.sin(k+.28)*r*.23],[q[0]+Math.cos(k-.28)*r*.23,q[1]+Math.sin(k-.28)*r*.23]],i%2?F.white:x.col,a*.85);}continue;}
  if(x.kind==='cut'){let r=s*x.r,dx=Math.cos(x.angle)*r,dy=Math.sin(x.angle)*r;line([[q[0]-dx,q[1]-dy],[q[0]+dx,q[1]+dy]],s*.075,x.col,a*.34,12);line([[q[0]-dx,q[1]-dy],[q[0]+dx,q[1]+dy]],s*.016,F.white,a,4);continue;}
  if(x.kind==='crack'){for(let i=0;i<9;i++){let k=i*2.399+x.seed,ps=[q];for(let j=1;j<=4;j++){let rr=x.r*j/4,th=k+Math.sin(j*4+i)*.15;ps.push(pr([p[0]+Math.cos(th)*rr,p[1],p[2]+Math.sin(th)*rr]));}line(ps,s*.055,F.red,a*.9,6);line(ps,s*.012,F.amber,a*.8,2);}continue;}
  if(x.kind==='charge'){let r=x.r;for(let i=0;i<6;i++)line(circle(p,r,x.phase*.22+i*Math.PI/3,.68,18),s*.038,F.orange,a*.88,6);line(circle(p,r*.78),s*.014,F.amber,a*.65,3);for(let i=0;i<6;i++){let th=i*Math.PI/3+x.phase*.22,P=(rr,k)=>pr([p[0]+rr*Math.cos(k),p[1],p[2]+rr*Math.sin(k)]);fill([P(r*.96,th),P(r*.81,th+.10),P(r*.66,th),P(r*.81,th-.10)],F.white,a*.73);}continue;}
  if(x.kind==='hoof'){let r=x.r;line(circle(p,r,-.8,Math.PI*1.6,18),s*.018,F.orange,a*.65,2);continue;}
  if(x.kind==='bow'){let pts=[];for(let j=0;j<=32;j++){let k=-Math.PI*.56+j/32*Math.PI*1.12;pts.push(pr([p[0]+Math.sin(k)*x.r,p[1]+.08*Math.cos(k),p[2]+.32*Math.cos(k)]));}line(pts,s*.10,F.orange,a*.45,12);line(pts,s*.028,F.white,a*.86,5);glow(q,s*.23,F.amber,a*.52,true);continue;}
  if(x.kind==='wave'){let ps=[];for(let i=0;i<=36;i++){let k=-1.05+i/36*2.1;ps.push(pr([p[0]+Math.sin(k)*x.r,p[1]+.08,p[2]+x.z+.46*Math.cos(k)]));}line(ps,s*.065,x.col,a*.7,7);line(ps,s*.018,F.white,a*.92,3);continue;}
  if(x.kind==='stack'||x.kind==='stun'){let count=x.count,r=x.kind==='stack'?.31:x.r;for(let i=0;i<count;i++){let k=i*2*Math.PI/count+x.phase,pp=pr([p[0]+Math.cos(k)*r,p[1]+.08*Math.sin(k*2),p[2]+Math.sin(k)*r]);if(!pp)continue;let rr=s*.068;fill([[pp[0],pp[1]-rr],[pp[0]+rr*.65,pp[1]],[pp[0],pp[1]+rr],[pp[0]-rr*.65,pp[1]]],F.white,a*.85);glow(pp,rr*2.2,F.amber,a*.72);}continue;}
 }
 ctx.globalCompositeOperation='source-over';
}
function sirkoDuration(){return ({idle:3.2,walk:1.06,attack:1.46,cast:3.2,hit:.72,stun:1.8,knock:1.15,jump:1.05,victory:2.8,death:2.5})[clip]||1.2}
function sirkoDistance(){return training.preset==='auto'?(clip==='cast'?3.0:1.55):training.preset==='near'?1.55:training.preset==='far'?8.5:training.distance}
function sirkoPose(t){let P=viewer.pose;for(let i=0;i<P.length;i++){P[i].r=(viewer.J[i].br||[0,0,0]).slice();P[i].t=[0,0,0];P[i].w=0}const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v,K=(...keys)=>KF(t,keys),D=sirkoDuration(),q=2*Math.PI*t/D,s=Math.sin(q);
r('Body',2,1.6*s);r('Head',1,3*s);r('Jaw',0,1.5*(1+Math.sin(q*2)));r('LEar',0,5*Math.sin(q*2));r('REar',0,5*Math.sin(q*2-.5));for(let [i,n] of ['Tail','Tail2','Tail3'].entries()){r(n,1,(12+i*4)*Math.sin(q-i*.55));r(n,2,4*Math.cos(q-i*.4))}r('Cape',0,4*Math.sin(q));
if(clip==='walk'){for(let [n,ph] of [['L',0],['R',Math.PI]]){let a=q+ph,l=Math.max(0,Math.sin(a))**2;r(n+'UpperLeg',0,27*Math.cos(a)-8*l);r(n+'LowerLeg',0,-43*l);r(n+'Foot',0,-27*Math.cos(a)+34*l);r(n+'UpperArm',0,-15*Math.cos(a));r(n+'LowerArm',0,-9*l)}r('Body',1,-5*Math.cos(q));r('Body',2,3*Math.cos(q));tr('Root',1,.035*(1-Math.cos(q*2)));r('Cape',0,10);}


if(clip==='attack'){
 const v=((attackIndex%3)+3)%3, s=v===1?-1:1, over=v===2;
 let wind=K([0,0],[.12,.28],[.34,1],[.49,.65],[.63,0],[D,0]),
 drive=K([0,0],[.30,0],[.43,.2],[.62,1],[.79,.92],[1.02,.52],[D,0]),
 follow=K([0,0],[.49,0],[.65,.3],[.81,1],[1.01,.62],[D,0]),
 prep=K([0,0],[.15,.42],[.34,1],[.52,.40],[.70,0],[D,0]);
 tr('Root',0,s*(-.075*wind+.17*drive+.10*follow));
 tr('Root',2,.13*wind+.44*drive+.20*follow);
 tr('Root',1,-.01570-.13*wind-(over?.23:.17)*drive-.045*follow);
 r('Root',1,s*(over?19*wind-27*drive-10*follow:-12*wind+19*drive+9*follow));
 r('Body',1,s*(over?31*wind-29*drive-12*follow:-42*wind+39*drive+18*follow));
 r('Body',0,(over?-21:-19)*wind+(over?27:15)*drive+7*follow);
 r('Body',2,-s*10*wind+s*9*drive);
 r('Head',1,s*(over?-31*wind+35*drive+10*follow:32*wind-31*drive-9*follow));r('Head',0,7*wind-10*drive);
 r('LUpperArm',0,-47*wind+26*drive+34*follow);r('LUpperArm',2,39*wind+37*drive);
 r('LLowerArm',0,-48*wind-24*drive);r('LHand',0,18*wind-12*follow);
 r('Cape',0,25*follow-13*wind);r('Tail',1,-25*s*wind+28*s*follow);
 r('Jaw',0,15*drive);r('LEar',0,-19*drive+7*follow);r('REar',0,-17*drive+9*follow);r('Tail2',1,-17*s*wind+24*s*follow);r('Tail3',1,-12*s*wind+20*s*follow);
}
if(clip==='cast'){let a=K([0,0],[.30,.3],[.85,1],[1.45,1],[2.5,0],[D,0]);r('RUpperArm',0,-130*a);r('RLowerArm',0,-20*a);r('LUpperArm',2,38*a);r('Head',0,-18*a);r('Jaw',0,18*K([0,0],[.8,0],[1.0,1],[1.32,0],[D,0]));r('Body',0,-8*a);r('Cape',0,12*a);}
if(clip==='hit'||clip==='knock'||clip==='stun'){let a=Math.sin(Math.PI*clamp(t/D,0,1));r('Body',0,-19*a);r('Head',0,-14*a);r('RUpperArm',2,15*a);r('LUpperArm',2,-15*a)}
if(clip==='victory'){let a=K([0,0],[.7,1],[1.6,1],[D,0]);r('RUpperArm',0,-120*a);r('Head',0,-30*a);r('Jaw',0,25*a);}
if(clip==='death'){let a=K([0,0],[.55,.35],[1.25,.65],[1.9,1]);r('Body',0,76*a);r('Head',0,20*a);r('RUpperArm',0,50*a);r('LUpperArm',0,-20*a);r('LUpperLeg',0,-65*a);r('LLowerLeg',0,85*a);r('RUpperLeg',0,-45*a);r('RLowerLeg',0,65*a);tr('Root',1,-.52*a);}
if(clip==='jump')tr('Root',1,.48*Math.sin(Math.PI*clamp(t/D,0,1)));
viewer.amb=t;viewer._fk(0);if(clip==='attack'){sirkoLegIK(t);sirkoSafeGrip(t);return;}let low=Infinity;for(let p of viewer.model.parts){if(p.st&&(star<p.st[0]||star>p.st[1]))continue;if(clip!=='death'&&!p.j.endsWith('Foot'))continue;const m=viewer.W[viewer.jidx[p.j]],y=vfxPoint(m,...p.c)[1],ext=(Math.abs(m[1])*p.s[0]+Math.abs(m[5])*p.s[1]+Math.abs(m[9])*p.s[2])*.5;low=Math.min(low,y-ext)}if(Number.isFinite(low)&&clip!=='jump'){const sh=.023-low;for(let m of viewer.W)m[13]+=sh;}sirkoSafeGrip(t);}
function sirkoAdd(a,b){return a.map((x,i)=>x+b[i])}
function sirkoSub(a,b){return a.map((x,i)=>x-b[i])}
function sirkoScale(a,s){return a.map(x=>x*s)}
function sirkoDot(a,b){return a.reduce((s,x,i)=>s+x*b[i],0)}
function sirkoCross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function sirkoNorm(a){let d=Math.hypot(...a);return d>1e-7?sirkoScale(a,1/d):[0,0,1]}
function sirkoMix(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t)}
function sirkoPos(m){return [m[12],m[13],m[14]]}
function sirkoMat(x,y,z,p){return [x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,p[0],p[1],p[2],1]}
function sirkoBone(a,b,hint){let y=sirkoNorm(sirkoSub(a,b)),x=sirkoNorm(sirkoCross(y,hint));if(Math.abs(sirkoDot(y,hint))>.97)x=sirkoNorm(sirkoCross(y,[1,0,0]));let z=sirkoCross(x,y);return sirkoMat(x,y,z,a)}
function sirkoFootPlan(t,n){
 let v=((attackIndex%3)+3)%3,s=n==='L'?1:-1,lead=(v===1?'R':'L')===n;
 const k=(keys)=>KF(t,keys),D=sirkoDuration();
 let forward=lead?k([[0,0],[.13,0],[.38,.69],[.90,.69],[1.18,0],[D,0]]):k([[0,0],[.29,0],[.54,.21],[1.02,.21],[1.36,0],[D,0]]);
 let side=lead?k([[0,0],[.13,0],[.38,.16],[.90,.16],[1.18,0],[D,0]]):k([[0,0],[.29,0],[.54,.07],[1.02,.07],[1.36,0],[D,0]]);
 let lift=lead?k([[0,0],[.13,0],[.25,.17],[.38,0],[.90,0],[1.04,.15],[1.18,0],[D,0]]):k([[0,0],[.29,0],[.41,.10],[.54,0],[1.02,0],[1.19,.11],[1.36,0],[D,0]]);
 let yaw=lead?k([[0,0],[.13,0],[.38,22*s],[.9,22*s],[1.18,0],[D,0]]):k([[0,0],[.29,0],[.54,-25*s],[1.02,-25*s],[1.36,0],[D,0]]);
 return {p:[s*(.23+side),.198+lift,-.05289+forward],yaw};
}
function sirkoLegIK(t){
 let W=viewer.W,I=viewer.jidx,plans=['L','R'].map(n=>({n,...sirkoFootPlan(t,n)}));
 // Lower pelvis only if reach requires it; planted foot never moves to satisfy the hip.
 let drop=0;
 for(let a of plans){let hip=sirkoPos(W[I[a.n+'UpperLeg']]),d=sirkoSub(hip,a.p),xy=d[0]**2+d[2]**2,allowed=Math.sqrt(Math.max(.04,.8099**2-xy));drop=Math.max(drop,d[1]-allowed);}
 if(drop>0)for(let m of W)m[13]-=drop;
 for(let a of plans){
  let hip=sirkoPos(W[I[a.n+'UpperLeg']]),foot=a.p,d=sirkoSub(foot,hip),dist=Math.max(.08,Math.hypot(...d)),dir=sirkoNorm(d),A=.43,B=.38,
   along=(A*A-B*B+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,A*A-along*along)),y=a.yaw*Math.PI/180,
   bend=[Math.sin(y),0,Math.cos(y)],perp=sirkoNorm(sirkoSub(bend,sirkoScale(dir,sirkoDot(bend,dir)))),
   knee=sirkoAdd(sirkoAdd(hip,sirkoScale(dir,along)),sirkoScale(perp,height));
  W[I[a.n+'UpperLeg']]=sirkoBone(hip,knee,bend);W[I[a.n+'LowerLeg']]=sirkoBone(knee,foot,bend);
  W[I[a.n+'Foot']]=sirkoMat([Math.cos(y),0,-Math.sin(y)],[0,1,0],[Math.sin(y),0,Math.cos(y)],foot);
 }
}
function sirkoArmIK(t){const W=viewer.W,I=viewer.jidx,v=((attackIndex%3)+3)%3,D=sirkoDuration(),alpha=KF(t,[[0,0],[.14,1],[1.08,1],[D,0]]);if(alpha<.00001)return;
let shoulder=sirkoPos(W[I.RUpperArm]),elbow0=sirkoPos(W[I.RLowerArm]),hand0=sirkoPos(W[I.RHand]),M=W[I.Hammer],axis0=[M[4],M[5],M[6]];

const paths=[
[[0,[-.10,-.57,.10],[0,-.55,.83]],[.16,[-.38,-.29,-.20],[-.90,.15,-.40]],[.34,[-.53,.03,-.20],[-.92,.17,-.35]],[.48,[-.42,-.09,.32],[-.78,.05,.62]],[.62,[.20,-.26,.49],[.43,-.11,.90]],[.81,[.54,-.22,.04],[.97,-.12,-.10]],[1.03,[.30,-.40,-.12],[.72,-.38,.32]],[D,[-.10,-.57,.10],[0,-.55,.83]]],
[[0,[-.10,-.57,.10],[0,-.55,.83]],[.16,[.28,-.29,.21],[.84,.22,.47]],[.34,[.50,-.04,.13],[.93,.19,-.30]],[.48,[.44,-.13,.33],[.77,.10,.63]],[.62,[.08,-.24,.54],[-.08,-.08,.99]],[.81,[-.55,-.17,.16],[-.99,-.10,.08]],[1.03,[-.32,-.41,-.09],[-.72,-.44,.40]],[D,[-.10,-.57,.10],[0,-.55,.83]]],
[[0,[-.10,-.57,.10],[0,-.55,.83]],[.16,[-.28,-.05,-.13],[-.38,.79,-.48]],[.34,[-.12,.52,-.13],[-.08,.94,-.33]],[.48,[.08,.39,.28],[.10,.75,.66]],[.62,[.19,-.16,.52],[.20,-.45,.87]],[.78,[.13,-.45,.39],[.12,-.83,.54]],[1.03,[-.12,-.51,.19],[0,-.58,.81]],[D,[-.10,-.57,.10],[0,-.55,.83]]]];
let path=paths[v],offset=[0,1,2].map(i=>KF(t,path.map(k=>[k[0],k[1][i]]))),axis=sirkoNorm([0,1,2].map(i=>KF(t,path.map(k=>[k[0],k[2][i]]))));axis=sirkoNorm(sirkoMix(axis0,axis,alpha));
let desired=sirkoMix(hand0,sirkoAdd(shoulder,offset),alpha),dir=sirkoNorm(sirkoSub(desired,shoulder)),d=Math.min(.626,Math.max(.09,Math.hypot(...sirkoSub(desired,shoulder)))),hand=sirkoAdd(shoulder,sirkoScale(dir,d));
let oldBend=sirkoSub(elbow0,shoulder),bend=sirkoMix(oldBend,v===2?[-.65,.25,-.2]:[-.85,-.22,-.25],alpha),perp=sirkoNorm(sirkoSub(bend,sirkoScale(dir,sirkoDot(bend,dir))));
const A=.34,B=.29,along=(A*A-B*B+d*d)/(2*d),height=Math.sqrt(Math.max(0,A*A-along*along));let elbow=sirkoAdd(sirkoAdd(shoulder,sirkoScale(dir,along)),sirkoScale(perp,height));
W[I.RUpperArm]=sirkoBone(shoulder,elbow,[0,0,1]);W[I.RLowerArm]=sirkoBone(elbow,hand,[0,0,1]);
let y=sirkoSub(sirkoNorm(sirkoSub(elbow,hand)),sirkoScale(axis,sirkoDot(sirkoNorm(sirkoSub(elbow,hand)),axis)));if(Math.hypot(...y)<.08)y=sirkoSub([0,1,0],sirkoScale(axis,axis[1]));if(Math.hypot(...y)<.08)y=[1,0,0];y=sirkoNorm(y);let x=sirkoNorm(sirkoCross(y,axis));y=sirkoCross(axis,x);
W[I.RHand]=sirkoMat(x,y,axis,hand);let grip=sirkoAdd(hand,sirkoAdd(sirkoScale(y,-.045),sirkoScale(axis,.075)));W[I.Hammer]=sirkoMat(x,axis,sirkoScale(y,-1),grip);}
function sirkoSafeGrip(t){
 const W=viewer.W,I=viewer.jidx,B=W[I.Body],sh=sirkoPos(W[I.RUpperArm]),v=((attackIndex%3)+3)%3,D=sirkoDuration();
 const k=(a)=>KF(t,a),bodyVec=p=>[0,1,2].map(i=>B[i]*p[0]+B[4+i]*p[1]+B[8+i]*p[2]);
 const rest=[-.25,-.46,.22],restAxis=[-.55,-.25,.80];
 let off=rest,axis=restAxis;
 if(clip==='attack'){

 const a=[
 [[0,rest,restAxis],[.14,[-.39,-.21,.04],[-.93,.19,.30]],[.29,[-.51,.06,-.16],[-.90,.32,-.30]],[.40,[-.53,.14,-.18],[-.88,.36,-.30]],[.49,[-.52,.04,.16],[-.78,.30,.55]],[.61,[-.14,-.13,.56],[-.60,.08,.80]],[.75,[-.02,-.20,.60],[-.08,-.09,.99]],[.95,[-.13,-.30,.48],[-.13,-.18,.97]],[1.13,[-.30,-.40,.30],[-.30,-.24,.92]],[D,rest,restAxis]],
 [[0,rest,restAxis],[.14,[-.20,-.26,.43],[-.40,.10,.91]],[.30,[-.06,.02,.60],[.62,.24,.75]],[.40,[-.08,.08,.60],[.57,.30,.76]],[.49,[-.10,-.13,.58],[.28,.05,.96]],[.61,[-.32,-.17,.51],[-.48,-.04,.87]],[.76,[-.56,-.03,.12],[-.98,.12,.12]],[.96,[-.46,-.26,.12],[-.82,-.18,.55]],[1.14,[-.31,-.42,.23],[-.58,-.26,.78]],[D,rest,restAxis]],
 [[0,rest,restAxis],[.14,[-.43,-.09,.18],[-.48,.78,.40]],[.29,[-.49,.31,.06],[-.13,.92,.35]],[.40,[-.48,.32,.04],[-.10,.96,.25]],[.49,[-.42,.23,.36],[-.08,.62,.78]],[.61,[-.20,-.10,.57],[.08,-.13,.99]],[.76,[-.34,-.18,.48],[-.32,-.18,.93]],[.96,[-.38,-.27,.35],[-.44,-.25,.85]],[1.14,[-.29,-.42,.24],[-.55,-.25,.80]],[D,rest,restAxis]]][v];
 off=[0,1,2].map(i=>k(a.map(x=>[x[0],x[1][i]])));
 axis=[0,1,2].map(i=>k(a.map(x=>[x[0],x[2][i]])));
 }else if(clip==='cast'||clip==='victory'){let a=clip==='cast'?k([[0,0],[.30,.3],[.85,1],[1.45,1],[2.5,0],[D,0]]):k([[0,0],[.7,1],[1.6,1],[D,0]]);off=sirkoMix(rest,[-.35,.43,.20],a);axis=sirkoMix(restAxis,[-.40,.91,.12],a);}
 else if(clip==='walk'){let s=Math.sin(t/D*2*Math.PI);off=[-.27,-.45,.24+.11*s];axis=[-.52,-.30,.79];}
 else if(clip==='death'){let a=k([[0,0],[.55,.35],[1.25,.65],[1.9,1]]);off=sirkoMix(rest,[-.48,-.10,.33],a);axis=sirkoMix(restAxis,[-.95,0,.25],a);}
 const dir=sirkoNorm(bodyVec(off)),d=Math.min(.626,Math.max(.09,Math.hypot(...off))),hand=sirkoAdd(sh,sirkoScale(dir,d)),A=.34,C=.29,along=(A*A-C*C+d*d)/(2*d),height=Math.sqrt(Math.max(0,A*A-along*along)),bend=bodyVec([-.86,-.18,-.22]),perp=sirkoNorm(sirkoSub(bend,sirkoScale(dir,sirkoDot(bend,dir)))),elbow=sirkoAdd(sirkoAdd(sh,sirkoScale(dir,along)),sirkoScale(perp,height));
 axis=sirkoNorm(bodyVec(axis));let fore=sirkoNorm(sirkoSub(elbow,hand)),dot=sirkoDot(axis,fore);if(Math.abs(dot)>.55){let sideways=sirkoNorm(sirkoSub(axis,sirkoScale(fore,dot)));axis=sirkoAdd(sirkoScale(sideways,Math.sqrt(1-.55*.55)),sirkoScale(fore,Math.sign(dot)*.55));}
 W[I.RUpperArm]=sirkoBone(sh,elbow,bodyVec([0,0,1]));W[I.RLowerArm]=sirkoBone(elbow,hand,bodyVec([0,0,1]));
 let y=sirkoSub(sirkoNorm(sirkoSub(elbow,hand)),sirkoScale(axis,sirkoDot(sirkoNorm(sirkoSub(elbow,hand)),axis)));if(Math.hypot(...y)<.08)y=sirkoSub(bodyVec([0,1,0]),sirkoScale(axis,sirkoDot(bodyVec([0,1,0]),axis)));if(Math.hypot(...y)<.08)y=sirkoSub(bodyVec([1,0,0]),sirkoScale(axis,sirkoDot(bodyVec([1,0,0]),axis)));y=sirkoNorm(y);let x=sirkoNorm(sirkoCross(y,axis));y=sirkoCross(axis,x);
 W[I.RHand]=sirkoMat(x,y,axis,hand);let grip=sirkoAdd(hand,sirkoAdd(sirkoScale(y,-.14),sirkoScale(axis,.09)));W[I.Hammer]=sirkoMat(x,axis,sirkoScale(y,-1),grip);
}
function sirkoSampleHammer(t){let oldW=viewer.W.map(m=>Array.from(m)),P=viewer.pose.map(p=>({r:p.r.slice(),t:p.t.slice(),w:p.w})),amb0=viewer.amb;try{sirkoPose(t);return Array.from(viewer.W[viewer.jidx.Hammer]);}finally{viewer.W=oldW;viewer.amb=amb0;for(let i=0;i<P.length;i++){viewer.pose[i].r=P[i].r;viewer.pose[i].t=P[i].t;viewer.pose[i].w=P[i].w;}}}
function sirkoHammerPoint(m){return vfxPoint(m,0,star===1?.70:.72,0)}
function sirkoOBB(m,box){let center=sirkoHammerPoint(m),d=sirkoSub(box.c,center),U=[[m[0],m[1],m[2]],[m[4],m[5],m[6]],[m[8],m[9],m[10]]],V=[[1,0,0],[0,1,0],[0,0,1]],e=star===1?[.35,.19,.19]:[.44,.23,.24],f=box.s.map(x=>x*.5);for(let n of [...U,...V,...U.flatMap(u=>V.map(v=>sirkoCross(u,v)))]){if(Math.hypot(...n)<1e-6)continue;let r=e.reduce((a,x,i)=>a+x*Math.abs(sirkoDot(U[i],n)),0)+f.reduce((a,x,i)=>a+x*Math.abs(n[i]),0);if(Math.abs(sirkoDot(d,n))>r+.008)return false;}return true}
function sirkoContact(){if(!training.enabled||!['attack','cast'].includes(clip))return null;const z=sirkoDistance();if(clip==='cast'){let c=z<=6.5?{type:'heal',time:sirkoHealTime(z),point:[0,1.25,z],preview:true}:null;training.contact=c;return c}const key=[star,attackIndex,z].join(':');if(viewer._sirkoCollision?.key===key){training.contact=viewer._sirkoCollision.result;return training.contact}let c=null;if(z<=2.65){const boxes=dummyBoxesBase(z).filter(b=>!b.base&&b.c&&b.s&&b.c[1]>.35);for(let i=0;i<=56&&!c;i++){const t=.41+i*.008,m=sirkoSampleHammer(t);for(let b of boxes){if(sirkoOBB(m,b)){let p=sirkoHammerPoint(m),point=p.map((x,k)=>Math.max(b.c[k]-b.s[k]*.5,Math.min(b.c[k]+b.s[k]*.5,x)));c={type:'hit',time:t,point,preview:true};break}}}}viewer._sirkoCollision={key,result:c};training.contact=c;return c;}
function sirkoHealTime(z){return .98+.16+Math.min(.26,Math.max(0,z)*.055)}
function sirkoGuardRadius(){return [1.9,2.1,2.65][star-1]}
function sirkoGuardAlly(z){return Math.hypot(0,z)<=sirkoGuardRadius()}
function sirkoAllyPositions(z){return [[0,z],...((clip==='cast'&&star>=2&&z<=6.5)?[[-1.42,z+.18],[1.42,z+.18]]:[])]}
const SIRKO_FX={gold:'#ffb83d',white:'#fff8d8',mint:'#7bffe2',jade:'#159e87',amber:'#c57920',deep:'#73502d'};
function sirkoFade(u,a,b){return clamp((u-a)/Math.max(.001,b-a),0,1)}
function sirkoPulse(u,a,b,c){return sirkoFade(u,a,b)*(1-sirkoFade(u,b,c))}
function sirkoArc(x,z,y,r,w,col,em=1,start=0,span=Math.PI*2,n=28){
 for(let i=0;i<n;i++){let a=start+span*i/n,b=start+span*(i+1)/n;fxLine([x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],w,col,em);}
}
function sirkoShard(p,a,s,col,em=1){vfxP(p,s,col,em,[s*.60,s*1.9,s*.60],mvQeuler(24*Math.sin(a),a*57.2958,35*Math.cos(a)))}
function sirkoCrownBurst(p,u,power=1,seed=0){
 if(u<0||u>=1)return;let e=1-u,r=(.12+u*1.27)*power;
 for(let i=0;i<16;i++){let a=i*2.39996+seed,dy=.30+vfxRand(i+seed)*.72,sz=(.10+.15*vfxRand(i*3+seed))*e*power,pt=[p[0]+Math.cos(a)*r,p[1]+u*dy-.32*u*u,p[2]+Math.sin(a)*r];sirkoShard(pt,a,sz,i%4===0?SIRKO_FX.mint:i%3===0?SIRKO_FX.white:SIRKO_FX.gold,.85*e);}
 for(let i=0;i<8;i++){let a=i*Math.PI/4+seed,rad=r*.72,pt=[p[0]+Math.cos(a)*rad,p[1]+u*.28,p[2]+Math.sin(a)*rad],dest=[pt[0]+Math.cos(a)*(.34+.22*e)*e,p[1]+u*.28+.15*e,pt[2]+Math.sin(a)*(.34+.22*e)*e];fxLine(pt,dest,.075*e*power+.009,SIRKO_FX.white,.92*e);}
}
function sirkoSeal(x,z,r,t,strength=1){
 const f=clamp(strength,0,1);if(f<.025||r<.06)return;
 const {gold,white,mint,jade,amber}=SIRKO_FX;
 sirkoArc(x,z,.038,r,.085*f+.009,amber,.75*f,0,Math.PI*2,36);
 sirkoArc(x,z,.083,r,.036*f+.009,white,.94*f,0,Math.PI*2,36);
 sirkoArc(x,z,.055,r*.73,.046*f+.009,mint,.8*f,0,Math.PI*2,28);
 for(let i=0;i<8;i++){let a=i*Math.PI/4+t*.12,ca=Math.cos(a),sa=Math.sin(a),rr=r*.89,l=.12*r,P=[x+rr*ca,.105,z+rr*sa],A=[P[0]-l*sa,P[1],P[2]+l*ca],B=[x+(rr-l)*ca,P[1],z+(rr-l)*sa],C=[P[0]+l*sa,P[1],P[2]-l*ca],D=[x+(rr+l*.65)*ca,P[1],z+(rr+l*.65)*sa];
 fxLine(A,B,.048*f+.009,gold,.82*f);fxLine(B,C,.048*f+.009,gold,.82*f);fxLine(C,D,.035*f+.009,white,.92*f);fxLine(D,A,.035*f+.009,white,.92*f);
 if(i%2===0)vfxP([x+r*1.10*ca,.07,z+r*1.10*sa],.12*f,gold,.82*f,[.17*r*f,.08*f,.24*r*f],mvQeuler(0,90-a*57.2958,0));}
 for(let i=0;i<4;i++){let a=i*Math.PI/2+.785;fxLine([x+r*.23*Math.cos(a),.067,z+r*.23*Math.sin(a)],[x+r*.51*Math.cos(a+Math.PI/2),.067,z+r*.51*Math.sin(a+Math.PI/2)],.032*f+.009,jade,.65*f);}
}
function sirkoRuneCross(p,size,f,col=SIRKO_FX.mint){
 if(f<=.02)return;for(let axis of [0,2]){let a=p.slice(),b=p.slice();a[axis]-=size;b[axis]+=size;fxLine(a,b,.055*f+.009,col,.95*f);}
 fxLine([p[0],p[1]-size,p[2]],[p[0],p[1]+size,p[2]],.075*f+.009,SIRKO_FX.white,.95*f);
}
function sirkoStream(src,dst,u,f=1,seed=0){
 if(u<=0||u>=1||f<=0)return;const {white,gold,mint,jade}=SIRKO_FX;let tail=Math.max(0,u-.62),dir=vfxNorm(dst.map((x,i)=>x-src[i])),side=vfxNorm([dir[2],0,-dir[0]]),up=sirkoCross(dir,side),last=null,prev=[null,null];
 for(let i=0;i<=22;i++){let s=tail+(u-tail)*i/22,k=s*13-seed,env=Math.sin(Math.PI*s),b=src.map((x,j)=>x+(dst[j]-x)*s+(j===1?.92*env:0)),g=(.18+.82*(i/22)**.8)*f,r=.17+.17*env;
 if(last){fxLine(last,b,.18*g+.009,gold,.95*g);fxLine(last,b,.085*g+.009,white,1);}
 for(let j=0;j<2;j++){let a=k+j*Math.PI,pt=b.map((x,l)=>x+r*(Math.cos(a)*side[l]+Math.sin(a)*up[l]));if(prev[j])fxLine(prev[j],pt,.078*g+.009,j?mint:jade,.92*g);prev[j]=pt;}
 if(i===22){vfxP(b,.35*f,white,1,[.28*f,.28*f,.45*f],mvSwing([0,0,1],dir));for(let j=0;j<5;j++)sirkoShard(b.map((x,l)=>x+.26*(Math.cos(j*2.399)*side[l]+Math.sin(j*2.399)*up[l])),j,.09*f,mint,.9);}
 last=b;}
}
function sirkoShield(x,z,u,f=1,small=false){
 if(f<.025)return;let k=sirkoFade(u,0,.24),r=(small?.73:.97)*k;if(r<.04)return;const {gold,white,mint,jade,amber}=SIRKO_FX;
 // Eight articulated, separated shield plates: solid rims and open central windows.
 for(let i=0;i<8;i++){let a=i*Math.PI/4+u*.20,ca=Math.cos(a),sa=Math.sin(a),tx=-sa,tz=ca;
 const P=(d,y,R=r)=>[x+R*ca+d*tx,y,z+R*sa+d*tz],w=.245*k,low=small?.52:.32,high=small?1.92:2.27;
 const pts=[P(-w,low+.23),P(-w,high-.36),P(0,high+.11,r*.79),P(w,high-.36),P(w,low+.23),P(0,low,r*.84)];
 for(let j=0;j<pts.length;j++){let A=pts[j],B=pts[(j+1)%pts.length];fxLine(A,B,.085*f+.009,amber,.74*f);let A2=A.map((v,l)=>v+(l===0?.025*ca:l===2?.025*sa:0)),B2=B.map((v,l)=>v+(l===0?.025*ca:l===2?.025*sa:0));fxLine(A2,B2,.039*f+.009,white,.95*f);}
 let mid=P(0,1.30,r+.026);vfxP(mid,.18*f,mint,.90*f,[.13*f,.30*f,.11*f],mvQeuler(0,90-a*57.2958,45));fxLine(P(-w*.8,1.10),P(0,.82),.046*f+.009,jade,.8*f);fxLine(P(w*.8,1.10),P(0,.82),.046*f+.009,jade,.8*f);
 }
 sirkoArc(x,z,.18,r*.87,.071*f+.009,gold,.85*f);sirkoArc(x,z,2.38,r*.48,.045*f+.009,mint,.78*f);
}
function sirkoHealBloom(x,z,u,power=1){
 if(u<0||u>1.75)return;const {gold,white,mint,jade,amber}=SIRKO_FX;let f=(1-sirkoFade(u,.60,1.75))*power,a=sirkoFade(u,0,.14),r=(.35+.66*a)*(.70+.30*power);
 sirkoSeal(x,z,r,u,f);if(u<.70){let e=1-u/.70;sirkoArc(x,z,.12,.20+u*2.25*power,.13*e*power+.009,gold,.95*e);sirkoArc(x,z,.16,.13+u*1.78*power,.065*e*power+.009,mint,.86*e);sirkoCrownBurst([x,1.30,z],u/.70,power,71);}
 // Six large rising light lances, white-hot tips, with a second expanding halo at chest height.
 let beam=sirkoPulse(u,0,.13,.83)*power;
 for(let i=0;i<6;i++){let k=i*Math.PI/3+u*.44,rad=(.72+.10*Math.sin(i+u*5))*power,y=2.8+1.00*beam,p=[x+rad*Math.cos(k),.20,z+rad*Math.sin(k)],top=[x+rad*.74*Math.cos(k),y,z+rad*.74*Math.sin(k)];
 if(beam>.025){fxLine(p,top,.16*beam+.009,i%2?gold:jade,.78*beam);fxLine(p.map((v,j)=>v+(j===0?.018:j===2?.018:0)),top,.065*beam+.009,i%2?white:mint,1);sirkoShard(top,k,.18*beam,white,.9);}
 }
 for(let i=0;i<3;i++){let age=u-i*.21;if(age>=0&&age<.67){let e=1-age/.67; sirkoArc(x,z,.28+age*3.1,r*(.58+.52*age),.085*e*f+.009,i%2?mint:gold,.87*e*f);}}
 for(let i=0;i<10;i++){let k=i*2.399+u*1.9,y=.15+((u*1.8+i*.23)%2.5),rad=r*(.4+.22*Math.sin(k)),p=[x+Math.cos(k)*rad,y,z+Math.sin(k)*rad];if(i%3===0)sirkoRuneCross(p,.12*f+.02,f);else sirkoShard(p,k,.085*f, i%2?mint:gold,.8*f);}
 if(u<.27){let e=sirkoPulse(u,0,.055,.27)*power;sirkoRuneCross([x,2.85+.22*u,z],.41*e,e,white);}
}
function sirkoGuardProc(x,z,u){
 if(u<0||u>.68)return;let e=1-u/.68,f=sirkoPulse(u,0,.09,.68);
 sirkoShield(x,z,u+.10,e,true);sirkoArc(x,z,.10,.46+u*1.95,.13*e+.009,SIRKO_FX.gold,.95*e);
 sirkoArc(x,z,.15,.38+u*1.60,.07*e+.009,SIRKO_FX.mint,.9*e);
 sirkoCrownBurst([x,1.26,z],u/.68,.76,63);
 if(f>.025){let y=2.52+.22*u;let p=[x,y,z];for(let side of [-1,1]){fxLine([x+side*.31,y+.16,z],[x+side*.25,y-.15,z],.085*f+.009,SIRKO_FX.white,1);fxLine([x+side*.25,y-.15,z],[x,y-.35,z],.085*f+.009,SIRKO_FX.gold,1);}fxLine([x-.31,y+.16,z],[x+.31,y+.16,z],.085*f+.009,SIRKO_FX.white,1);sirkoRuneCross(p,.13*f,f);}
}
function sirkoGuardAura(t,z){
 if(clip==='death')return;let p=sirkoPos(viewer.W[viewer.jidx.Root]),r=sirkoGuardRadius(),pulse=.50+.12*Math.sin(t*2.1);
 for(let i=0;i<8;i++){let a=i*Math.PI/4+t*.10;sirkoArc(p[0],p[2],.046,r,.044,SIRKO_FX.gold,pulse,a,.37,4);let x=p[0]+r*Math.cos(a+.18),zz=p[2]+r*Math.sin(a+.18);vfxP([x,.07,zz],.10,SIRKO_FX.jade,.64,[.16,.045,.16],mvQeuler(0,45,0));}
 if(training.enabled&&clip!=='attack'&&sirkoGuardAlly(z)){sirkoArc(0,z,.06,.64,.06,SIRKO_FX.mint,.70);for(let i=0;i<4;i++){let a=i*Math.PI/2+t*.4;vfxP([.62*Math.cos(a),.13+.055*Math.sin(t*2+i),z+.62*Math.sin(a)],.10,SIRKO_FX.gold,.75,[.08,.14,.08],mvQeuler(0,45,0));}}
}
function sirkoEvents(t){
 let e=[],z=sirkoDistance();if(!training.enabled)return e;
 if(clip==='cast'&&z<=6.5&&t>=sirkoHealTime(z)){e.push({type:'heal',time:sirkoHealTime(z),target:'most_injured_ally',point:[0,1.25,z],preview:true});if(star>=2&&t>=sirkoHealTime(z)+.24)e.push({type:'adjacentHeal',time:sirkoHealTime(z)+.24,target:'adjacent_allies',preview:true});if(star===3)e.push({type:'physicalShield',time:sirkoHealTime(z),target:'healed_ally',preview:true});}
 if(clip==='hit'&&sirkoGuardAlly(z)&&t>=.18)e.push({type:'guardMitigation',time:.18,target:'nearby_ally',preview:true});return e;
}
function sirkoArt(kind,p,alpha,data={}){
 if(!(alpha>.015)||!p.every(Number.isFinite))return;
 particles.push({p:p.slice(),s:.04,scale:[.04,.04,.04],col:'#ffe5a0',em:Math.min(1,alpha),art:{kind,...data}});
}
function sirkoArtVFX(){
 const t=clock,z=sirkoDistance(),R=sirkoPos(viewer.W[viewer.jidx.Root]),M=viewer.W[viewer.jidx.Hammer],H=sirkoHammerPoint(M),A=[0,1.25,z],gold='#ffc95f',jade='#42edba',ivory='#fff4c9',aura=sirkoGuardRadius(),fade=(u,a,b)=>clamp((u-a)/Math.max(.001,b-a),0,1),pulse=(u,a,b,c)=>fade(u,a,b)*(1-fade(u,b,c));
 const ground=(p,r,f,mode='seal',phase=t)=>sirkoArt('seal',[p[0],.065,p[2]],f,{r,phase,mode});
 const mote=(p,r,f,col=gold)=>sirkoArt('mote',p,f,{r,col});
 const burst=(p,u,r,f=1,mode='gold')=>sirkoArt('burst',p,f,{u,r,mode,seed:13});
 const dome=(p,u,r,f,mode)=>sirkoArt('dome',[p[0],.08,p[2]],f,{u,r,mode});
 const beam=(p,u,r,f)=>sirkoArt('column',[p[0],.08,p[2]],f,{u,r});
 const ripple=(p,u,r,f,col=gold)=>sirkoArt('ripple',[p[0],.08,p[2]],f,{u,r,col});
 const stream=(src,dst,u,f)=>{if(u>0&&u<1)sirkoArt('stream',src,f,{src,dst,u});};
 function heal(p,u,f){if(u<0||u>1.75)return;let e=1-fade(u,.80,1.75);ground(p,.96*f+.15,u<.12?fade(u,0,.12)*e:e*f,'heal',u);beam(p,u,.72*f,e*f);if(u<.70){ripple(p,u/.70,1.85*f,(1-u/.70)*f,jade);burst(p,u/.70,1.15*f,(1-u/.70)*f,'heal');}
  for(let i=0;i<8;i++){let q=i*2.399+u*.85,r=.50+.12*Math.sin(q*2),y=.32+(u*.85+i*.31)%2.15; mote([p[0]+r*Math.cos(q),y,p[2]+r*Math.sin(q)],(.07+.018*(i%3))*f,e*.85*f,i%2?jade:gold);}
  let cross=pulse(u,.02,.15,.68);if(cross>0)sirkoArt('cross',[p[0],2.65+.35*u,p[2]],cross*f,{r:.27*f});}
 if(clip!=='death'){
   ground(R,aura,.18+.07*Math.sin(t*2.2),'aura',t);
   if(training.enabled&&clip!=='attack'&&sirkoGuardAlly(z))ground(A,.67,.40,'guard',t);
 }
 if(clip==='attack'){
   const v=((attackIndex%3)+3)%3,hit=sirkoContact();
   if(t>.39&&t<.98){let strips=[],start=Math.max(.36,t-.19);for(let i=0;i<=24;i++){let q=start+(t-start)*i/24,m=sirkoSampleHammer(q);strips.push([vfxPoint(m,0,.38,0),vfxPoint(m,0,.93,0)]);}let e=fade(t,.39,.49)*(1-fade(t,.80,.98));sirkoArt('slash',H,e,{strips,style:v});}
   if(t>.18&&t<.46){let f=pulse(t,.18,.32,.46);mote(H,.14,f*.64,gold);}
   if(hit&&t>=hit.time&&t<hit.time+.60){let u=(t-hit.time)/.60;burst(hit.point,u,v===2?1.26:.80,1-u,'gold');ripple(hit.point,u,v===2?1.55:.88,(1-u)*.70,gold);}
   for(let [n,time] of [[v===1?'R':'L',.38],[v===1?'L':'R',.54]])if(t>=time&&t<time+.30){let u=(t-time)/.30,p=sirkoFootPlan(time,n).p;sirkoArt('dust',[p[0],.05,p[2]],(1-u)*.40,{u,r:.36});}
 }
 if(clip==='cast'){
   const rel=.98,arrival=sirkoHealTime(z),g=fade(t,.08,.82);
   if(t<rel+.18){let e=fade(t,0,.20)*(1-fade(t,rel,rel+.18));ground(R,.72+.44*g,e,'cast',t);sirkoArt('orb',H,e,{r:.18+.21*g,phase:t});for(let i=0;i<3;i++){let a=t*3.4+i*Math.PI*2/3,rr=.39+.13*g;let points=[];for(let j=0;j<=24;j++){let v=a-j*.075;points.push([H[0]+rr*Math.cos(v),H[1]+rr*.70*Math.sin(v),H[2]+rr*.47*Math.sin(v+i)]);}sirkoArt('ribbon',H,e*.86,{points,width:.085+.045*g,col:i%2?jade:gold});}}
   if(t>=rel&&t<rel+.32)burst(H,(t-rel)/.32,.68,1-(t-rel)/.32,'gold');
   if(training.enabled&&z<=6.5){let contact=sirkoContact();if(t>=rel&&t<arrival){let launch=sirkoHammerPoint(sirkoSampleHammer(rel));stream(launch,A,(t-rel)/(arrival-rel),1);}
   if(t>=arrival){let u=t-arrival;heal(A,u,1);if(star>=2)for(let [x,z2] of sirkoAllyPositions(z).slice(1)){let p=[x,1.25,z2];if(u>.06&&u<.30)stream(A,p,(u-.06)/.24,.68);heal(p,u-.30,.64);}if(star===3&&u<1.78)dome(A,u,1.02,1-fade(u,1.38,1.78),'ward');}}
 }
 if(clip==='hit'){let u=t-.18;if(u>=0&&u<.34)burst(vfxPoint(viewer.W[viewer.jidx.Body],0,.50,.30),u/.34,.48,1-u/.34,'gold');if(training.enabled&&sirkoGuardAlly(z)&&u>=0&&u<.68){let f=1-u/.68;dome(A,u+.10,.80,f,'guard');ripple(A,u/.68,1.30,f,jade);burst(A,u/.68,.76,f,'heal');sirkoArt('crest',[A[0],2.65+.2*u,A[2]],pulse(u,0,.08,.50),{r:.32});}}
 if(clip==='death'&&t>.6&&t<2.5){let u=(t-.6)/1.9;ripple(R,u,1.9,(1-u)*.52,gold);for(let i=0;i<10;i++){let a=i*2.399,r=.08+u*.6;mote([H[0]+r*Math.cos(a),Math.max(.06,H[1]*(1-u)-i*.013),H[2]+r*Math.sin(a)],.065,(1-u)*.66,i%2?gold:jade);}}
 if(clip==='victory'){let f=fade(t,0,.28)*(1-fade(t,sirkoDuration()-.40,sirkoDuration()));ground(R,1.17,f,'cast',t);if(t>.65&&t<1.40)burst(H,(t-.65)/.75,1,1-(t-.65)/.75,'gold');sirkoArt('orb',H,f*.63,{r:.25,phase:t});}
}
function sirkoVFX(){if(typeof document==='undefined'){sirkoVFXLegacy();for(let p of particles)p.sirkoLegacy=true;}sirkoArtVFX();}
function sirkoArtDraw(w,h){
 let cv=document.getElementById('sirkoArtCanvas');
 if(id!=='sirko'){if(cv)cv.hidden=true;return;}
 if(!cv){cv=document.createElement('canvas');cv.id='sirkoArtCanvas';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';document.getElementById('viewport').appendChild(cv);}
 cv.hidden=false;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
 const ctx=cv.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,w,h);
 const ya=viewer.yaw*Math.PI/180,pi=viewer.pitch*Math.PI/180,d=viewer.dist/viewer.zoom,t=viewer.target,eye=[t[0]+d*Math.cos(pi)*Math.sin(ya),t[1]+d*Math.sin(pi),t[2]+d*Math.cos(pi)*Math.cos(ya)],view=mvLookAt(eye,t,[0,1,0]),f=h/(2*Math.tan(.62/2));
 function pr(p){let a=vfxPoint(view,...p),depth=-a[2];if(depth<.12)return null;return [w/2+a[0]*f/depth,h/2-a[1]*f/depth,depth];}
 const c=(s,a)=>{let n=parseInt(s.slice(1),16);return 'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+clamp(a,0,1)+')';};
 const gold='#ffc75b',white='#fff4ce',jade='#38e8c0',dark='#0b906e';
 function path(ps,close=false){if(!ps.length||ps.some(p=>!p))return false;ctx.beginPath();ctx.moveTo(ps[0][0],ps[0][1]);for(let i=1;i<ps.length;i++)ctx.lineTo(ps[i][0],ps[i][1]);if(close)ctx.closePath();return true;}
 function line(ps,width,col,alpha,glow=0,close=false){if(alpha<.006||!path(ps,close))return;ctx.save();ctx.globalAlpha=clamp(alpha,0,1);ctx.strokeStyle=col;ctx.lineWidth=Math.max(.65,width);ctx.lineJoin='round';ctx.lineCap='round';if(glow>0){ctx.shadowColor=col;ctx.shadowBlur=glow;}ctx.stroke();ctx.restore();}
 function fill(ps,col,alpha){if(alpha<.004||!path(ps,true))return;ctx.save();ctx.globalAlpha=clamp(alpha,0,1);ctx.fillStyle=col;ctx.fill();ctx.restore();}
 function glow(p,r,col,a,core=.20){if(!p||r<.3||a<.01)return;let gr=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],r);gr.addColorStop(0,c(white,a*core));gr.addColorStop(.18,c(col,a*.60));gr.addColorStop(.45,c(col,a*.19));gr.addColorStop(1,c(col,0));ctx.fillStyle=gr;ctx.fillRect(p[0]-r,p[1]-r,r*2,r*2);}
 function ring(p,r,start=0,span=Math.PI*2,n=80){let ps=[];for(let i=0;i<=n;i++){let a=start+span*i/n;ps.push(pr([p[0]+r*Math.cos(a),p[1],p[2]+r*Math.sin(a)]));}return ps;}
 function halo(p,r,a,col=gold){let o=pr(p),x=pr([p[0]+r,p[1],p[2]]),z=pr([p[0],p[1],p[2]+r]);if(!o||!x||!z)return;ctx.save();ctx.translate(o[0],o[1]);ctx.transform(x[0]-o[0],x[1]-o[1],z[0]-o[0],z[1]-o[1],0,0);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c(col,0));g.addColorStop(.52,c(col,a*.10));g.addColorStop(.83,c(col,a*.18));g.addColorStop(1,c(col,0));ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
 function seal(p,r,a,mode,phase){let o=pr(p);if(!o)return;let s=f/o[2],m=mode==='aura',guard=mode==='guard',col=guard?jade:gold;
 halo(p,r*1.14,a,m?jade:col);if(m){for(let i=0;i<6;i++)line(ring(p,r,phase*.045+i*Math.PI/3,.66,18),s*.022,col,a*.95,s*.045);return;}
 line(ring(p,r),s*.043,col,a*.32,s*.11);line(ring(p,r),s*.013,white,a*.88,s*.035);
 line(ring(p,r*.86),s*.011,jade,a*.65,s*.035);
 for(let i=0;i<8;i++){let k=i*Math.PI/4+phase*.08;line(ring(p,r*.93,k,.28,12),s*.033,col,a*.75,s*.06);let pts=[];for(let j=0;j<=20;j++){let u=j/20,th=k+(u-.5)*.49,rr=r*(.47+.30*Math.sin(Math.PI*u));pts.push(pr([p[0]+rr*Math.cos(th),p[1]+.005,p[2]+rr*Math.sin(th)]));}line(pts,s*.012,col,a*.75,s*.025);let k2=k+.38,diamond=[[.91,k2],[.97,k2+.035],[1.04,k2],[.97,k2-.035]].map(([rr,b])=>pr([p[0]+r*rr*Math.cos(b),p[1]+.006,p[2]+r*rr*Math.sin(b)]));fill(diamond,white,a*.72);}
 if(!guard){let petals=[];for(let i=0;i<=120;i++){let k=i*Math.PI*2/120,rr=r*(.28+.18*Math.cos(4*k));petals.push(pr([p[0]+rr*Math.cos(k),p[1],p[2]+rr*Math.sin(k)]));}line(petals,s*.013,jade,a*.85,s*.03);}
 }
 function ribbon(points,width,col,a){const ps=points.map(pr);if(ps.length<2||ps.some(p=>!p))return;let L=[],R=[];for(let i=0;i<ps.length;i++){let P=ps[i],b=ps[Math.min(ps.length-1,i+1)],d=ps[Math.max(0,i-1)],dx=b[0]-d[0],dy=b[1]-d[1],len=Math.hypot(dx,dy)||1,ww=width*f/P[2]*(.09+.91*(i/(ps.length-1))**.8);L.push([P[0]-dy/len*ww,P[1]+dx/len*ww]);R.push([P[0]+dy/len*ww,P[1]-dx/len*ww]);}let first=ps[0],last=ps.at(-1),gr=ctx.createLinearGradient(first[0],first[1],last[0]+.001,last[1]+.001);gr.addColorStop(0,c(col,0));gr.addColorStop(.38,c(col,a*.32));gr.addColorStop(.85,c(col,a*.83));gr.addColorStop(1,c(white,a*.95));fill(L.concat(R.reverse()),gr,1);line(ps,width*f/ps.at(-1)[2]*.20,white,a*.83,width*f/ps.at(-1)[2]*.55);glow(last,width*f/last[2]*2.8,col,a*.72);}
 function stream(src,dst,u,a){let end=clamp(u*1.08,0,1),start=Math.max(0,end-.60),dir=vfxNorm(dst.map((x,i)=>x-src[i])),side=vfxNorm([dir[2],0,-dir[0]]),up=sirkoCross(dir,side);let spine=[],curves=[[],[]];for(let j=0;j<=48;j++){let q=start+(end-start)*j/48,env=Math.sin(Math.PI*q),p=src.map((x,k)=>x+(dst[k]-x)*q+(k===1?.79*env:0));spine.push(p);for(let i=0;i<2;i++){let th=q*13+i*Math.PI,rr=.13+.18*env;curves[i].push(p.map((x,k)=>x+rr*(side[k]*Math.cos(th)+up[k]*Math.sin(th))));}}ribbon(spine,.115,gold,a);ribbon(curves[0],.065,jade,a*.85);ribbon(curves[1],.046,gold,a*.73);let p=pr(spine.at(-1));if(p)glow(p,.44*f/p[2],gold,a);}
 function slash(strips,a,style){let A=strips.map(s=>pr(s[0])),B=strips.map(s=>pr(s[1]));if(A.some(p=>!p)||B.some(p=>!p)||A.length<2)return;for(let i=1;i<A.length;i++){let k=i/(A.length-1),p=A[i],q=B[i],p0=A[i-1],q0=B[i-1];let g=ctx.createLinearGradient(p[0],p[1],q[0]+.001,q[1]+.001);g.addColorStop(0,c(gold,0));g.addColorStop(.55,c(gold,a*k*.55));g.addColorStop(.91,c(white,a*k*.86));g.addColorStop(1,c(gold,a*k*.75));fill([p0,q0,q,p],g,1);}let s=f/B.at(-1)[2];line(B,s*(style===2?.045:.032),white,a*.86,s*.08);glow(B.at(-1),s*.18,gold,a*.7);}
 function starShape(p,r,a,col=white){if(!p)return;let g=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],r*1.2);g.addColorStop(0,c(white,a));g.addColorStop(.25,c(col,a*.75));g.addColorStop(1,c(col,0));let ps=[];for(let i=0;i<8;i++){let th=i*Math.PI/4,rr=i%2?r*.13:r;ps.push([p[0]+Math.cos(th)*rr,p[1]+Math.sin(th)*rr]);}fill(ps,g,1);}
 function burst(p,u,r,a,mode){if(u<0||u>=1)return;let o=pr(p);if(!o)return;let s=f/o[2],e=(1-u)*a,col=mode==='heal'?jade:gold;glow(o,s*r*(.24+.55*u),col,e*.85);starShape(o,s*r*(.35+.30*u),e,col);for(let i=0;i<13;i++){let k=i*2.39996,r2=r*(.10+u*(.65+.38*Math.sin(i*1.7)**2)),y=.20+u*(.50+.33*Math.sin(i*2.1));let q=pr([p[0]+r2*Math.cos(k),p[1]+y-.42*u*u,p[2]+r2*Math.sin(k)]),q0=pr([p[0]+(r2-.15*r*e)*Math.cos(k),p[1]+y-.42*u*u-.13*e,p[2]+(r2-.15*r*e)*Math.sin(k)]);if(q&&q0){line([q0,q],s*(.026+.023*(i%3))*e,col,e,s*.045);glow(q,s*.10*e,i%3?col:white,e*.90);}}}
 function column(p,u,r,a){let e=(1-clamp((u-.22)/.96,0,1))*clamp(u/.13,0,1)*a;if(e<.01)return;let base=pr([p[0],.16,p[2]]),top=pr([p[0],3.05+.43*Math.sin(Math.min(1,u)*Math.PI),p[2]]);if(!base||!top)return;let s=f/base[2],width=s*r*.82,tw=width*.56,grad=ctx.createLinearGradient(base[0],base[1],top[0],top[1]+.001);grad.addColorStop(0,c(jade,e*.08));grad.addColorStop(.19,c(jade,e*.22));grad.addColorStop(.58,c(gold,e*.25));grad.addColorStop(1,c(white,0));fill([[base[0]-width,base[1]],[top[0]-tw,top[1]],[top[0]+tw,top[1]],[base[0]+width,base[1]]],grad,1);for(let i=0;i<3;i++){let th=i*2.094+u*.6,rad=r*.64,points=[];for(let j=0;j<=26;j++){let v=j/26,q=th+v*1.6;points.push([p[0]+rad*(1-.5*v)*Math.cos(q),.13+v*3.1,p[2]+rad*(1-.5*v)*Math.sin(q)]);}ribbon(points,.033,i%2?jade:gold,e*.70);}glow(pr([p[0],1.2,p[2]]),s*r*1.16,jade,e*.42);}
 function dome(p,u,r,a,mode){let build=clamp(u/.22,0,1),rr=r*build;if(rr<.04)return;let o=pr([p[0],1.25,p[2]]);if(!o)return;let s=f/o[2],col=mode==='guard'?jade:gold,rot=Math.atan2(eye[2]-p[2],eye[0]-p[0]),height=mode==='guard'?2.23:2.55;const P=(ang,lat)=>pr([p[0]+rr*Math.cos(ang)*Math.cos(lat),p[1]+height*Math.sin(lat),p[2]+rr*Math.sin(ang)*Math.cos(lat)]);
 let polys=[];for(let i=0;i<12;i++){let th=i*Math.PI/6+u*.11,th2=th+Math.PI/6,front=Math.cos((th+th2)/2-rot);for(let j=0;j<5;j++){let l=j*Math.PI/10,l2=(j+1)*Math.PI/10,ps=[P(th,l),P(th2,l),P(th2,l2),P(th,l2)];if(ps.some(x=>!x))continue;polys.push({ps,front,depth:ps.reduce((s,v)=>s+v[2],0)/4,j});}}polys.sort((a,b)=>b.depth-a.depth);for(let {ps,front,j} of polys){let face=.045+.10*Math.max(0,front);fill(ps,j%2?jade:col,a*face);if(front>.05&&j<4)line(ps,s*.009,col,a*(.18+.26*front),s*.018,true);}
 for(let i=0;i<8;i++){let a0=i*Math.PI/4+u*.11,front=Math.cos(a0-rot),ps=[];for(let j=0;j<=32;j++)ps.push(P(a0,j/32*Math.PI/2));line(ps,s*.014,col,a*(front>0?.69:.20),s*.04);}
 for(let i=0;i<3;i++){let lat=[.10,.53,1.05][i],ps=[];for(let j=0;j<=72;j++)ps.push(P(j/72*Math.PI*2,lat));line(ps,s*.012,i===1?jade:col,a*.55,s*.035);}
 let rim=[];for(let j=0;j<=64;j++){let th=rot+Math.PI/2;let side=j<=32?1:-1;let lat=j<=32?j/32*Math.PI/2:(64-j)/32*Math.PI/2;rim.push(P(th+(side<0?Math.PI:0),lat));}line(rim,s*.024,white,a*.78,s*.06);glow(o,s*r*.85,col,a*.25);if(mode==='ward')for(let i=0;i<4;i++){let k=i*Math.PI/2+u*.35;let p2=P(k,.61);starShape(p2,s*.10,a*.65,white);}}
 function cross(p,r,a,crest=false){let q=pr(p);if(!q)return;let s=f/q[2],rr=r*s;glow(q,rr*2.6,jade,a*.82);if(crest){let ps=[[q[0]-rr,q[1]-rr*.64],[q[0],q[1]-rr],[q[0]+rr,q[1]-rr*.64],[q[0]+rr*.76,q[1]+rr*.30],[q[0],q[1]+rr],[q[0]-rr*.76,q[1]+rr*.30]];fill(ps,dark,a*.46);line(ps,rr*.11,gold,a*.94,rr*.40,true);}else{let b=rr*.32,ps=[[q[0]-b,q[1]-rr],[q[0]+b,q[1]-rr],[q[0]+b,q[1]-b],[q[0]+rr,q[1]-b],[q[0]+rr,q[1]+b],[q[0]+b,q[1]+b],[q[0]+b,q[1]+rr],[q[0]-b,q[1]+rr],[q[0]-b,q[1]+b],[q[0]-rr,q[1]+b],[q[0]-rr,q[1]-b],[q[0]-b,q[1]-b]];fill(ps,white,a*.88);line(ps,rr*.08,jade,a*.75,rr*.30,true);}}
 function paint(p){let b=p.art,a=clamp(p.em,0,1),q=pr(p.p);if(!b||a<.015||!q)return;switch(b.kind){
 case 'seal':seal(p.p,b.r,a,b.mode,b.phase);break;
 case 'ripple':{let r=.15+b.u*b.r;halo(p.p,r*1.25,a*.8,b.col);line(ring(p.p,r),f/q[2]*.055*(1-b.u)+1,b.col,a*.84,f/q[2]*.12);break;}
 case 'dust':halo(p.p,b.r*(.5+b.u),a*.55,'#ac8c63');break;
 case 'mote':glow(q,b.r*f/q[2]*3,b.col,a);starShape(q,b.r*f/q[2],a,b.col);break;
 case 'orb':glow(q,b.r*f/q[2]*3.2,gold,a);glow(q,b.r*f/q[2]*1.3,white,a);starShape(q,b.r*f/q[2]*1.4,a,white);break;
 case 'ribbon':ribbon(b.points,b.width,b.col,a);break;
 case 'stream':stream(b.src,b.dst,b.u,a);break;
 case 'slash':slash(b.strips,a,b.style);break;
 case 'burst':burst(p.p,b.u,b.r,a,b.mode);break;
 case 'column':column(p.p,b.u,b.r,a);break;
 case 'dome':dome(p.p,b.u,b.r,a,b.mode);break;
 case 'cross':cross(p.p,b.r,a,false);break;
 case 'crest':cross(p.p,b.r,a,true);break;}}
 const art=particles.filter(p=>p.art),ground=art.filter(p=>['seal','ripple','dust'].includes(p.art.kind)),air=art.filter(p=>!['seal','ripple','dust'].includes(p.art.kind));
 for(let p of ground)paint(p);
 // Remove ground light from the actual projected voxel silhouettes (not a rectangular mask).
 ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
 function hull(ps){ps=ps.filter(Boolean).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(ps.length<3)return ps;let L=[],U=[],cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(let p of ps){while(L.length>=2&&cross(L.at(-2),L.at(-1),p)<=0)L.pop();L.push(p);}for(let p of ps.slice().reverse()){while(U.length>=2&&cross(U.at(-2),U.at(-1),p)<=0)U.pop();U.push(p);}return L.slice(0,-1).concat(U.slice(0,-1));}
 function mask(m,center,s){let ps=[];for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])ps.push(pr(vfxPoint(m,center[0]+x*s[0]/2,center[1]+y*s[1]/2,center[2]+z*s[2]/2)));if(path(hull(ps),true))ctx.fill();}
 if(ground.length){for(let p of viewer.model.parts){if(p.st&&(star<p.st[0]||star>p.st[1]))continue;if(Math.max(...p.s)<.12)continue;let m=viewer.W[viewer.jidx[p.j]];if(m)mask(m,p.c,p.s);}if(training.enabled){for(let b of dummyBoxes(sirkoDistance()))if(!b.base&&b.c[1]>.22)mask(mvTRS(b.c,[0,0,0,1]),[0,0,0],b.s);}}
 ctx.restore();
 for(let p of air)paint(p);
}
function sirkoVFXLegacy(){const t=clock,z=sirkoDistance(),gold='#ffcc69',pale='#fff2b0',teal='#70e7c8';
if(clip==='attack'){
let hit=sirkoContact(),v=((attackIndex%3)+3)%3;let hpos=sirkoHammerPoint(viewer.W[viewer.jidx.Hammer]);if(t>.12&&t<.47){for(let i=0;i<5;i++){let a=i*2.399+t*9,r=.12+.05*Math.sin(t*7+i);vfxP([hpos[0]+r*Math.cos(a),hpos[1]+.12*Math.sin(a),hpos[2]+r*Math.sin(a)],.036,'#eec776',.65);}}

if(t>.43&&t<.98){let prev=null;for(let i=0;i<=15;i++){let tt=t-.012*(15-i);if(tt<.39)continue;let m=sirkoSampleHammer(tt),f=(i+1)/16,tip=vfxPoint(m,0,.84,0),base=vfxPoint(m,0,.43,0);
 if(prev){let w=(v===2?.14:v===1?.09:.12)*f;fxLine(prev.tip,tip,w+.009,'#f8aa36',.80*f);fxLine(prev.base,base,w*.53+.009,'#ffeec0',.85*f);for(let k=1;k<=3;k++){let j=k/4,A=prev.base.map((x,l)=>x+(prev.tip[l]-x)*j),B=base.map((x,l)=>x+(tip[l]-x)*j);fxLine(A,B,w*.82+.009,k===2?'#fff3c8':'#e6a84b',.78*f);} }
 prev={tip,base};}}
if(hit&&t>=hit.time&&t<hit.time+.46){let u=(t-hit.time)/.46,p=hit.point;sirkoCrownBurst(p,u,v===2?1.2:.85,13+v);if(u<.30){let f=1-u/.30;for(let i=0;i<5;i++){let k=i*Math.PI*2/5,rad=.24+.50*u;fxLine(p,[p[0]+rad*Math.cos(k),p[1]+.20*f,p[2]+rad*Math.sin(k)],.12*f+.009,pale,1);} }if(u<.75)fxRing(p[0],p[2],.06,.12+u*(v===2?1.12:.66),.026*(1-u)+.008,gold,.75*(1-u));if(v===2){fxRing(p[0],p[2],.06,.12+u*.88,.04*(1-u)+.009,gold,.8*(1-u));for(let i=0;i<7;i++){let a=i*Math.PI*2/7,r=.10+u*.72;fxLine([p[0]+Math.cos(a)*r,.07,p[2]+Math.sin(a)*r],[p[0]+Math.cos(a)*(r+.18),.12,p[2]+Math.sin(a)*(r+.18)],.027*(1-u)+.009,'#d7aa69',.3)}}}

for(let [n,time] of [[((attackIndex%3)+3)%3===1?'R':'L',.38],[((attackIndex%3)+3)%3===1?'L':'R',.54]]){
 if(t>=time&&t<time+.30){let u=(t-time)/.30,p=sirkoFootPlan(time,n).p;
 for(let i=0;i<7;i++){let a=i*2.399,r=.08+u*.23;vfxP([p[0]+Math.cos(a)*r,.035+Math.sin(Math.PI*u)*.13,p[2]+Math.sin(a)*r],.055*(1-u)+.015,'#9b8261',0,[.07,.04,.07]);}}
}
}


if(clip==='cast'){
 const m=viewer.W[viewer.jidx.Hammer],p=sirkoHammerPoint(m),rel=.98,arrival=sirkoHealTime(z),g=sirkoFade(t,.06,.82);
 const {gold,white,mint,jade,amber}=SIRKO_FX;
 if(t<rel+.16){let f=sirkoFade(t,0,.19)*(1-sirkoFade(t,rel,rel+.16)),r=.80+.30*g;
 sirkoSeal(0,0,r,t,f);for(let i=0;i<4;i++){let a=i*Math.PI/2+t*.45;let P=[r*Math.cos(a),.10,r*Math.sin(a)],Q=[r*.94*Math.cos(a),.7+.55*g,r*.94*Math.sin(a)];fxLine(P,Q,.085*f+.009,jade,.8*f);sirkoShard(Q,a,.15*f,gold,.9*f);}
 for(let i=0;i<12;i++){let a=i*2.399+t*7,rad=.19+(1-((t*1.4+i*.123)%1))*(.48+.38*g),y=Math.sin(a*1.3)*rad;let b=[p[0]+Math.cos(a)*rad,p[1]+y,p[2]+Math.sin(a)*rad];fxLine(b,b.map((v,k)=>v+(p[k]-v)*.30),.058*f+.009,i%3===0?mint:gold,.86*f);}
 // A rotating crown of chunky golden shards around the hammer, rather than a tiny outline.
 for(let i=0;i<6;i++){let a=i*Math.PI/3+t*4,rad=.30+.18*g,pt=[p[0]+rad*Math.cos(a),p[1]+rad*Math.sin(a),p[2]+.16*Math.sin(a*2)];sirkoShard(pt,a,.15*f*(.55+.45*g),i%2?gold:mint,.9*f);}
 vfxP(p,.20*f*(.5+.5*g),white,1,[.20*f,.20*f,.20*f],mvQeuler(t*70,t*45,45));
 }
 if(t>=rel&&t<rel+.32){let u=(t-rel)/.32;sirkoCrownBurst(p,u,.90,82);sirkoArc(p[0],p[2],p[1],.25+u*.85,.09*(1-u)+.009,white,.92*(1-u));}
 if(z<=6.5&&t>=rel&&t<arrival){let launch=sirkoHammerPoint(sirkoSampleHammer(rel));sirkoStream(launch,[0,1.25,z],(t-rel)/(arrival-rel),1);}
 if(z<=6.5&&t>=arrival){let u=t-arrival;sirkoHealBloom(0,z,u,1);
 if(star>=2)for(let [x,z2] of sirkoAllyPositions(z).slice(1)){if(u>=.06&&u<.30)sirkoStream([0,1.35,z],[x,1.25,z2],(u-.06)/.24,.68,x);sirkoHealBloom(x,z2,u-.30,.68);}
 if(star===3&&u<1.78){let fade=1-sirkoFade(u,1.40,1.78);sirkoShield(0,z,u,fade);}
 }
}
if(clip==='hit'){
 let u=t-.18;if(u>=0&&u<.34)sirkoCrownBurst(vfxPoint(viewer.W[viewer.jidx.Body],0,.50,.30),u/.34,.48,19);
 if(training.enabled&&sirkoGuardAlly(z))sirkoGuardProc(0,z,u);
}
if(clip==='death'&&t>.6&&t<2.5){let u=(t-.6)/1.9,f=1-u;fxRing(0,0,.055,.35+u*1.9,.024*f+.008,gold,.45*f);let p=sirkoHammerPoint(viewer.W[viewer.jidx.Hammer]);for(let i=0;i<13;i++){let a=i*2.399,r=.08+u*.6;vfxP([p[0]+r*Math.cos(a),Math.max(.06,p[1]*(1-u)-i*.013),p[2]+r*Math.sin(a)],.045*f+.009,i%2?gold:teal,.55*f);}}
if(clip==='victory'){let f=clamp(t/.28,0,1)*clamp((sirkoDuration()-t)/.38,0,1);sirkoSeal(0,0,1.15,t,f);if(t>.65&&t<1.40){let u=(t-.65)/.75;sirkoCrownBurst(sirkoHammerPoint(viewer.W[viewer.jidx.Hammer]),u,1,96);sirkoArc(0,0,.10,.7+u*1.5,.10*(1-u)+.009,pale,.8*(1-u));}}
sirkoGuardAura(t,z);
}
function foxDuration(){return ({idle:3.2,walk:.94,attack:1.16,cast:5.25,hit:.72,stun:1.8,knock:1.15,jump:1.05,victory:2.6,death:2.45})[clip]||1.2}
function foxDistance(){return training.preset==='auto'?(clip==='cast'?3.0:1.55):training.preset==='near'?1.55:training.preset==='far'?8.5:training.distance}
function foxTiming(){return {start:.72,end:3.22,life:8}}
function foxState(t){const a=foxTiming(),valid=foxDistance()<=6.5;return {valid,hidden:clip==='cast'&&valid&&t>=a.start&&t<a.end,copy:clip==='cast'&&valid&&t>=a.end&&t<a.end+a.life,age:t-a.end}}
function foxPose(t){let P=viewer.pose;for(let i=0;i<P.length;i++){P[i].r=(viewer.J[i].br||[0,0,0]).slice();P[i].t=[0,0,0];P[i].w=0}const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v,K=(...keys)=>KF(t,keys),D=foxDuration(),u=clamp(t/D,0,1),q=2*Math.PI*t/D,s=Math.sin(q);
r('Body',2,1.6*s);r('Head',1,3*Math.sin(q-.6));r('Jaw',0,1.6*(1+Math.sin(q*2)));r('LBrow',2,-3*s);r('RBrow',2,3*s);r('LEar',0,5*Math.sin(q*2+.6));r('REar',0,4*Math.sin(q*2-1.1));for(let [i,n] of ['Tail','Tail2','Tail3','Tail4','TailTip'].entries()){r(n,1,(9+i*3)*Math.sin(q-i*.55));r(n,2,(4+i*2)*Math.cos(q-i*.48));}for(let [i,n] of ['Braid','Braid2','Braid3'].entries()){r(n,2,(5+i*3)*Math.sin(q-i*.5));r(n,0,3*Math.cos(q-i*.45));}for(let n of ['CapeL','CapeR','CapeBack','Apron'])r(n,0,3*Math.sin(q-.6));
if(clip==='walk'){for(let [n,ph] of [['L',0],['R',Math.PI]]){let a=q+ph,sw=Math.max(0,Math.sin(a)),lift=sw*sw; r(n+'UpperLeg',0,29*Math.cos(a)-10*lift);r(n+'LowerLeg',0,-48*lift+4);r(n+'Foot',0,-29*Math.cos(a)+34*lift-4);r(n+'UpperArm',0,-19*Math.cos(a)-8);r(n+'LowerArm',0,-17-9*lift);r(n+'UpperArm',2,n==='L'?-4:4);}r('Body',0,9+2*Math.cos(q*2));r('Body',2,3.8*Math.cos(q));r('Body',1,-7*Math.cos(q));r('Head',0,-8);r('Head',1,5*Math.cos(q));tr('Root',0,.055*Math.cos(q));tr('Root',1,-.035+.045*(1-Math.cos(q*2)));r('CapeBack',0,12);r('Tail',0,-11);}
if(clip==='attack'){let variant=((attackIndex%3)+3)%3,side=star===3&&variant===2?'L':'R',sign=side==='L'?1:-1,other=side==='L'?'R':'L';let w=K([0,0],[.12,.35],[.29,1],[.49,0],[D,0]),hit=K([0,0],[.30,0],[.49,1],[.60,.84],[.78,.23],[D,0]),rec=K([0,0],[.49,0],[.69,1],[D,0]);let thrust=variant===1,high=variant===2;
r('Body',1,sign*((thrust?20:44)*w-(thrust?8:28)*hit));r('Body',0,-13*w+(thrust?19:11)*hit);r('Body',2,sign*(7*w-7*hit));r('Head',1,-sign*18*w+sign*12*hit);r('Head',0,5*w-7*hit);r(side+'UpperArm',0,(high?-118:thrust?-37:28)*w-(thrust?94:high?105:82)*hit);r(side+'UpperArm',2,-sign*((thrust?17:62)*w-(thrust?4:9)*hit));r(side+'LowerArm',0,-(high?48:72)*w-7*hit);r(side+'Hand',1,sign*(high?28:12)*hit);r(side+'Hand',0,-8*w+8*rec);r(other+'UpperArm',0,-28*w+29*hit);r(other+'LowerArm',0,-32*w-12*hit);r(other+'UpperArm',2,sign*12*hit);for(let n of ['L','R']){let lead=n===side;r(n+'UpperLeg',0,13*w+(lead?-24:16)*hit);r(n+'LowerLeg',0,-22*w-(lead?16:21)*hit);r(n+'Foot',0,9*w+(lead?36:5)*hit);r(n+'UpperLeg',2,(n==='L'?-1:1)*5*w);}tr('Root',2,-.12*w+(thrust?.52:.39)*hit);tr('Root',0,sign*(-.08*w+.075*hit));r('Tail',1,-sign*(15*w+31*hit));r('Tail2',1,sign*14*rec);for(let n of ['CapeL','CapeR','CapeBack'])r(n,0,-8*w+23*hit);}
if(clip==='cast'){let w=K([0,0],[.18,.4],[.44,1],[.72,0],[D,0]),h=K([0,0],[.44,0],[.72,1],[1.08,.56],[2.65,.43],[3.02,.92],[3.22,1],[3.65,.28],[4.3,0],[D,0]),pull=K([0,0],[.72,0],[1.05,1],[1.55,.1],[2.85,0],[3.22,.7],[3.8,0],[D,0]);r('Body',0,-13*w+14*h-9*pull);r('Body',1,-24*w+17*h);r('Body',2,5*w-5*h);r('Head',0,-7*w-10*h);r('Head',1,12*w-9*h);r('LUpperArm',0,-60*w-96*h+28*pull);r('LUpperArm',2,-29*w-12*h);r('LLowerArm',0,-73*w-12*h-25*pull);r('LHand',0,-32*h+14*pull);r('LHand',1,-22*w+45*h);r('RUpperArm',0,-28*w+27*h);r('RUpperArm',2,24*w+12*h);r('RLowerArm',0,-50*w-18*h);for(let n of ['L','R']){r(n+'UpperLeg',0,12*w+(n==='L'?-13:9)*h);r(n+'LowerLeg',0,-24*w-12*h);r(n+'Foot',0,12*w+(n==='L'?25:3)*h);}tr('Root',2,-.07*w+.12*h);r('Tail',0,-12*h);r('Tail2',1,18*h*Math.sin(t*5));r('CapeL',0,18*h);r('CapeR',0,19*h);r('CapeBack',0,21*h);r('Jaw',0,5*h);}
if(clip==='hit'||clip==='knock'){let v=K([0,0],[.12,1],[D,0]);r('Body',0,-22*v);r('Head',0,-19*v);r('LEar',0,-25*v);r('REar',0,-25*v);r('RUpperArm',0,34*v);tr('Root',2,-.22*v);}
if(clip==='stun'){r('Body',2,9*Math.sin(q));r('Head',2,-13*Math.sin(q));r('LEar',0,-20);r('REar',0,-20);}
if(clip==='jump'){let a=Math.sin(Math.PI*u);tr('Root',1,.65*a);r('Body',0,10*a);for(let n of ['L','R']){r(n+'UpperLeg',0,25*a);r(n+'LowerLeg',0,-44*a);r(n+'UpperArm',0,-34*a);}}
if(clip==='victory'){let a=Math.sin(Math.PI*u);r('Body',2,7*a);r('Head',0,-13*a);r('RUpperArm',0,-115*a);r('LUpperArm',2,43*a);r('Tail',1,26*a*Math.sin(q*2));r('Jaw',0,9*a);}
if(clip==='death'){let k=K([0,0],[.45,.8],[.9,1],[D,1]),f=K([0,0],[.55,0],[1.7,1],[D,1]);r('Body',0,26*k);r('Root',2,88*f);r('LUpperLeg',0,23*k);r('RUpperLeg',0,-12*k);r('LLowerLeg',0,-49*k);r('RLowerLeg',0,-32*k);tr('Root',1,-.79*f);r('Head',0,17*f);}
// Preserve the tested striking reach while opening the neutral shoulder and elbow chain.
for(const [n,sign] of [['L',1],['R',-1]]){let active=0;if(clip==='attack'){let v=((attackIndex%3)+3)%3,side=star===3&&v===2?'L':'R';active=n===side?K([0,0],[.15,0],[.30,1],[.68,1],[D,0]):0;}else if(clip==='cast'){active=n==='L'?K([0,0],[.20,0],[.44,1],[3.65,1],[4.3,0],[D,0]):0;}r(n+'UpperArm',2,-sign*27*active);r(n+'LowerArm',2,-sign*4*active);r(n+'LowerArm',0,7*active);r(n+'Hand',2,-sign*3*active);r(n+'Blade',2,-sign*5*active);tr(n+'UpperArm',0,-sign*.045*active);if(clip==='idle'){r(n+'UpperArm',0,-5+2*Math.sin(q+(n==='L'?0:1)));r(n+'LowerArm',0,-4);}}
for(let n of ['CapeL','CapeR','CapeBack','Apron']){let j0=viewer.jidx[n];P[j0].r[0]=clamp(P[j0].r[0],-5,6);if(n==='CapeBack')P[j0].r[0]=clamp(P[j0].r[0],-2,3);}for(let n of ['CapeL','CapeR']){let j=viewer.jidx[n];P[j].r=[clamp(P[j].r[0]*.25,-2,2),0,0];}viewer.amb=t;viewer._fk(0);let low=Infinity;for(let p of viewer.model.parts){if(p.st&&(star<p.st[0]||star>p.st[1]))continue;if(clip!=='death'&&!p.j.endsWith('Foot'))continue;const m=viewer.W[viewer.jidx[p.j]],y=vfxPoint(m,...p.c)[1],ext=(Math.abs(m[1])*p.s[0]+Math.abs(m[5])*p.s[1]+Math.abs(m[9])*p.s[2])*.5;low=Math.min(low,y-ext)}if(Number.isFinite(low)&&clip!=='jump'){const sh=.023-low;for(let m of viewer.W)m[13]+=sh;}}
function foxContact(){if(!training.enabled||!['attack','cast'].includes(clip))return null;const z=foxDistance(),ok=z<=(clip==='cast'?6.5:1.9);const result=ok?{type:clip==='cast'?'banish':'hit',time:clip==='cast'?.72:.49,point:[0,1.25,z],preview:true}:null;training.contact=result;return result;}
function foxEvents(t){let e=[],a=foxTiming(),z=foxDistance();if(clip==='cast'&&z<=6.5){if(t>=a.start)e.push({type:'banish',time:a.start,duration:2.5,target:'enemy',untargetable:true,invulnerable:true,disableActions:true,point:[0,1.1,z]});if(t>=a.end)e.push({type:'return_from_astral',time:a.end,target:'enemy',point:[0,1.1,z]},{type:'spawn_illusion',time:a.end,source:'target',team:'caster',duration:8,damageMultiplier:.5,copyAbilities:false,priority:star>=2?'original':'enemy',onDeath:star===3?'disorient':null,point:[1.15,0,z]});}if(clip==='attack'&&t>=.49&&z<=1.9)e.push({type:'hit',time:.49,point:[0,1.25,z]});return e;}
function foxBoxes(z){const st=foxState(clock),a=foxTiming(),base=dummyBoxesBase(z);if(st.hidden)return base.filter(b=>b.base);if(!st.copy)return base;let u=clamp((clock-a.end)/.30,0,1),age=clock-a.end,hit=Math.max(0,Math.sin(age*7)),off=1.25-.18*hit;return base.concat(base.filter(b=>!b.base).map((b,i)=>({...b,hit:false,c:[b.c[0]+off,b.c[1]+(i===3?.045*Math.sin(age*5):0),b.c[2]-.10],s:b.s.map(v=>v*Math.max(.05,u)),col:i===3?'#dd9bff':i===2?'#9c52cb':'#713995'})));}
function foxVFX(){const t=clock,z=foxDistance(),a=foxTiming(),st=foxState(t),vio='#b65cf0',pale='#eed0ff',deep='#6f238d',pink='#f68eea';if(clip==='attack'){const v=((attackIndex%3)+3)%3,side=star===3&&v===2?'L':'R';if(t>.31&&t<.77){let pts=[];for(let i=0;i<13;i++){let tt=Math.max(.29,t-i*.014);foxPose(tt);const m=viewer.W[viewer.jidx[side+'Blade']];pts.push([vfxPoint(m,0,-.77,0),vfxPoint(m,0,-.24,0)])}foxPose(t);for(let i=0;i<pts.length-1;i++){let f=1-i/pts.length,sz=.015+.036*f;fxLine(pts[i][0],pts[i+1][0],sz,i<3?pale:vio,.8*f);if(i%2===0)fxLine(pts[i][0],pts[i][1],.017*f,deep,.42*f);}}if(t>=.49&&t<.79){const hit=foxContact();if(hit){let u=(t-.49)/.30;fxBurst(hit.point,u,22,[pale,vio,pink],24);fxRing(hit.point[0],hit.point[2],.07,.16+.55*u,.035*(1-u),vio,.65);}}}
if(clip==='cast'){
const hand=vfxPoint(viewer.W[viewer.jidx.LHand],0,-.11,.05),target=[0,1.15,z],ink='#190d2c',dark='#35114f',amethyst='#7525b4',edge='#ce72ff',white='#efc7ff';
const sat=x=>clamp(x,0,1);
if(t>.12&&t<a.start){let f=sat((t-.12)/.60);vfxP(hand,.14+.14*f,ink,.25);for(let i=0;i<20;i++){let an=i*2.399+t*9,rr=.08+.21*f;vfxP([hand[0]+rr*Math.cos(an),hand[1]+rr*Math.sin(an),hand[2]+rr*.6*Math.sin(an*2)],.025+.025*f,i%4?amethyst:white,.85);}if(t>.39){let u=sat((t-.39)/.33);for(let i=0;i<24;i++){let k=i/23*u,an=i*.65+t*11,pt=hand.map((v,j)=>v+(target[j]-v)*k);pt[0]+=.09*Math.sin(an)*Math.sin(Math.PI*k);pt[1]+=.14*Math.cos(an)*Math.sin(Math.PI*k);vfxP(pt,.038+.015*Math.sin(i),i%5?dark:edge,.8);}}}
if(st.valid&&t>=a.start-.06&&t<a.end+.30){
let e=t-a.start,left=a.end-t,fade=sat((e+.06)/.13)*sat((left+.3)/.3),p=sat(e/.24),rad=(.60+.12*Math.sin(t*5))*fade,burst=1+.38*Math.exp(-Math.max(0,e)*8);
let cy=1.05+.07*Math.sin(t*3);
for(let k=0;k<11;k++){let v=k/10,y=.25+v*1.72,rr=rad*Math.pow(Math.sin(Math.PI*v),.55);if(rr>.02)vfxP([0,y,z],rr,ink,.16,[rr*1.75,.18,rr*1.45]);}
for(let ring=0;ring<2;ring++){let rr=rad*(ring?1.13:.76),yy=.07+ring*.08;fxRing(0,z,yy,rr,.033*fade,ring?dark:edge,.68);for(let k=0;k<16;k++){let an=k*Math.PI/8+t*(ring?-.8:1.6);if(k%2===0)fxLine([Math.cos(an)*rr,yy,z+Math.sin(an)*rr],[Math.cos(an)*rr*.74,yy,z+Math.sin(an)*rr*.74],.018*fade,edge,.8);}}
for(let strand=0;strand<5;strand++){let phase=strand*2*Math.PI/5;for(let i=0;i<15;i++){let v=i/15,w=(i+1)/15;const pt=u=>{let an=phase+u*5.4-t*3.1,rr=rad*(.32+.76*Math.sin(Math.PI*u));return [rr*Math.cos(an),.12+u*2.02,z+rr*.72*Math.sin(an)]};fxLine(pt(v),pt(w),(.024+.025*Math.sin(Math.PI*v))*fade,strand%2?edge:amethyst,.85);}}
for(let i=0;i<26;i++){let an=i*2.399-t*3,yy=((vfxRand(i+56)+Math.max(e,0)*.63)%1),rr=rad*(.48+.85*(1-yy));vfxP([rr*Math.cos(an),.15+1.86*yy,z+rr*Math.sin(an)*.75],(.025+.045*vfxRand(i+21))*fade,i%5?dark:edge,.7);}
if(e>=0&&e<.38){let u=e/.38;fxBurst(target,u,38,[ink,dark,amethyst,edge],32);fxRing(0,z,.08,.23+1.05*u,.055*(1-u),edge,.9);}}
if(st.copy){let age=t-a.end,u=sat(age/.62),cp=[1.25,1.1,z-.1];if(age<.62){fxBurst(target,u,26,[dark,amethyst,white],30);fxBurst(cp,u,45,[ink,amethyst,edge,white],38);for(let k=0;k<15;k++){let an=k*2.399+age*7,r=(1-u)*.74;fxLine([cp[0]+r*Math.cos(an),.1,z-.1+r*Math.sin(an)],[cp[0]+r*.28*Math.cos(an+.7),1.85*u+.15,z-.1+r*.28*Math.sin(an+.7)],.029*(1-u),edge,.9);}fxRing(0,z,.08,.22+1.1*u,.045*(1-u),edge,.85);fxRing(1.25,z-.1,.09,.18+.78*u,.042*(1-u),white,.85);}
fxRing(1.25,z-.1,.055,.45,.023,'#59d1b3',.8);for(let i=0;i<12;i++){let an=i*2.399+t*2,yy=(vfxRand(i+90)+age*.5)%1;vfxP([1.25+.4*Math.cos(an),.2+yy*1.82,z-.1+.30*Math.sin(an)],.025+.025*(1-yy),i%3?amethyst:white,.78);}if(!training.enabled){for(let b of dummyBoxesBase(z).filter(b=>!b.base)){vfxP([b.c[0]+1.25,b.c[1],b.c[2]-.1],.15,'#7031a4',.5,b.s.map(v=>v*sat(age/.3)));}}if(Math.sin(st.age*7)>.7)fxLine([.95,1.4,z-.1],[.18,1.35,z],.05,edge,.8);}
}
if(clip==='walk'){let f=(t%(foxDuration()/2))/(foxDuration()/2);if(f<.25)fxBurst([0,.05,0],f/.25,8,['#a58766','#d3ac75'],7);}
if(clip==='stun'){for(let i=0;i<5;i++){let an=i*1.257+t*4;vfxP([Math.cos(an)*.40,2.52,Math.sin(an)*.4],.045,vio,.7);}}
if(clip==='death'&&t>.72&&t<1.6)fxBurst([0,.9,0],(t-.72)/.88,5,[vio,deep],21);
}
function frogDuration(){return ({idle:3.2,walk:.90,attack:1.04,cast:2.20,hit:.56,death:2.15,victory:2.8,stun:1.8,knock:1.2,jump:1.08})[clip]||1.2}
function frogDistance(){return training.preset==='auto'?(clip==='cast'?5.4:3.4):training.preset==='near'?2:training.preset==='far'?9.5:training.distance}
function frogTiming(){let z=training.enabled?trainingDistance():clip==='cast'?5.4:3.4,big=clip==='cast',range=big?8:6,release=big?.58:.34,end=big?Math.min(range,z+.75):Math.min(range,z),flight=big?.76:.33,impact=release+flight*clamp((z-.45)/Math.max(.5,end-.45),0,1);return {z,release,impact,range,end,finish:release+flight}}
function frogV2Goal(at,z,end,big){let k=(end-at[2])/Math.max(.35,z-at[2]);return big?[at[0]*(1-k),at[1]+(1.1-at[1])*k,end]:[0,1.1,end]}
function frogV2HitTime(at,z,end,release,finish){return release+(finish-release)*clamp((z-at[2])/Math.max(.35,end-at[2]),0,1)}
function frogV2Path(at,goal,u,arc=0){return at.map((v,i)=>v+(goal[i]-v)*u+(i===1?arc*Math.sin(Math.PI*u):0))}
function frogPose(t){
 const P=viewer.pose;for(const p of P){p.r=[0,0,0];p.t=[0,0,0];p.w=0}
 const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v;
 const K=(...keys)=>KF(t,keys),s=Math.sin(t*4.4),p=clamp(t/frogDuration(),0,1);
 const breath=.5+.5*Math.sin(t*3.4),blink=Math.max(0,1-Math.abs((t%3.1)-1.4)/.085);
 tr('Root',1,.022*s);tr('Throat',2,.045*breath);tr('Throat',1,.018*breath);
 r('Head',1,5*Math.sin(t*1.8));r('Jaw',0,.6+1.4*breath);r('Cloak',0,3*s);r('Staff',2,2*s);
 for(let [n,k] of [['L',1],['R',-1]]){tr('Lid'+n,1,-.18*blink);r(n+'Arm',2,k*5);r(n+'Thigh',2,k*4);r('Leaf'+n,0,5*Math.sin(t*4+k));}
 // Physically distinct anticipation, push-off, tucked flight, reaching and planted recovery.
 if(clip==='walk'||clip==='jump'){
  let u=clip==='walk'?(t%.90)/.90:p,k=(...x)=>KF(u,x);
  let crouch=k([0,.2],[.19,1],[.28,0],[.64,0],[.79,.9],[1,.2]),air=k([0,0],[.22,0],[.37,.68],[.49,1],[.67,.42],[.73,0],[1,0]),kick=k([0,0],[.18,0],[.29,1],[.45,-.5],[.60,-.15],[.77,0],[1,0]),reach=k([0,0],[.32,.2],[.58,1],[.73,.65],[1,0]);
  tr('Root',1,air*(clip==='jump'?1.0:.63)-.15*crouch);tr('Root',2,.09*reach-.05*crouch);r('Body',0,21*crouch-19*kick+12*reach);r('Head',0,-14*crouch+8*kick-12*reach);r('Cloak',0,-34*air+15*crouch);r('Staff',0,24*air-12*crouch);
  for(let n of ['L','R']){r(n+'Thigh',0,24*crouch-58*kick-23*air);r(n+'Shin',0,-21*crouch-42*kick+65*air);r(n+'Foot',0,-24*kick+18*reach);r(n+'Arm',0,-42*reach+25*kick);r(n+'Fore',0,22*air-18*reach)}
 }
 if(clip==='attack'||clip==='cast'){
  let {z,release,impact,range,finish}=frogTiming(),big=clip==='cast',load=K([0,0],[release*.48,.6],[release-.075,1],[release,0],[frogDuration(),0]),snap=K([0,0],[release-.015,0],[release+.07,1],[release+.23,.24],[release+.40,0],[frogDuration(),0]),hold=K([0,0],[release,0],[release+.12,1],[finish,.55],[finish+.18,0],[frogDuration(),0]);
  tr('Root',1,-.085*load+.085*snap);tr('Root',2,-.12*load+.14*snap);tr('Throat',2,(big?.14:.075)*load);tr('Throat',1,.065*load);
  r('Body',0,-19*load+23*snap);r('Body',1,-17*load+13*snap);r('Head',0,-11*load+12*snap);r('RArm',0,42*load-83*snap-20*hold);r('RArm',2,-14*load-8*hold);r('RFore',0,-38*load-22*snap);r('Staff',0,-38*load+32*snap+14*hold);r('Jaw',0,9*load+29*snap);r('LArm',0,15*load-36*snap);r('LFore',0,-20*hold);r('Cloak',0,17*load-26*snap);
  for(let n of ['L','R']){r(n+'Thigh',0,14*load-8*snap);r(n+'Shin',0,-19*load+9*snap)}
  if(big&&star>=2&&z>=2.6&&z<=range){let u=clamp((t-finish-.035)/.52,0,1),h=Math.sin(Math.PI*u),ease=u*u*(3-2*u),land=K([0,0],[finish+.53,0],[finish+.63,1],[finish+.80,0]);tr('Root',2,(z-1.6)*ease);tr('Root',1,1.08*h-.14*land);r('Body',0,25*h+19*land);r('Head',0,-19*h-10*land);r('Cloak',0,-48*h+14*land);for(let n of ['L','R']){r(n+'Thigh',0,-48*h+21*land);r(n+'Shin',0,55*h-28*land);r(n+'Arm',0,-43*h);r(n+'Fore',0,22*h);}}
 }
 if(clip==='hit'||clip==='knock'){let a=K([0,0],[.09,1],[.25,.4],[frogDuration(),0]);tr('Root',2,-.25*a);tr('Root',1,-.09*a);r('Body',0,-27*a);r('Head',0,-21*a);r('RArm',2,-25*a);r('LArm',2,29*a);r('Jaw',0,16*a)}
 if(clip==='stun'){r('Head',2,15*Math.sin(t*7));r('Body',2,9*Math.sin(t*6));r('Staff',2,15*Math.sin(t*7));tr('Root',1,-.09)}
 if(clip==='death'){let recoil=K([0,0],[.18,1],[.42,0],[2.15,0]),kneel=K([0,0],[.35,0],[.82,1],[2.15,1]),fall=K([0,0],[.72,0],[1.45,1],[2.15,1]);r('Body',0,-24*recoil+27*kneel);r('Head',0,-25*recoil+23*fall);r('Root',2,-83*fall);tr('Root',1,-.21*kneel-.25*fall);r('RArm',2,-48*fall);r('Staff',2,52*fall);r('Jaw',0,18*recoil-2*fall);for(let n of ['L','R']){tr('Lid'+n,1,-.18*fall);r(n+'Thigh',0,29*kneel);r(n+'Shin',0,-39*kneel)}}
 if(clip==='victory'){let hop=Math.max(0,Math.sin(t*6.7));tr('Root',1,.43*hop);r('Body',1,18*Math.sin(t*3.6));r('RArm',0,-65*hop);r('LArm',0,-54*hop);r('Jaw',0,23*hop);tr('Throat',2,.11*hop);for(let n of ['L','R']){r(n+'Thigh',0,-28*hop);r(n+'Shin',0,32*hop)}}
 /* frog v22 polish */ r('RArm',2,-32);r('Staff',2,60);if(['idle','walk','victory'].includes(clip)){r('RArm',2,-25);}
 viewer.amb=t;viewer._fk(0);
 let low=Infinity;for(let part of viewer.model.parts){if(part.st&&(star<part.st[0]||star>part.st[1]))continue;if(clip!=='death'&&!part.j.endsWith('Foot'))continue;const m=viewer.W[viewer.jidx[part.j]],y=vfxPoint(m,...part.c)[1],ext=(Math.abs(m[1])*part.s[0]+Math.abs(m[5])*part.s[1]+Math.abs(m[9])*part.s[2])*.5;low=Math.min(low,y-ext)}
 if(Number.isFinite(low)){let sh=Math.max(0,.028-low);for(let m of viewer.W)m[13]+=sh}
}
function frogSocket(t){let P=viewer.pose,W=viewer.W,A=viewer.amb;viewer.pose=viewer._emptyPose();viewer.W=[];frogPose(t);let m=viewer.W[viewer.jidx.Staff],pt=vfxPoint(m,0,1.05,.08);viewer.pose=P;viewer.W=W;viewer.amb=A;return pt}
function frogContact(){if(!training.enabled||!['attack','cast'].includes(clip))return null;let {z,release,finish,end,range}=frogTiming(),at=frogSocket(release);return z<=range?{type:'hit',time:frogV2HitTime(at,z,end,release,finish),point:[0,1.1,z]}:null}
function frogEvents(t){let e=[],h=frogContact(),{z,impact,range,release,end,finish}=frogTiming();if(!['attack','cast'].includes(clip))return e;let big=clip==='cast',at=frogSocket(release),goal=frogV2Goal(at,z,end,big);if(h)impact=h.time;if(t>=release)e.push({type:'projectile_release',time:release,source:'staff',trajectory:big?'linear':'arc',piercing:big,range,from:at,to:goal,flightTime:finish-release});if(h&&t>=h.time){e.push(h);if(!big)e.push({type:'mana_gain_bonus',time:impact,preview:true,source:'croak',rank:star});if(big&&star===3)e.push({type:'silence',time:impact,point:h.point,preview:true})}if(big&&t>=finish){e.push({type:'aoe',time:finish,point:goal,radius:1.65});if(star===3)e.push({type:'mana_restore',time:finish,preview:true,source:'croak',rank:star,firstCastOnly:true});if(h&&star>=2&&z>=2.6&&t>=finish+.555)e.push({type:'land',time:finish+.555,point:[0,.03,z-1.6],distance:1.6,preview:true});if(star===3)e.push({type:'silence_area',time:finish,point:goal,radius:1.65,preview:true})}return e}
function frogOrb(at,rad,t,col){if(rad<.01)return;for(let plane=0;plane<3;plane++){for(let i=0;i<16;i++){let a=i*Math.PI/8+t*(plane===1?1.5:-.9),v=[0,0,0];v[(plane+1)%3]=Math.cos(a)*rad;v[(plane+2)%3]=Math.sin(a)*rad;vfxP(at.map((x,k)=>x+v[k]),rad*.145,i%5===0?'#e7fffa':col,.75)}}vfxP([at[0]-.24*rad,at[1]+.37*rad,at[2]+.32*rad],rad*.28,'#ffffff',1);vfxP(at,rad*.34,'#267ea1',.42);for(let i=0;i<3;i++){let a=t*3+i*2.399;vfxP([at[0]+Math.cos(a)*rad*.53,at[1]+Math.sin(a*1.4)*rad*.52,at[2]+Math.sin(a)*rad*.51],rad*.16,'#a8fff0',.8)}}
function frogVFX(){let c=star===3?'#8edfff':star===2?'#58e9df':'#8de6bd',t=clock,{z,release,impact,range,end,finish}=frogTiming(),big=clip==='cast';
 const staff=()=>vfxPoint(viewer.W[viewer.jidx.Staff],0,1.05,.08);
 if(clip==='idle'||clip==='victory'){let p=staff();frogOrb(p,star===3?.20:star===2?.15:.10,t,c);for(let i=0;i<3;i++){let a=t*1.6+i*2*Math.PI/3;vfxP([p[0]+.28*Math.cos(a),p[1]+.12*Math.sin(a*2),p[2]+.28*Math.sin(a)],.027,c,.6)}if(clip==='victory'){let u=(t%.72)/.72;fxRing(0,0,.045,.28+u*.85,.045*(1-u),c);fxBurst([0,.18,0],u,14,[c,'#c7e68b'],20)}}
 if(clip==='walk'||clip==='jump'){let u=clip==='walk'?(t%.90)/.90:t/frogDuration();if(u>.72){let k=(u-.72)/.28;fxRing(0,0,.045,.22+.56*k,.035*(1-k),'#80bea0');fxBurst([0,.08,0],k,9,[c,'#548c70'],12)}}
 if(clip==='death'){let u=clamp((t-1.05)/1,0,1);fxBurst([0,.55,0],u,34,['#4a8f69','#6ad9ca'],20)}
 if(clip==='hit'){let u=t/.56;if(u<.5)fxRing(0,0,.065,.35+u*.6,.035*(1-u),'#8fbdac')}
 if(!['attack','cast'].includes(clip))return;
 let at=frogSocket(release),goal=frogV2Goal(at,z,end,big),rad=big?(.35+.065*(star-1)):.135;impact=frogV2HitTime(at,z,end,release,finish);
 if(t<release){let pos=staff(),k=clamp(t/release,0,1);frogOrb(pos,rad*(.16+.84*k),t,c);for(let i=0;i<10;i++){let a=t*8+i*2.399,rr=.58*(1-k)+.13;vfxP([pos[0]+Math.cos(a)*rr,pos[1]+Math.sin(a*1.5)*rr,pos[2]+Math.sin(a)*rr],.022+.014*k,i%3?'#78d8ba':'#e2fff4',.85)}if(big){fxRing(0,0,.055,.7+.12*Math.sin(t*12),.025*k,c);fxRing(0,0,.045,.96-.26*k,.022*k,'#7c96d4')}}
 if(t>=release&&t<finish){let u=clamp((t-release)/(finish-release),0,1),pos=k=>frogV2Path(at,goal,k,big?0:.18),p=pos(u);frogOrb(p,rad,t,c);for(let i=1;i<=8;i++){let q=Math.max(0,u-i*.035),v=pos(q),a=t*12+i*.8,w=rad*(1-i/10);if(big){v[0]+=Math.cos(a)*w*.68;v[1]+=Math.sin(a)*w*.68}vfxP(v,Math.max(.016,w*.32),i%3?'#65d6db':'#cffef0',.65);if(i<7)fxLine(v,pos(Math.min(u,q+.023)),Math.max(.010,w*.11),c,.65)}}
 if(z<=range&&t>=impact&&t<impact+.24){let u=(t-impact)/.24;fxBurst([0,1.1,z],u,27,[c,'#ebffff','#318e9d'],big?16:10);if(big)fxRing(0,z,.075,.22+u*.72,.04*(1-u),c)}
 if(t>=finish&&t<finish+.52){let u=(t-finish)/.52;fxBurst(goal,u,33,[c,'#edffff','#318e9d'],big?30:12);fxRing(0,end,.065,.22+u*(big?1.65:.50),.06*(1-u),c);if(big){fxRing(0,end,.075,.1+u*1.27,.032*(1-u),'#d2fff5');for(let i=0;i<8;i++){let a=i*Math.PI/4;let rr=.34+u*1.31;let p=[Math.cos(a)*rr,.09+Math.sin(Math.PI*u)*(.32+.20*(i%3)),end+Math.sin(a)*rr];vfxP(p,.075*(1-u),i%3?c:'#f0ffff',.8)}}if(big&&star===3){for(let i=0;i<8;i++){let a=i*Math.PI/4+t*.6;let x=Math.cos(a)*1.17,k=end+Math.sin(a)*1.17;fxLine([x,.07,k],[x,.55*(1-u),k],.045*(1-u),'#c4a4ff');vfxP([x,.65*(1-u),k],.05*(1-u),'#c4a4ff',.85)}}}
 // Separate blue inward mana effect (distinct from turquoise projectile).
 let mt=big?finish:impact;
 if((!big&&z<=range||big&&star===3)&&t>=mt&&t<mt+.58){let u=(t-mt)/.58,body=vfxPoint(viewer.W[viewer.jidx.Throat],0,0,.1);fxRing(body[0],body[2],.085,.72-.42*u,.042*(1-u),'#529fff');for(let i=0;i<6;i++){let a=i*Math.PI/3+t*4.4,rr=.46*(1-u);vfxP([body[0]+Math.cos(a)*rr,body[1]-.42*(1-u),body[2]+Math.sin(a)*rr],.036,'#71b8ff',.82)}}
 if(big&&star>=2&&z>=2.6&&z<=range){let u=(t-finish-.035)/.52;if(u>=0&&u<=1){let e=u*u*(3-2*u),h=Math.sin(Math.PI*u);for(let i=0;i<7;i++){let q=Math.max(0,u-i*.03),ee=q*q*(3-2*q);vfxP([.12*Math.sin(i*2),.2+1.0*Math.sin(Math.PI*q),(z-1.6)*ee],.05*(1-i*.065),c,.65)}if(u<.2)fxRing(0,0,.055,.28+u*2,.035,c);if(u>.85)fxRing(0,(z-1.6)*e,.055,.32+(u-.85)*3,.04,c)}let l=(t-finish-.555)/.29;if(l>=0&&l<=1){fxRing(0,z-1.6,.04,.3+l*.76,.05*(1-l),c);fxBurst([0,.08,z-1.6],l,64,[c,'#88bd89'],16)}}
}
function craySide(){return (attackIndex||0)%2===0?'L':'R'}
function crayArc(p,r,a0,a1,w,col,tilt=0){for(let i=0;i<18;i++){let a=a0+(a1-a0)*i/18,b=a0+(a1-a0)*(i+1)/18;const f=x=>[p[0]+Math.cos(x)*r,p[1]+Math.sin(x)*r*Math.sin(tilt),p[2]+Math.sin(x)*r*Math.cos(tilt)];fxLine(f(a),f(b),w,col,1)}}
function crayStar(p,r,col,ang){for(let i=0;i<10;i++){let a=ang+i*Math.PI/5,b=ang+(i+1)*Math.PI/5,ra=i%2?r*.42:r,rb=i%2?r:r*.42;fxLine([p[0]+Math.cos(a)*ra,p[1]+Math.sin(a)*ra,p[2]],[p[0]+Math.cos(b)*rb,p[1]+Math.sin(b)*rb,p[2]],.025,col,1)}}
function crayDuration(){return ({idle:3.2,walk:.88,attack:1.04,cast:2.08,hit:.56,death:2.35,victory:2.75,stun:1.65,knock:1.05,jump:1.05})[clip]||1.2}
function crayDistance(){return training.preset==='auto'?2.65:training.preset==='near'?2:training.preset==='far'?9.5:training.distance}
function crayTiming(){let z=training.enabled?trainingDistance():2.65,big=clip==='cast';return {z,big,impact:big?.91:.46,range:3.30,reach:z<=3.30}}
function crayVSub(a,b){return a.map((v,i)=>v-b[i])}
function crayVLen(a){return Math.hypot(...a)}
function crayVNorm(a){let d=crayVLen(a)||1;return a.map(v=>v/d)}
function crayVP(m){return [m[12],m[13],m[14]]}
function crayStep(t,i,k){
 let phase=((t/.88+(i%2)*.5+(k<0?.5:0)+i*.028)%1+1)%1;
 let stance=.66,u=phase<stance?phase/stance:(phase-stance)/(1-stance);
 let e=u*u*(3-2*u),x=phase<stance?.14-.28*e:-.14+.28*e;
 let lift=phase<stance?0:.155*Math.sin(Math.PI*u)**2;
 return {x,lift,planted:phase<stance}
}
function crayFootIK(t,keepPose=false){
 if(clip==='death'||clip==='jump')return;
 let W=viewer.W,idx=viewer.jidx,J=viewer.J,root=crayVP(W[idx.Root]),walk=clip==='walk',ground=.025,sole=.16;
 for(let [n,k] of [['L',1],['R',-1]])for(let i=0;i<4;i++){
  let a=idx['Leg'+n+i],b=idx['Shin'+n+i],f=idx['Foot'+n+i],hip=crayVP(W[a]);
  let l1=crayVLen(J[b].t),l2=crayVLen(J[f].t),g=walk?crayStep(t,i,k):{x:0,lift:0};
  let target=[root[0]+k*[.99,1.10,1.10,1.00][i]+g.x,ground+sole+g.lift,root[2]+[.34,-.13,-.60,-1.07][i]];
  let delta=crayVSub(target,hip),dist=crayVLen(delta),dir=crayVNorm(delta);
  // Fixed Z lanes, outward/upward pole, rigid segment lengths. If the reach limit is approached, pull X/Z toward hip, not Y off the ground.
  let dy=delta[1],max=l1+l2-.008,hor=Math.hypot(delta[0],delta[2]),allowed=Math.sqrt(Math.max(.001,max*max-dy*dy));
  if(hor>allowed){let ratio=allowed/hor;target[0]=hip[0]+delta[0]*ratio;target[2]=hip[2]+delta[2]*ratio;delta=crayVSub(target,hip);dist=crayVLen(delta);dir=crayVNorm(delta);}
  let d=Math.max(.001,Math.min(max,dist)),along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
  let pole=crayVNorm([-k*dir[1],k*dir[0],0]);if(pole[0]*k<0)pole=pole.map(v=>-v);
  let knee=hip.map((v,q)=>v+dir[q]*along+pole[q]*height);
  let q1=mvSwing(crayVNorm(J[b].t),crayVNorm(crayVSub(knee,hip))),q2=mvSwing(crayVNorm(J[f].t),crayVNorm(crayVSub(target,knee)));
  W[a]=mvTRS(hip,q1);W[b]=mvTRS(knee,q2);W[f]=mvTRS(target,[0,0,0,1]);
 }
}
function crayPose(t){
 const P=viewer.pose;for(const p of P){p.r=[0,0,0];p.t=[0,0,0];p.w=0}
 const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v;
 const K=(...keys)=>KF(t,keys),wave=Math.sin(t*4.2),{z,big,impact,reach}=crayTiming(),D=crayDuration();
 let combat=clip==='attack'||clip==='cast',load=0,snap=0,hold=0,reachMove=0,fall=0,stagger=0;
 if(combat){load=big?K([0,0],[.22,.35],[.52,1],[.72,.75],[.91,0],[D,0]):K([0,0],[.20,1],[.33,.75],[.46,0],[D,0]);snap=big?K([0,0],[.65,0],[.83,.8],[.91,1],[1.16,.85],[1.48,0],[D,0]):K([0,0],[.28,0],[.40,.75],[.46,1],[.58,.65],[.80,0],[D,0]);hold=big?K([0,0],[.83,0],[.91,1],[1.26,1],[1.57,0],[D,0]):snap;reachMove=big?K([0,0],[.53,0],[.82,1],[1.32,1],[1.86,0],[D,0]):K([0,0],[.22,0],[.43,1],[.60,1],[.93,0],[D,0]);
 tr('Root',2,(reach?clamp(z-2.04,-.20,1.28):.35)*reachMove-.12*load);tr('Root',1,-.10*load+.06*snap);r('Body',0,-8*load-4*snap);r('Body',1,big?0:(craySide()==='L'?1:-1)*(-12*load+9*snap));}
 if(clip==='death'){fall=K([0,0],[.22,0],[.62,.28],[1.16,.76],[1.7,1],[D,1]);stagger=K([0,0],[.18,1],[.48,.5],[.85,0],[D,0]);tr('Root',1,-.47*fall);tr('Root',2,-.18*stagger);r('Body',2,45*fall+7*stagger);r('Body',0,-12*fall+10*stagger);r('Head',0,24*fall)}
 if(clip==='victory'){let up=K([0,0],[.35,.8],[.65,1],[1.05,.7],[1.42,.4],[1.8,1],[2.12,.5],[D,0]);tr('Root',1,.15*up);r('Body',0,-13*up);r('Body',1,12*Math.sin(t*3.1)*up);}
 if(clip==='hit'||clip==='knock'){let a=K([0,0],[.075,1],[.20,.52],[D,0]);r('Body',0,-17*a);r('Body',2,8*a);tr('Root',2,-(clip==='knock'?.55:.18)*a);tr('Root',1,-.065*a)}
 if(clip==='stun'){r('Head',1,10*Math.sin(t*11));r('Body',2,6*Math.sin(t*9));}
 if(clip==='jump'){let air=K([0,0],[.17,0],[.42,.65],[.63,.65],[.82,0],[D,0]),crouch=K([0,0],[.17,1],[.30,0],[.84,.6],[D,0]);tr('Root',1,air-.13*crouch);r('Body',0,-12*air+10*crouch)} let walking=clip==='walk'||clip==='jump',stride=2*Math.PI*t/.88;
 tr('Body',1,(walking?.028:.014)*wave*(1-fall));r('Head',0,2.4*wave+4*load-5*snap);
 if(walking){r('Body',2,2.5*Math.sin(stride));r('Body',1,2.0*Math.sin(stride));tr('Root',0,.035*Math.sin(stride));}
 for(let [n,k] of [['L',1],['R',-1]]){
 let active=big||craySide()===n,action=combat&&active?1:0;
 r('Antenna'+n,0,7*Math.sin(t*3.1+k)-17*fall+12*load-13*snap);r('Antenna'+n,1,k*(5+5*Math.sin(t*2.7)+9*load));r('Whisker'+n,1,k*6*wave);tr('Eye'+n,1,-.025*Math.max(0,1-Math.abs(t%3.2-1.45)/.09));
 r('Arm'+n,1,k*(2+28*load*action-34*snap*action));r('Arm'+n,0,-3*wave-30*load*action-3*snap*action+24*fall);
 r('Fore'+n,1,k*(-4+12*load*action-11*snap*action));r('Fore'+n,0,3*load*action+8*snap*action);r('Claw'+n,0,-5*load*action+7*snap*action);
 let open=15+3*wave;if(action)open=10+(big?37:30)*load-(big?12:9)*hold;
 if(clip==='victory'){let up=K([0,0],[.5,1],[1.0,.75],[1.55,1],[2.1,.65],[D,0]);r('Arm'+n,0,-48*up);r('Fore'+n,0,-15*up);open=8+up*(20+13*Math.sin(t*10+k))}
 if(fall)open+=22*fall;
 r('Jaw'+n+'A',1,open);r('Jaw'+n+'B',1,-open);
 if(walking){r('Arm'+n,0,5*Math.sin(stride+k));r('Fore'+n,1,k*3*Math.sin(stride));}
 for(let i=0;i<4;i++){let ph=stride+i*Math.PI*.72+(k===1?0:Math.PI),swing=Math.max(0,Math.sin(ph));let swingZ=Math.cos(ph);r('Leg'+n+i,1,k*((walking?26:2.2)*swingZ+18*fall));r('Leg'+n+i,2,k*((walking?16:2)*swing+35*fall));r('Shin'+n+i,2,k*((walking?-22:0)*swing-35*fall));r('Shin'+n+i,0,walking?7*swingZ:0);r('Foot'+n+i,0,walking?-9*swing:0);
 if(combat){r('Leg'+n+i,1,k*(i<2?-10:11)*reachMove);r('Leg'+n+i,2,k*(-5*load+3*snap));}
 if(fall)r('Foot'+n+i,2,k*22*fall);
 }
 }
 for(let i=0;i<5;i++){r('Tail'+i,0,3.8*Math.sin(t*3.1-i*.5)+15*load-7*snap+13*fall);r('Tail'+i,1,(walking?5:2.5)*Math.sin(t*2.3-i*.4))}r('Fan',0,8*wave+14*load);
 if(clip!=='death'&&clip!=='jump'){tr('Root',1,-.15);if(clip==='victory')tr('Root',1,-.10);r('Body',2,clip==='walk'?0:0);}viewer.amb=t;viewer._fk(0);if(clip!=='death'&&clip!=='jump'){crayFootIK(t);return;}
 let low=Infinity;for(let part of viewer.model.parts){if(part.st&&(star<part.st[0]||star>part.st[1]))continue;if(clip!=='death'&&!part.j.startsWith('Foot'))continue;const m=viewer.W[viewer.jidx[part.j]],y=vfxPoint(m,...part.c)[1],ext=(Math.abs(m[1])*part.s[0]+Math.abs(m[5])*part.s[1]+Math.abs(m[9])*part.s[2])*.5;low=Math.min(low,y-ext)}if(Number.isFinite(low)){let sh=clip==='death'?.026-low:Math.max(0,.026-low);for(let m of viewer.W)m[13]+=sh}
}
function crayContact(){
 if(!training.enabled||!['attack','cast'].includes(clip))return null;
 let {z,impact,big,reach}=crayTiming();if(!reach)return null;
 let key=['cray2',star,clip,craySide(),z].join('/');if(training.cache===key)return training.contact;
 let oldP=viewer.pose,oldW=viewer.W,oldA=viewer.amb;let hit=null,boxes=dummyBoxes(z),sides=big?['L','R']:[craySide()];
 const parts=viewer.model.parts.filter(p=>sides.some(n=>p.j.startsWith('Jaw'+n))&&/pincer tooth/.test(p.n)&&(!p.st||(star>=p.st[0]&&star<=p.st[1])));
 viewer.pose=viewer._emptyPose();viewer.W=[];
 try{for(let t=impact-.10;t<=impact+.11;t+=1/90){crayPose(t);for(let p of parts){let m=viewer.W[viewer.jidx[p.j]],pt=vfxPoint(m,...p.c),sz=[0,1,2].map(k=>Math.abs(m[k])*p.s[0]+Math.abs(m[4+k])*p.s[1]+Math.abs(m[8+k])*p.s[2]);if(overlapDummy(pt,sz,boxes)){hit={type:'hit',time:t,point:pt,source:p.j};break}}if(hit)break}}
 finally{viewer.pose=oldP;viewer.W=oldW;viewer.amb=oldA;}
 training.cache=key;training.contact=hit;return hit;
}
function crayEvents(t){let h=crayContact(),e=[];if(!h||t<h.time)return e;let big=clip==='cast',bash=star>=2&&(attackIndex||0)%3===2;e.push(h);if(big||bash)e.push({type:'stun',time:h.time,point:h.point,duration:big?1.5:.65,preview:true});if(star===3){if(big)e.push({type:'aoe',time:h.time,point:h.point,radius:1.2,preview:true});else e.push({type:'armor_reduction',time:h.time,point:h.point,preview:true})}return e}
function crayVFX(){
 let t=clock,{z,impact,big,reach}=crayTiming(),c=star===3?'#7af5dd':'#54c9c4',deep='#217e91',white='#e1fff2',g='#ffd38a';
 if(clip==='idle'&&star===3){for(let n of ['L','R']){let p=vfxPoint(viewer.W[viewer.jidx['Claw'+n]],0,.4,.12);for(let i=0;i<3;i++){let a=t*2.5+i*2.094;vfxP([p[0]+.12*Math.cos(a),p[1]+.045+.08*Math.sin(a),p[2]+.12*Math.sin(a)],.027,c,.7)}}}
 if(clip==='walk'){let u=(t%.44)/.44;for(let n of ['L','R']){let p=vfxPoint(viewer.W[viewer.jidx['Foot'+n+((Math.floor(t/.22)+(n==='L'?0:2))%4)]],0,-.08,0);fxBurst([p[0],.065,p[2]],u,15,['#537e80','#b49a74'],5);crayArc([p[0],.06,p[2]],.06+.20*u,0,Math.PI*2,.021*(1-u),deep)}}
 if(clip==='victory'){let u=(t%.85)/.85;fxRing(0,0,.05,.38+u*.9,.035*(1-u),g);for(let n of ['L','R']){let p=vfxPoint(viewer.W[viewer.jidx['Claw'+n]],0,.15,.4);fxBurst(p,u,12,[g,c],9)}}
 if(clip==='death'){let u=(t-.7)/.8;if(u>0&&u<1)fxBurst([0,.27,0],u,7,['#a95643','#c9a175',deep],18)}
 if(clip==='stun'){for(let i=0;i<3;i++){let a=t*5+i*2.094;crayStar([Math.cos(a)*.37,1.86+.04*Math.sin(a*2),.42+Math.sin(a)*.28],.105,g,a)}}
 if(!['attack','cast'].includes(clip))return;
 let h=training.enabled?crayContact():{point:[0,1.05,z-.3],time:impact},hitTime=h?h.time:impact,p=h?h.point:[0,.9,1.8],u=(t-hitTime)/(big?.82:.48);
 if(big&&t>.24&&t<.84){let v=clamp((t-.24)/.6,0,1);for(let n of ['L','R']){let q=vfxPoint(viewer.W[viewer.jidx['Claw'+n]],0,.1,.36);for(let i=0;i<7;i++){let a=t*8+i*2.399,rr=.42*(1-v)+.12;let o=[q[0]+Math.cos(a)*rr,q[1]+Math.sin(a)*rr*.6,q[2]+Math.sin(a*1.7)*rr];fxLine(o,[q[0]+Math.cos(a+.2)*rr*.65,q[1]+Math.sin(a+.2)*rr*.4,q[2]+.05],.022+.018*v,c,1)}crayArc(q,.24+.12*v,t*4,t*4+Math.PI*1.6,.035,c,1.1)}}
 if(t>=hitTime-.20&&t<hitTime+.10){let v=clamp((t-hitTime+.2)/.3,0,1);for(let n of (big?['L','R']:[craySide()])){let m=viewer.W[viewer.jidx['Claw'+n]],q=vfxPoint(m,0,.06,.47),k=n==='L'?1:-1;for(let j=0;j<3;j++){let off=j*.10;crayArc([q[0]+k*.06,q[1]+off,q[2]-.10],.27+j*.08,k>0?-1.15:-2.2,k>0?1.2:.1,.055*(1-v*.55),j===1?white:c,.9);}}}
 if(h&&u>=0&&u<1){
  let q=1-u;fxBurst(p,u,41,[c,white,g],big?52:26);if(big){for(let i=0;i<12;i++){let a=i*2.399,rr=.35+u*(.65+(i%3)*.22),y=.15+Math.sin(u*Math.PI)*(.55+(i%4)*.20);let q=[Math.cos(a)*rr,y,z+Math.sin(a)*rr];fxLine(q,[q[0]*1.05,q[1]+.20*(1-u),z+(q[2]-z)*1.12],.06*(1-u),i%3?c:white,1);}};
  crayArc([0,.06,z],.18+u*(big?1.60:.7),0,Math.PI*2,.075*q,c);crayArc([0,.075,z],.12+u*(big?1.20:.55),.15,Math.PI*2+.15,.04*q,white);
  if(big){for(let i=0;i<20;i++){let a=i*2.399,rad=.17+u*(.65+(i%5)*.11),yy=.13+Math.sin(u*Math.PI)*(.25+(i%4)*.12);vfxP([Math.cos(a)*rad,yy,z+Math.sin(a)*rad],.075*q,i%3===0?white:deep,.5,[.055*q,.13*q,.055*q]);}if(star===3)crayArc([0,.09,z],.5+u*1.6,0,Math.PI*2,.042*q,g)}
  flash=.18*q;
 }
 if(h&&(big||star>=2&&(attackIndex||0)%3===2)&&t>=hitTime&&t<hitTime+1.25){for(let i=0;i<3;i++){let a=t*5+i*2.094;crayStar([Math.cos(a)*.43,2.34+.055*Math.sin(a*2),z+Math.sin(a)*.42],.105,g,a)}}
 if(h&&star===3&&!big&&u>=0&&u<1){for(let i=0;i<5;i++){let a=i*1.257+u;fxLine([p[0]+Math.cos(a)*.20,p[1]+Math.sin(a)*.20,p[2]-.10],[p[0]+Math.cos(a)*(.25+u*.28),p[1]+Math.sin(a)*(.25+u*.28),p[2]-.10],.035*(1-u),'#ecaa68',1)}}
}
function forgeNativeLoop(){return ['idle','walk','stun'].includes(clip)||(clip==='victory'&&!['mouse','hare','crayfish','goats'].includes(id))}
function forgeBridge(d){return clip==='cast'?.48:clip==='victory'?.34:clip==='attack'?.20:.23}
function forgeEase(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function ivaDuration(){return ({idle:3.2,walk:1.05,attack:1.15,cast:2.50,hit:.65,stun:1.65,knock:1.1,jump:1.1,victory:2.6,death:2.2})[clip]||1.2}
function ivaDistance(){return training.preset==='auto'?(clip==='cast'?5.4:3.9):training.preset==='near'?2.4:training.preset==='far'?8.5:training.distance}
function ivaEase(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function ivaPose(t){
 const P=viewer.pose;for(let i=0;i<P.length;i++){P[i].r=(viewer.J[i].br||[0,0,0]).slice();P[i].t=[0,0,0];P[i].w=0}
 const p=n=>P[viewer.jidx[n]],r=(n,x,y,z)=>{p(n).r=[x,y,z]},tr=(n,x,y,z)=>{p(n).t=[x,y,z]},u=clamp(t/ivaDuration(),0,1),a=2*Math.PI*u,s=Math.sin(a),c=Math.cos(a),e=ivaEase;
 let pitch=5,yaw=65,roll=-15,ox=0,oy=0,oz=0, lean=0,twist=0,tilt=0,boatY=.025*s,boatZ=0,headX=0,headY=0;
 /* IVA_ART_V2 */ if(clip==='idle'){pitch=7+3*s;yaw=65+4*s;roll=-13+2*c;headY=7*Math.sin(a-.3);headX=2*Math.sin(a*2);lean=2*s;twist=2*c;oy=.015*s;boatY=.025*s}
 /* IVA_VFX_V3 */ if(clip==='walk'){let pull=Math.sin(a-.48),lift=Math.cos(a-.48),drive=Math.sin(a-.9),lift2=Math.sin(a*2-.8);yaw=65+28*pull;pitch=12+22*lift+4*lift2;roll=-18+11*pull;ox=.095*pull;oy=.045*lift;oz=.10*pull;lean=10*drive;twist=13*pull;tilt=7*Math.sin(a-1.05);boatY=.035*Math.cos(a*2-.5)+.018*drive;headY=-8*pull;headX=-lean*.4;boatZ=.065*drive}
 if(clip==='attack'){
 const style=((attackIndex%3)+3)%3,side=style===1?-1:1;
 const wind=e(t/.23),strike=e((t-.23)/.20),recover=e((t-.48)/.67),f=1-recover;
 yaw=65+f*(side*(style===2?45:62)*wind-side*(style===2?91:123)*strike);
 pitch=8+f*((style===2?-46:-20)*wind+(style===2?60:34)*strike);
 roll=-13+f*(side*14*wind-side*23*strike);
 lean=f*(-11*wind+18*strike);twist=f*side*(20*wind-34*strike);
 tilt=f*side*(7*wind-10*strike);ox=f*side*.08*(wind-strike);oz=f*.13*strike;
 oy=f*(style===2?.07:.025)*wind;headX=-lean*.42;headY=-twist*.42;
 let kick=Math.sin(Math.PI*e((t-.35)/.48));boatY=.025*s+.065*kick;boatZ=.11*kick;tilt+=side*3*kick;headX-=3*kick;
 }
 if(clip==='cast'){
 let wind=e(t/.44),strike=e((t-.44)/.22),hold=1-e((t-1.83)/.22),reset=e((t-2.03)/.47);
 let recoil=Math.sin(Math.PI*e((t-.57)/.55)),catching=Math.sin(Math.PI*e((t-1.91)/.45));
 yaw=65+62*wind-117*strike+55*reset;pitch=8-35*wind+49*strike-14*reset;
 roll=-13+26*wind-37*strike+11*reset;lean=-15*wind+27*strike-12*reset-10*catching;
 twist=25*wind-39*strike+14*reset;tilt=8*(wind-strike)-6*recoil+5*catching;
 oz=.10*strike*(1-reset);oy=.045*wind*(1-reset);headX=-lean*.45-4*catching;headY=-twist*.6;
 boatZ=-.18*recoil+.08*catching;boatY+=.065*recoil+.035*catching;
 if(star===3){let dash=e((t-1.86)/.39);boatZ-=1.05*dash;boatY+=.15*Math.sin(Math.PI*dash);tilt-=5*Math.sin(Math.PI*dash)}
 }
 if(clip==='hit'||clip==='knock'){let f=Math.sin(Math.PI*u);lean=-22*f;tilt=-12*f;boatZ=-(clip==='knock'?.8:.18)*f;headX=-15*f;yaw+=20*f}
 if(clip==='stun'){headY=12*s;headX=10*c;tilt=7*s;lean=-8+4*c;yaw+=15*s}
 if(clip==='jump'){boatY+=.65*Math.sin(Math.PI*u);lean=-10*s;pitch-=15*s;tilt=6*s}
 if(clip==='victory'){yaw=70+15*s;pitch=-25-25*c;oy=.12+.12*s;headX=-9-6*s;boatY+=.10*(1+c)}
 if(clip==='death'){let f=e(u/.7);tilt=72*f;boatY=-.12*f;lean=28*f;headX=25*f;yaw=80;pitch=30;oy=-.1*f}
 r('Boat',clip==='walk'?5*Math.cos(a-.65):2*s-lean*.17,clip==='walk'?3*Math.sin(a-.9):0,tilt);tr('Root',0,boatY,boatZ);r('Body',lean,twist,0);r('Head',headX,headY,0);r('Scarf',8*Math.sin(a-.65)-lean*.6,twist*.18,9*Math.cos(a-.6)-twist*.55);for(let it=0;it<4;it++){
  let mm=mvTRS([ox,.32+oy,.49+oz],mvQeuler(pitch,yaw,roll));
  for(let side of [-1,1]){
   let target=vfxPoint(mm,0,0,side===1?.24:-.31),sh=[side*.33,.42,0],v=target.map((x,i)=>x-sh[i]),l=Math.hypot(...v);
   if(l>.58){let k=(l-.58)/l*.7;ox-=v[0]*k;oy-=v[1]*k;oz-=v[2]*k}
  }
 }
 r('Oar',pitch,yaw,roll);tr('Oar',ox,oy,oz);
 // Solve each arm against its exact socket on the oar in body-local space.
 const m=mvTRS([ox,.32+oy,.49+oz],mvQeuler(pitch,yaw,roll)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),deg=180/Math.PI;
 for(let side of [-1,1]){let n=side===1?'L':'R',should=[side*.33,.42,0],hand=vfxPoint(m,0,0,side===1?.24:-.31),el=mix(should,hand,.48);el[0]+=side*.12;el[1]-=.12;el[2]-=.015;
 // hands are directly attached to the oar; independently solve upper/forearm orientation.
 let target=vfxPoint(m,0,0,side===1?.24:-.31);
 let release=clip==='cast'?e((t-.66)/.16)*(1-e((t-1.83)/.20)):0;
 let free=[side*(.39+.10*Math.sin(Math.PI*release)),.36+.14*release,.29+.10*release];
 target=mix(target,free,release);
 let delta=sub(target,should),dl=Math.hypot(...delta)||1,axis=delta.map(x=>x/dl),reach=Math.min(dl,.615),upper=.32,lower=.31;
 let along=(upper*upper-lower*lower+reach*reach)/(2*Math.max(.08,reach));along=clamp(along,.02,upper);
 let guide=[side*.8,-.7,-.15],dot=guide.reduce((a,x,i)=>a+x*axis[i],0),perp=guide.map((x,i)=>x-dot*axis[i]),pn=Math.hypot(...perp)||1,bend=Math.sqrt(Math.max(0,upper*upper-along*along));
 el=should.map((v,i)=>v+axis[i]*along+perp[i]/pn*bend);
 r(n+'H',pitch*(1-release)-18*release,yaw*(1-release)+side*30*release,roll*(1-release));tr(n+'H',...target);
 function segment(name,a,b){let d=sub(b,a),len=Math.hypot(...d)||1;let rx=Math.atan2(-d[1],d[2])*deg,ry=Math.asin(clamp(d[0]/len,-1,1))*deg;r(name,rx,ry,0);tr(name,...a)}
 segment(n+'U',should,el);segment(n+'L',el,target);
 }
 let blink=Math.max(0,1-Math.abs((u-.68)/.025),1-Math.abs((u-.24)/.018)*2);if(clip==='idle'||clip==='walk'){tr('EyeL',0,-.020*blink,-.036*blink);tr('EyeR',0,-.020*blink,-.036*blink)}r('BrowL',0,0,-6-lean*.3);r('BrowR',0,0,6+lean*.3);viewer.amb=t;viewer._fk(0);if(clip==='cast'&&t>=.66&&t<=2.03){let a=ivaProjectile(t),f=Math.min(1,(t-.66)/.13,(2.03-t)/.13),old=viewer.W[viewer.jidx.Oar];let at=a.map((v,i)=>old[12+i]+(v-old[12+i])*ivaEase(f));let spin=1080*ivaEase((t-.66)/1.37),rot=mvMul(old,mvTRS([0,0,0],mvQeuler(12*Math.sin(Math.PI*ivaEase(f)),spin,0)));rot[12]=at[0];rot[13]=at[1];rot[14]=at[2];viewer.W[viewer.jidx.Oar]=rot}
}
function ivaProjectile(t){let isQ=clip==='cast',d=Math.min(ivaDistance(),isQ?6.5:5),start=isQ?.66:.43,end=isQ?1.38:.82,back=2.03;let u=clamp((t-start)/(end-start),0,1);if(isQ&&t>end)u=1-clamp((t-end)/(back-end),0,1);let x=isQ?Math.sin(u*Math.PI)*.45:0;return [x,1.05+Math.sin(u*Math.PI)*.22,.75+(d-.75)*u]}
function ivaContact(){if(!training.enabled||!['attack','cast'].includes(clip)||ivaDistance()>(clip==='cast'?6.5:5.0))return null;let t=clip==='cast'?1.38:.82;return {time:t,point:[0,1.1,ivaDistance()],pos:[0,1.1,ivaDistance()],kind:clip==='cast'?'Q':'attack'}}
function ivaWaterDraw(w,h){}
function ivaFX(kind,p,s,col,alpha,scale=null,rot=null){
 if(alpha<.015||s<.008||!p.every(Number.isFinite))return;
 particles.push({p,s,col,em:clamp(alpha,0,1),scale:scale||[s,s,s],rot,waterFX:kind});
}
function ivaVFX(){
 const t=clock,d=ivaDuration(),u=clamp(t/d,0,1),q=clip==='cast',atk=clip==='attack',walk=clip==='walk',dash=q&&star===3&&t>=1.86&&t<2.35;
 const M=viewer.W[viewer.jidx.Boat],B=(x,y,z)=>vfxPoint(M,x,y,z),O=viewer.W[viewer.jidx.Oar],tip=vfxPoint(O,0,.03,1.52);
 const blue='#208ec3',teal='#59c9e2',pale='#c4f4f6',white='#efffff',dark='#16648b',TAU=Math.PI*2;
 let c=B(0,0,0),flow=walk||dash;
 // Low-key contact patch, physical foam at the stern and bow.
 ivaFX('pool',[c[0],.024,c[2]],1,teal,flow?.64:.43,[1.65,.04,3.15]);
 for(let side of [-1,1]){
  for(let i=0;i<5;i++){
   let f=(u*(flow?2:1)+i/5)%1,z=.94-f*(flow?3.1:2.1),x=side*(.29+.40*Math.sin(f*Math.PI)+(flow?.35*f:0)),s=(.12+.10*Math.sin(f*Math.PI))*(flow?1:.7);
   let p=B(x,.02,z);p[1]=.055+.018*Math.sin(f*TAU);
   ivaFX('foam',p,s,white,(flow?.95:.64)*Math.sin(f*Math.PI),[s*1.9,.04,s*3.1]);
   if(flow&&i%2===0)ivaFX('drop',B(x,.12+.17*Math.sin(f*Math.PI),z),s*.39,pale,.8*(1-f),[s*.38,s*.68,s*.38]);
  }
 }
 if(!q&&!atk)return;
 let start=q?.66:.43,end=q?2.03:.82,impact=q?1.38:.82;
 if(t>=start-(q?.32:.17)&&t<start){
  let f=ivaEase((t-start+(q?.32:.17))/(q?.32:.17));
  for(let i=0;i<(q?8:4);i++){let a=t*14+i*2.39996,r=(q?.34:.24)*(1-.55*f),p=[tip[0]+Math.cos(a)*r,tip[1]+Math.sin(a)*r,tip[2]-.08*Math.cos(a)];ivaFX('drop',p,.07, i%3===0?white:teal,.8*f,[.075,.11,.075]);}
  ivaFX('mist',tip,.42,teal,.32*f,[.55,.55,.55]);
 }
 if(t>=start&&t<=end){
  let f=(t-start)/(end-start),dir=q&&t>impact?-1:1,at=ivaProjectile(t),fade=Math.min(1,.4+f*10,(1-f)*12+.15);
  if(q){at=[O[12],O[13],O[14]];}
  else if(t<start+.06){let v=ivaEase((t-start)/.06);at=at.map((x,i)=>tip[i]+(x-tip[i])*v);}
  // Q keeps the actual spinning wooden paddle visible; normal attack is a water bolt.
  if(!q){
    ivaFX('orb',at,.37,blue,fade,[.53,.53,.80]);
    ivaFX('orb',[at[0],at[1]+.09,at[2]+.16],.24,teal,.92*fade,[.37,.35,.47]);
    ivaFX('drop',[at[0]-.10,at[1]+.17,at[2]+.21],.12,pale,fade,[.12,.10,.18]);
  }else{
    for(let i=0;i<7;i++){let a=t*17+i*TAU/7,r=.38+.07*Math.sin(a*3),p=[at[0]+r*Math.cos(a),at[1]+r*Math.sin(a),at[2]+.10*Math.sin(a*2)];ivaFX('drop',p,.10,i%3===0?pale:teal,.80*fade,[.11,.16,.11]);}
  }
  let span=q?.20:.13;
  for(let i=0;i<9;i++){
   let k=(i+.5)/9,pp=ivaProjectile(Math.max(start,t-span*k)),r=(q?.36:.32)*(1-k*.78);
   let aa=t*18-i*.8,off=q?.17: .05;pp=[pp[0]+Math.sin(aa)*off*k,pp[1]+Math.cos(aa)*off*k,pp[2]];
   ivaFX('orb',pp,r,i%3===0?teal:blue,fade*(1-k)*.86,[r*1.1,r*.84,r*(q?2.4:2.8)]);
   if(i%2===0)ivaFX('mist',pp,r*2.3,pale,fade*(1-k)*.25,[r*2.6,r*2.6,r*2.6]);
   let rad=(q?.28:.18)*(1+k);ivaFX('drop',[pp[0]+Math.cos(aa)*rad,pp[1]+Math.sin(aa)*rad*.7,pp[2]-dir*.08],.055,pale,fade*(1-k),[.055,.085,.055]);
  }
 }
 let duration=q?.58:.36;
 if(training.enabled&&ivaDistance()<=(q?6.5:5)&&t>=impact&&t<impact+duration){
  let f=(t-impact)/duration,k=1-f,z=ivaDistance()-.22,at=[0,1.22,z],strength=q?1.35:.82;
  flash=.10*k;
  ivaFX('mist',at,.7,pale,.82*k,[strength*(.75+f),strength*(.85+f*.4),strength*(.75+f)]);
  for(let i=0;i<(q?22:14);i++){let a=i*2.39996,v=.45+(i%5)*.12,rad=(.08+f*v)*strength,y=1.13+strength*(f*(1.9+(i%4)*.24)-f*f*2.2),p=[Math.cos(a)*rad,y,z+Math.sin(a)*rad*.75];let s=(.13+(i%3)*.052)*Math.sqrt(k);ivaFX('drop',p,s,i%4===0?white:i%2===0?teal:blue,.95*k,[s*.85,s*(2.1+f),s*.85],mvSwing([0,1,0],[Math.cos(a)*.56,.82,Math.sin(a)*.56]));}
  for(let i=0;i<5;i++){let a=i*TAU/5,p=[Math.cos(a)*f*.63*strength,1.08+Math.sin(f*Math.PI)*.42*strength,z+Math.sin(a)*f*.48*strength],s= .27*Math.sqrt(k)*strength;ivaFX('orb',p,s,teal,.85*k,[s*.8,s*1.9,s*.9]);}
  let radius=(.28+f*1.3)*strength;ivaFX('ring',[0,.06,z],radius,teal, .85*k,[radius,1,radius]);if(q&&f>.12)ivaFX('ring',[0,.05,z],radius*.63,pale,.48*k,[radius*.63,1,radius*.63]);
 }
 if(dash){let f=clamp((t-1.86)/.49,0,1);for(let i=0;i<6;i++){let x=(i-2.5)*.17,p=B(x,.10+.12*Math.sin(f*Math.PI),1.08+f*1.35);ivaFX('foam',p,.21,white,.78*(1-f),[.27,.05,.49]);}}
}
function forgeRawPose(t){if(id==='masha'){mashaPose(t);return}if(id==='duckhealer'){duckPose(t);return}if(id==='ivasyk'){ivaPose(t);return}if(id==='ramrider'){ramPoseFast(t,typeof document==='undefined');return}if(id==='sirko'){sirkoPose(t);return}if(id==='fox'){foxPose(t);return}if(id==='bull'){bullPose(t);return}if(id==='zmey')poseDragon(t,t);else if(id==='kolobok')koloPose(t);else if(id==='goats')goatsPose(t);else if(id==='crayfish')crayPose(t);else if(id==='frog')frogPose(t);else if(id==='hare')harePose(t);else if(id==='mouse')mousePose(t);else{viewer.time=t;wolfPose(t)}}
function forgeSnapshot(){return viewer.W.map(m=>Array.from(m))}
function forgeInverse(m){let x=m[12],y=m[13],z=m[14];return [m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,-(m[0]*x+m[1]*y+m[2]*z),-(m[4]*x+m[5]*y+m[6]*z),-(m[8]*x+m[9]*y+m[10]*z),1]}
function forgeQuat(m){let a=m[0],b=m[5],c=m[10],q;if(a+b+c>0){let s=2*Math.sqrt(1+a+b+c);q=[(m[6]-m[9])/s,(m[8]-m[2])/s,(m[1]-m[4])/s,s*.25]}else if(a>b&&a>c){let s=2*Math.sqrt(1+a-b-c);q=[s*.25,(m[4]+m[1])/s,(m[8]+m[2])/s,(m[6]-m[9])/s]}else if(b>c){let s=2*Math.sqrt(1+b-a-c);q=[(m[4]+m[1])/s,s*.25,(m[9]+m[6])/s,(m[8]-m[2])/s]}else{let s=2*Math.sqrt(1+c-a-b);q=[(m[8]+m[2])/s,(m[9]+m[6])/s,s*.25,(m[1]-m[4])/s]}let n=Math.hypot(...q)||1;return q.map(x=>x/n)}
function forgeSlerp(a,b,t){let dot=a.reduce((s,x,i)=>s+x*b[i],0);if(dot<0){b=b.map(x=>-x);dot=-dot}dot=Math.min(1,dot);let q;if(dot>.9995)q=a.map((x,i)=>x+(b[i]-x)*t);else{let th=Math.acos(dot),den=Math.sin(th);q=a.map((x,i)=>(x*Math.sin((1-t)*th)+b[i]*Math.sin(t*th))/den)}let n=Math.hypot(...q)||1;return q.map(x=>x/n)}
function forgeBlend(a,b,t){if(t<=0){viewer.W=a.map(x=>x.slice());return}if(t>=1){viewer.W=b.map(x=>x.slice());return}let w=[];for(let i=0;i<viewer.J.length;i++){let p=viewer.J[i].pi,ma=p>=0?mvMul(forgeInverse(a[p]),a[i]):a[i],mb=p>=0?mvMul(forgeInverse(b[p]),b[i]):b[i],q=forgeSlerp(forgeQuat(ma),forgeQuat(mb),t),tr=[12,13,14].map(k=>ma[k]+(mb[k]-ma[k])*t),m=mvTRS(tr,q);w[i]=p>=0?mvMul(w[p],m):m}viewer.W=w;}
function forgeLoopWindow(d){return Math.min(d*.24,clip==='walk'?.14:clip==='stun'?.20:.32)}
function forgeLoopPhase(t,d){let w=forgeLoopWindow(d);return {w,p:w+Math.max(0,Math.min(d,t))*(d-w)/d}}
function forgeSamplePose(t,d,repeat=false){if(forgeNativeLoop()){let {w,p}=forgeLoopPhase(t,d);if(p<d-w){forgeRawPose(p);if(id==='crayfish'&&clip==='walk')crayFootIK(t);return}let u=(p-(d-w))/w;forgeRawPose(p);let a=forgeSnapshot();forgeRawPose(p-(d-w));let b=forgeSnapshot();forgeBlend(a,b,forgeEase(u));if(id==='crayfish')crayFootIK(t);return;}if(repeat&&t>d){forgeRawPose(d);let a=forgeSnapshot(),saved=attackIndex;if(clip==='attack'&&viewer._forgeAutoVariant)attackIndex++;forgeRawPose(0);let b=forgeSnapshot();attackIndex=saved;forgeBlend(a,b,forgeEase((t-d)/forgeBridge(d)));if(id==='crayfish'&&clip!=='jump')crayFootIK(t);return}forgeRawPose(Math.max(0,Math.min(d,t)));}
function forgeScaleParticle(p,k){return {...p,s:p.s*k,scale:(p.scale||[p.s,p.s,p.s]).map(x=>x*k),em:(p.em??1)*k}}
function forgeSampleEffects(dt,t,d,repeat=false){
 let saved=clock;clock=Math.min(d,t);
 if(forgeNativeLoop()){
  let {p,w}=forgeLoopPhase(t,d);clock=p;effects(dt);
  if(p>=d-w){let k=forgeEase((p-(d-w))/w),a=particles.slice(),f=flash;clock=p-(d-w);effects(dt);particles=a.map(p=>forgeScaleParticle(p,1-k)).concat(particles.map(p=>forgeScaleParticle(p,k))).filter(p=>p.s>.003);flash=f*(1-k)+flash*k;}
 }else{
  effects(dt);let gain=repeat&&t>d?0:Math.min(forgeEase(t/.045),forgeEase((d-t)/.10));if(gain<.999){particles=particles.map(p=>forgeScaleParticle(p,gain)).filter(p=>p.s>.003);flash*=gain;}
 }
 clock=saved;
}
function forgeBeginTransition(c){if(!viewer||!viewer.W?.length||viewer._forgeDisplayed!==true)return;let prev=forgeSnapshot(),root=prev[0],moving=root&&Math.abs(root[14])>1.3;viewer._forgeTransition={from:prev,elapsed:0,duration:moving?.42:.15,fx:particles.map(p=>({...p,scale:p.scale?.slice()}))};}
function forgeTransition(dt){let q=viewer._forgeTransition;if(q){q.elapsed+=dt;let k=forgeEase(q.elapsed/q.duration);forgeBlend(q.from,forgeSnapshot(),k);if(k>=1)viewer._forgeTransition=null;}if(id==='crayfish'&&q&&['idle','walk','stun','attack','cast','hit','knock','victory'].includes(clip)&&q.elapsed>=q.duration*.8)crayFootIK(clip==='walk'?clock%clipDuration():clock);viewer._forgeDisplayed=true}
function forgeTransitionFX(){let q=viewer._forgeTransition;if(!q)return;let k=forgeEase(q.elapsed/q.duration);particles=q.fx.map(p=>forgeScaleParticle(p,1-k)).concat(particles.map(p=>forgeScaleParticle(p,k))).filter(p=>p.s>.003);}
function forgeCamera(dt){let t=viewer.target.slice(),d=viewer.dist,c=viewer._forgeCamera;if(!c){viewer._forgeCamera={t,d};return}let k=1-Math.exp(-dt*12);c.t=c.t.map((x,i)=>x+(t[i]-x)*k);c.d+=(d-c.d)*k;viewer.target=c.t.slice();viewer.dist=c.d;}
function goatsDurationBase(){return ({idle:3,walk:1,attack:1.04,cast:2.25,hit:.56,death:1.85,victory:2.8,stun:1.6,knock:1.05,jump:1.12})[clip]||1.2}
function goatsDistance(){return training.preset==='auto'?2.05:training.preset==='near'?2:training.preset==='far'?9.5:training.distance}
function goatsContactBase(){let z=trainingDistance();return training.enabled&&clip==='attack'&&z<=2.7?{type:'hit',time:.48,point:[0,.92,z-.28]}:null}
function goatsEventsBase(t){let e=[],h=goatsContact();if(h&&t>=h.time)e.push(h);if(clip==='cast'){let n=[2,3,4][star-1],v=[3,5,7][star-1];for(let i=0;i<n;i++){let time=.72+i*.13;if(t>=time)e.push({type:'summon',time,unit:'goats',index:i+1,point:[(i%2?1:-1)*1.28,0,-.55-Math.floor(i/2)*1.1],preview:true})}if(t>=.72+(n-1)*.13)e.push({type:'attack_bonus',time:.72+(n-1)*.13,percent:n*[5,7,10][star-1],visible:v,preview:true})}return e}
function goatsPoseBase(t){
 const P=viewer.pose;for(const p of P){p.r=[0,0,0];p.t=[0,0,0];p.w=0}
 const K=(...keys)=>KF(t,keys),D=goatsDuration(),z=training.enabled?trainingDistance():2.05,reach=z<=2.7,active=[3,5,7][star-1];
 for(let i=0;i<7;i++){const pre='G'+i,j=n=>P[viewer.jidx[pre+n]],r=(n,k,v)=>j(n).r[k]+=v,tr=(n,k,v)=>j(n).t[k]+=v,phase=i*.73,cyc=t/D*Math.PI*2;
 let walk=clip==='walk',attack=clip==='attack',cast=clip==='cast',dead=clip==='death',victory=clip==='victory',hit=clip==='hit'||clip==='knock',stun=clip==='stun';
 let swing=walk?Math.sin(cyc+phase):0,bob=walk?.036*(1-Math.cos(2*cyc+phase)):.012*Math.sin(cyc+phase);
 let a=attack?K([0,0],[.25,1],[.48,0],[D,0]):0,b=attack?K([0,0],[.36,0],[.48,1],[.65,.45],[D,0]):0;
 let blow=cast&&i===0?K([0,0],[.35,1],[.60,1],[1.36,1],[1.75,0],[D,0]):0;
 let entry=cast&&i>0?clamp((t-(.65+(i-1)*.13))/.31,0,1):1;
 let fall=dead?K([0,0],[.26+i*.04,.12],[.85+i*.045,.72],[1.5+i*.03,1]):0;
 let recoil=hit?K([0,0],[.11,1],[.3,.35],[D,0]):0;
 let hop=victory?Math.max(0,Math.sin(t*7.2+phase))*.20:clip==='jump'?Math.sin(Math.PI*clamp(t/D,0,1))*.45:0;
 tr('Base',1,hop+.02*b-.40*fall);if(cast&&i>0){tr('Base',1,-.04*(1-entry));tr('Base',2,-.55*(1-entry));tr('Body',1,-.10*(1-entry))}
 if(attack){tr('Base',2,(i===0?(reach?clamp(z-1.6,0,.70):.12):.14+.035*i)*b-.08*a);if(i>0)tr('Base',0,(i%2?1:-1)*.14*b);}
 r('Body',0,8*a-15*b-12*blow-14*recoil+15*fall);r('Body',2,fall*(i%2?72:-72)+3*swing);tr('Body',1,bob);r('Head',0,-4*a+5*b+11*blow+8*fall);r('Head',1,stun?12*Math.sin(t*13+i):3*Math.sin(cyc+phase));r('Tail',0,8*Math.sin(cyc+phase));
 for(let [n,k] of [['L',1],['R',-1]]){r('Ear'+n,2,k*(7*Math.sin(cyc+phase)+14*fall));r('Leg'+n,0,k*27*swing-18*fall);r('Shin'+n,0,Math.max(0,-k*swing)*35+24*fall);r('Foot'+n,0,-k*12*swing);r('Arm'+n,0,-k*22*swing+(n==='R'?-78*a+64*b:0)-48*blow-14*fall);r('Arm'+n,2,-k*(15+10*a+9*fall+(i===2?9:0)));r('Fore'+n,0,(n==='R'?-24*a:0)-55*blow);if(victory)r('Arm'+n,0,-40-32*Math.sin(t*5+phase));if(clip==='stun')r('Arm'+n,2,k*8*Math.sin(t*10+i));}
 r('HandR',0,(i===6?12:72)-22*a+16*b);r('HandL',0,i===1?72:0);r('HandR',2,-8);if(i===1)r('HandL',2,8);if(i===2){r('HandL',1,-18);r('ArmL',0,-24)}if(i===5)r('Head',2,3*Math.sin(cyc+phase));if(i===6)r('Head',2,6*Math.sin(cyc+phase));if(i===0&&blow){r('ArmL',0,-23*blow);r('ForeL',0,-20*blow);r('HandL',0,55*blow)}
 if(i===3&&attack){r('ArmL',0,-42*a);r('ForeL',0,-45*a);r('HandR',1,-15*a)}
 if(i===2&&attack)r('ArmL',0,-45*a+25*b);
 }
 viewer.amb=t;viewer._fk(0);
 // Each visible actor is grounded individually; no floating or shared leg pivots.
 if(!['death','jump','victory','cast'].includes(clip)){for(let i=0;i<active;i++){let low=Infinity;for(let n of ['L','R']){let m=viewer.W[viewer.jidx['G'+i+'Foot'+n]],sc=[1,.94,1.04,.89,.92,.86,.75][i],y=vfxPoint(m,0,-.015*sc,.035*sc)[1],ext=(Math.abs(m[1])*.20+Math.abs(m[5])*.125+Math.abs(m[9])*.23)*sc*.5;low=Math.min(low,y-ext)}if(Number.isFinite(low))P[viewer.jidx['G'+i+'Base']].t[1]-=low;}viewer._fk(0)}
}
function goatsVFXBase(){let t=clock,g='#f5c46a',r='#ba513b',w='#fbe6ae',points=[[0,0],[-1.55,-.58],[1.55,-.58],[-2.15,-1.95],[2.15,-1.95],[-.79,-2.83],[.79,-2.83]];
 if(clip==='cast'){let a=clamp((t-.42)/.92,0,1);if(t>.42&&t<1.38){for(let k=0;k<3;k++){let u=a-k*.15;if(u>0&&u<1)fxRing(0,0,.10,.35+u*3.1,.035,g,1.3)}let p=vfxPoint(viewer.W[viewer.jidx.G0HandL],0,0,.48);fxBurst(p,a,55,[w,g,r],18)}
 for(let i=1;i<[3,5,7][star-1];i++){let u=(t-.65-(i-1)*.13)/.60;if(u>0&&u<1){let [x,z]=points[i];fxRing(x,z,.075,.18+u*.58,.045,g,1.1);fxBurst([x,.32,z],u,17+i,[w,g,'#a78d65'],36);fxBurst([x,.10,z],u,71+i,['#b6a18a','#806b54'],22);fxRing(x,z,.065,.28+u*.88,.06,'#fff0b2',1.25);for(let q=0;q<12;q++){let th=q*Math.PI/6;let rr=.46+.24*u;vfxP([x+Math.cos(th)*rr,.12+Math.sin(u*Math.PI)*.44,z+Math.sin(th)*rr],.045,w,1)}for(let k=0;k<5;k++){let th=k*1.257+u*4;vfxP([x+Math.cos(th)*.38,.30+u*.55,z+Math.sin(th)*.38],.045,w,1)}}}
 }else if(clip==='attack'){let u=(t-.40)/.38;if(u>0&&u<1){let h=goatsContact(),p=h?h.point:vfxPoint(viewer.W[viewer.jidx.G0HandR],0,.62,.03);fxBurst(p,u,41,[w,g,r],17);if(h)fxRing(0,h.point[2],.10,.18+u*.65,.05,g,.8);for(let i=0;i<[3,5,7][star-1];i++){const m=viewer.W[viewer.jidx['G'+i+'HandR']];if(!m)continue;let reach=[.62,.42,.16,.40,.78,.12,-.22][i],p0=vfxPoint(m,0,reach,.05);for(let k=0;k<8;k++){let a=k*.19+u*1.1;vfxP([p0[0]+Math.cos(a)*.35,p0[1]+Math.sin(a)*.19,p0[2]+Math.sin(a)*.28],.036,w,1)}if(i!==3)fxBurst(p0,u,120+i,[g,w,'#c29b67'],9)}}}
 else if(clip==='walk'){let u=(t%.5)/.5;for(let i=0;i<[3,5,7][star-1];i++){let [x,z]=points[i];fxBurst([x,.045,z-.18],u,21+i,['#bca181','#c6ab83'],4)}}
 else if(clip==='victory'){let u=(t%1.1)/1.1;fxRing(0,0,.09,.3+u*1.6,.035,g,.8);fxBurst([0,1.2,0],u,81,[w,g,r],13)}
}
const goatSpawn=[[0,0],[-1.55,-.58],[1.55,-.58],[-2.15,-1.95],[2.15,-1.95],[-.79,-2.83],[.79,-2.83]],goatScale=[1,.94,1.04,.89,.92,.86,.75];
let goatSwarmCache={key:'',value:null};
function goatSwarmOn(){return id==='goats'&&training.enabled&&['cast','attack'].includes(clip)}
function goatSmooth(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function goatsDuration(){return goatSwarmOn()?(clip==='cast'?14:10):goatsDurationBase()}
function goatSwarmState(time){
 let n=[3,5,7][star-1],z=goatsDistance(),d=Math.max(3.2,z),tick=Math.max(0,Math.floor(time*30)),key=[star,clip,d,tick].join('/');
 if(goatSwarmCache.key===key)return goatSwarmCache.value;
 let base=[42,84,200][star-1],hp=[550,1100,2500][star-1],factor=[.33,.36,.4][star-1],bonus=[.06,.08,.10][star-1],maxHp=hp;
 let enemies=[[0,d],[-3.1,d+.3],[3.1,d+.3],[-1.65,d+3.1],[1.65,d+3.1]].map(([x,z],i)=>({i,x,z,hp:base*(i===0?12:7),max:base*(i===0?12:7),hit:-10,dead:-10}));
 let a=goatSpawn.slice(0,n).map(([x,z],i)=>({i,x,z,yaw:0,walk:0,travel:0,target:-1,alive:i===0||clip==='attack',spawn:i===0||clip==='attack'?0:99,death:-10,hp:i===0?hp:hp*[.35,.38,.42][star-1],max:i===0?hp:hp*[.35,.38,.42][star-1],next:.5+i*.09,last:-10,hit:-10,cast:0,impact:null}));
 let events=[],saved=false,revived=false,leader=a[0],aliveCount=()=>a.filter(u=>u.i&&u.alive).length;
 function emit(type,t,u,extra={}){events.push({type,time:t,index:u.i,point:[u.x,.8,u.z],preview:true,...extra})}
 function kill(u,t){if(!u.alive)return;u.alive=false;u.death=t;emit('summon_death',t,u);if(u.i===0)for(let v of a.slice(1))if(v.alive){v.alive=false;v.death=t+.1;emit('summon_death',t,v)}}
 for(let k=1;k<=tick;k++){let t=k/30;
  if(clip==='cast'&&leader.alive){for(let u of a.slice(1))if(u.spawn===99&&t>=.66+(u.i-1)*.12){u.alive=true;u.spawn=t;u.next=t+.45;emit('summon',t,u,{unit:'goats',bonus:aliveCount()*bonus})}}
  if(star===3&&!revived&&t>=8.5&&leader.alive){revived=true;let lost=a.slice(1).filter(u=>!u.alive&&u.death>0).slice(0,2);for(let u of lost){u.alive=true;u.hp=u.max*.6;u.x=leader.x+(u.i%2?-.95:.95);u.z=leader.z-1;u.spawn=t;u.next=t+.65;u.target=-1;emit('revive',t,u)}if(lost.length)emit('recast',t,leader)}
  let occupied=new Map();let live=enemies.filter(e=>e.hp>0);
  for(let u of a){if(!u.alive)continue;let e=enemies[u.target];if(e&&e.hp>0)occupied.set(e.i,(occupied.get(e.i)||0)+1)}
  for(let u of a){if(!u.alive||t-u.spawn<.25)continue;let e=enemies[u.target];if(!e||e.hp<=0){e=live.slice().sort((v,w)=>((occupied.get(v.i)||0)-(occupied.get(w.i)||0))*3.8+Math.hypot(u.x-v.x,u.z-v.z)-Math.hypot(u.x-w.x,u.z-w.z))[0];if(!e){u.walk=0;continue}u.target=e.i;occupied.set(e.i,(occupied.get(e.i)||0)+1);emit('target',t,u,{target:e.i})}
    let dx=e.x-u.x,dz=e.z-u.z,dist=Math.hypot(dx,dz)||.001,range=u.i===3?2.45:u.i===4?1.15:1.04;let aim=Math.atan2(dx,dz)*180/Math.PI,turn=((aim-u.yaw+540)%360)-180;u.yaw+=clamp(turn,-8,8);
    let speed=u.i===0?2.15:2.35+u.i*.055,wait=clip==='cast'&&u.i===0&&t<.8;
    if(dist>range+.04&&!wait){let step=Math.min(speed/30,dist-range);u.x+=dx/dist*step;u.z+=dz/dist*step;u.travel+=step;u.walk=Math.min(1,u.walk+.18)}else {u.walk=Math.max(0,u.walk-.23);if(!wait&&t>=u.next){u.last=t;u.next=t+1.12+(u.i%3)*.10}}
    if(u.impact!==u.last&&u.last>=0&&t>=u.last+.30){u.impact=u.last;if(e.hp>0&&dist<=range+.35){let atk=base*(1+aliveCount()*bonus)*(u.i?factor:1);e.hp=Math.max(0,e.hp-atk);e.hit=t;if(e.hp===0)e.dead=t;emit('hit',t,u,{target:e.i,point:[e.x,1.25,e.z-.36],damage:Math.round(atk*10)/10,bonus:aliveCount()*bonus})}}
  }
  for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){let u=a[i],v=a[j];if(!u.alive||!v.alive)continue;let dx=v.x-u.x,dz=v.z-u.z,L=Math.hypot(dx,dz),min=.95*(goatScale[i]+goatScale[j])*.5;if(L<min){if(L<.001){dx=1;dz=0;L=1}let f=Math.max(0,min-L)*.48;u.x-=dx/L*f;u.z-=dz/L*f;v.x+=dx/L*f;v.z+=dz/L*f;}}
  for(let e of enemies)if(e.hp>0&&k%36===e.i*5){let candidates=a.filter(u=>u.alive&&Math.hypot(u.x-e.x,u.z-e.z)<1.9).sort((u,v)=>Math.hypot(u.x-e.x,u.z-e.z)-Math.hypot(v.x-e.x,v.z-e.z));let u=candidates[0];if(u){u.hp-=hp*(u.i?.13:.075);u.hit=t;emit('enemy_hit',t,u,{target:e.i});if(u.hp<=0){if(!u.i&&star>=2&&!saved&&aliveCount()){saved=true;let v=a.find(v=>v.i&&v.alive);kill(v,t);u.hp=hp*.15;emit('sacrifice',t,u)}else kill(u,t)}}}
  if(!leader.alive)break;
 }
 let count=aliveCount();let value={a,enemies,events,count,bonus:count*bonus,atk:base*(1+count*bonus),factor,max:n-1};
 goatSwarmCache={key,value};return value;
}
function goatVisualState(t){let x=Math.max(0,t)*30,k=Math.floor(x),f=x-k,A=goatSwarmState((k+.00001)/30),B=goatSwarmState((k+1.00001)/30);return {...A,a:A.a.map((u,i)=>{let v=B.a[i];if(!v||u.alive!==v.alive||u.spawn!==v.spawn)return u;let w={...u};for(let p of ["x","z","travel","walk"])w[p]=u[p]+(v[p]-u[p])*f;w.yaw=u.yaw+(((v.yaw-u.yaw+540)%360)-180)*f;return w})}}
function goatsContact(){if(!goatSwarmOn())return goatsContactBase();let ev=goatSwarmState(clock).events.filter(e=>e.type==='hit');return ev[ev.length-1]||null}
function goatsEvents(t){if(goatSwarmOn())return goatSwarmState(t).events;let ev=goatsEventsBase(t).filter(e=>e.type==='hit');if(clip==='cast'){let n=[2,4,6][star-1];for(let i=1;i<=n;i++){let time=.72+(i-1)*.13;if(t>=time)ev.push({type:'summon',time,unit:'goats',index:i,point:[goatSpawn[i][0],0,goatSpawn[i][1]],preview:true})}if(t>=.72+(n-1)*.13)ev.push({type:'attack_bonus',time:.72+(n-1)*.13,percent:n*[6,8,10][star-1],visible:n+1,preview:true})}return ev}
function dummyBoxes(z){if(id==='sirko'&&clip!=='attack'){let boxes=[];for(let [x,zz] of sirkoAllyPositions(z)){let healed=clip==='cast'&&clock>=sirkoHealTime(z)+(x===0?0:.30)&&z<=6.5,protectedAlly=sirkoGuardAlly(zz)&&Math.hypot(x,zz)<=sirkoGuardRadius();for(let b of dummyBoxesBase(zz)){boxes.push({...b,c:[b.c[0]+x,b.c[1],b.c[2]],col:b.base?'#234a43':b.hit?'#538e7c':'#41685f'});}boxes.push({c:[x,2.40,zz],s:[.94,.085,.10],col:'#22352e'},{c:[x-(healed?0:.25),2.40,zz-.025],s:[healed?.89:.39,.055,.10],col:healed?'#78e0ab':'#c6a45c'},{c:[x,2.55,zz],s:[.15,.06,.12],col:protectedAlly?'#8aebce':'#c8d6ba'});}return boxes;}if(id==='fox')return foxBoxes(z);if(!goatSwarmOn())return dummyBoxesBase(z);return goatSwarmState(clock).enemies.filter(e=>e.hp>0||clock-e.dead<.35).flatMap(e=>dummyBoxesBase(e.z).map(b=>({...b,c:[b.c[0]+e.x,b.c[1]-(e.hp<=0?clamp((clock-e.dead)*5,0,1)*1.6:0),b.c[2]],col:clock-e.hit<.11&&!b.base?'#f4cb82':b.col})))}
function goatsPose(t){
 if(!goatSwarmOn()){goatsPoseBase(t);return}
 let st=goatVisualState(t),P=viewer.pose;
 for(let p of P){p.r=[0,0,0];p.t=[0,0,0];p.w=0}
 for(let i=0;i<7;i++){let u=st.a[i],pre='G'+i,j=n=>P[viewer.jidx[pre+n]],r=(n,k,v)=>j(n).r[k]+=v,tr=(n,k,v)=>j(n).t[k]+=v;
  if(!u||(!u.alive&&(u.death<0||t-u.death>.5))){tr('Base',1,-30);continue}
  let death=u.alive?0:goatSmooth((t-u.death)/.46),entry=goatSmooth((t-u.spawn)/.26),p=t-u.last,wind=p>=0&&p<.30?goatSmooth(p/.20)*(1-goatSmooth((p-.20)/.10)):0,strike=p>=.20&&p<.77?goatSmooth((p-.20)/.10)*(1-goatSmooth((p-.38)/.39)):0;
  let call=clip==='cast'&&i===0?Math.sin(Math.PI*clamp(t/.88,0,1)):0,step=Math.sin(u.travel*7.7),gait=u.walk,hit=Math.max(0,1-(t-u.hit)/.2);
  tr('Base',0,u.x-goatSpawn[i][0]);tr('Base',2,u.z-goatSpawn[i][1]);r('Base',1,u.yaw);tr('Base',1,-.38*death-.05*(1-entry));
  tr('Body',1,.025*(1-Math.cos(u.travel*15.4))*gait);r('Body',0,8*gait+12*wind-18*strike-9*hit);r('Body',2,death*(i%2?80:-80));r('Head',0,-5*wind+7*strike-10*call);r('Head',2,Math.sin(t*2.7+i)*3);r('Tail',0,Math.sin(t*7+i)*9);
  for(let [n,k] of [['L',1],['R',-1]]){r('Ear'+n,2,k*(7*Math.sin(t*3+i)+14*death));r('Leg'+n,0,k*27*step*gait);r('Shin'+n,0,Math.max(0,-k*step)*38*gait);r('Foot'+n,0,-k*12*step*gait);r('Arm'+n,0,-k*22*step*gait);r('Arm'+n,2,-k*(18+10*wind+(i===2?9:0)));r('Hand'+n,0,n==='R'?(i===6?12:72):i===1?72:0)}
  if(i===0){r('ArmR',0,-92*wind+42*strike);r('ForeR',0,-34*wind+16*strike);r('Body',1,-18*wind+22*strike);r('HandR',0,-18*wind+18*strike);r('ArmL',0,-76*call);r('ForeL',0,-65*call);r('HandL',0,52*call)}
  if(i===1){r('ArmR',0,-75*wind+52*strike);r('ArmL',0,-36*wind+68*strike);r('Body',1,21*wind-23*strike);r('ForeR',0,-30*wind);r('ForeL',0,-23*wind)}
  if(i===2){r('ArmL',0,-22-18*wind-58*strike);r('Body',0,20*strike);r('ArmR',0,-56*wind+42*strike);r('HandL',1,-20)}
  if(i===3){r('ArmR',0,-64*(wind+strike));r('Body',1,-17*wind);r('ArmL',0,-44*wind+15*strike);r('ForeL',0,-55*wind);r('HandR',1,-18*wind)}
  if(i===4){r('ArmR',0,25*wind-87*strike);r('Body',1,12*wind-18*strike);r('ForeR',0,-45*wind-18*strike);r('Body',0,17*strike)}
  if(i===5){r('ArmR',0,-53*wind+32*strike);r('ArmR',2,14*wind-23*strike);r('Body',1,27*wind-35*strike)}
  if(i===6){r('ArmR',0,-42*wind+29*strike);r('HandR',0,45*wind-36*strike);r('Head',2,-10*wind+8*strike)}
 }
 viewer.amb=t;viewer._fk(0);
 for(let u of st.a){if(!u.alive)continue;let low=Infinity;for(let n of ['L','R']){let m=viewer.W[viewer.jidx['G'+u.i+'Foot'+n]],sc=goatScale[u.i],y=vfxPoint(m,0,-.015*sc,.035*sc)[1],ext=(Math.abs(m[1])*.20+Math.abs(m[5])*.125+Math.abs(m[9])*.23)*sc*.5;low=Math.min(low,y-ext)}if(Number.isFinite(low))P[viewer.jidx['G'+u.i+'Base']].t[1]-=low}viewer._fk(0)
}
function goatWeaponImpact(i,p,a,target){
 let u=clamp(a/.62,0,1),c='#8af7e7',w='#e4fff5',f=1-u;if(u>=1)return;
 if(i===1){for(let j of [-1,1]){for(let k=0;k<8;k++){let q=k/7,th=q*2.7+j*.5;vfxP([p[0]+j*Math.cos(th)*(.25+u*.44),p[1]+Math.sin(th)*.36,p[2]+j*.2],.055*f+.012,j===1?c:w,1)}}}
 if(i===2){fxRing(p[0],p[2],.12,.25+u*.95,.075*f+.012,c,1);for(let k=0;k<5;k++)vfxP([p[0]+(k-2)*.19,p[1]+u*.24,p[2]-.25],.085*f,w,1,[.045,.22*f,.06]);}
 if(i===3){fxBurst(p,u,71,[w,'#8bd6d0','#b9ac8b'],16);fxRing(p[0],p[2],.15,.12+u*.45,.022,c,.65)}
 if(i===4){let from=[p[0]-.75*f,p[1]-.12,p[2]-.75*f],to=[p[0]+.28*f,p[1]+.13,p[2]+.28*f];fxLine(from,to,.09*f+.013,w,1.3);fxBurst(p,u,94,[c,w],9)}
 if(i===5){for(let k=0;k<12;k++){let q=k/11,th=q*Math.PI;vfxP([p[0]+Math.cos(th)*(.4+u*.2),p[1]+Math.sin(th)*.28,p[2]+Math.sin(th)*.35],.045*f+.009,'#b4a1ed',1.1)}}
 if(i===6){for(let k=0;k<3;k++){let q=u-k*.15;if(q>0)fxRing(p[0],p[2],.27+k*.21,.12+q*.85,.033*(1-q)+.009,k%2?w:c,1)}}
}
function goatsVFX(){if(!goatSwarmOn()){goatsVFXBase();return}let t=clock,st=goatVisualState(t),g='#69dfd3',w='#d9fff1',r='#397c83',L=st.a[0];
 if(clip==='cast'&&t>.25&&t<1.5){let u=(t-.25)/1.25;for(let k=0;k<4;k++){let p=u-k*.15;if(p>0&&p<1)fxRing(L.x,L.z,.09,.3+p*2.9,.05,g,1.15)}}
 for(let u of st.a){if(!u.alive)continue;let age=t-u.spawn;if(u.i&&age<.7){fxRing(u.x,u.z,.08,.22+age*1.3,.05,g,1.1);fxBurst([u.x,.24,u.z],age/.7,60+u.i,[w,g,'#9b7955'],24)}
  if(u.i&&L.alive){let f=(Math.sin(t*3+u.i)+1)/2;let from=[L.x,.9,L.z],to=[u.x,.65,u.z];for(let q=1;q<=4;q++){let v=((q/5+t*.35)%1);vfxP(from.map((x,i)=>x+(to[i]-x)*v+(i===1?.15*Math.sin(v*Math.PI):0)),.028+.013*f,g,.65)}}
  if(u.walk>.3){let age=(t+u.i*.11)% .35;fxBurst([u.x,.055,u.z-.1],age/.35,50+u.i,['#a99372','#c5ad84'],3)}
  let a=t-u.last;if(u.i===3&&a>.16&&a<.31&&u.target>=0){let e=st.enemies[u.target],m=viewer.W[viewer.jidx.G3HandR];if(m&&e){let p=vfxPoint(m,0,.4,.05),q=(a-.16)/.15,end=[e.x,1.25,e.z-.36],v=p.map((x,i)=>x+(end[i]-x)*q+(i===1?.28*Math.sin(q*Math.PI):0));vfxP(v,.085,'#c7ae83',.2);fxLine(v,p.map((x,i)=>x+(end[i]-x)*Math.max(0,q-.22)),.028,g,.8)}}if(a>.18&&a<.58){let m=viewer.W[viewer.jidx['G'+u.i+'HandR']];if(m){let p=vfxPoint(m,0,[.62,.42,.16,.40,.78,.12,-.22][u.i],.05);for(let k=0;k<7;k++){let th=k*.20+a*5;vfxP([p[0]+Math.cos(th)*.3,p[1]+Math.sin(th)*.25,p[2]+Math.sin(th)*.3],.035,w,1)}}}
 }
 for(let e of st.enemies){if(e.hp<=0)continue;let f=e.hp/e.max;vfxP([e.x,2.38,e.z],.1,'#362f29',0,[.95,.075,.07]);vfxP([e.x-.475*(1-f),2.39,e.z+.009],.1,'#d46b47',.3,[.95*f,.055,.08])}
 for(let ev of st.events){let age=t-ev.time;if(age<0||age>.7)continue;let p=ev.point;
  if(ev.type==='hit'){let big=ev.index===0;fxBurst(p,age/.6,Math.round(ev.time*30)+ev.index,[w,g,r],big?29:11);if(big){fxRing(p[0],p[2],.1,.18+age*1.85,.065,'#f3bf69',1.2);fxBurst(p,age/.6,123,['#f9d99b','#c99751','#fff2c2'],18)}else goatWeaponImpact(ev.index,p,age,ev.target)}
  if(ev.type==='summon_death'){fxBurst(p,age/.7,81+ev.index,[g,'#9d876b','#c1a17a'],25);fxRing(p[0],p[2],.07,.2+age,.045,'#b97b52',.8);if(ev.index&&L.alive&&age<.32){let f=age/.32,from=[L.x,.9,L.z];for(let k=0;k<5;k++){let q=k/5;if(q<f||q>1-f)continue;let v=from.map((x,j)=>x+(p[j]-x)*q);vfxP(v,.045*(1-f),w,1)}}}
  if(ev.type==='revive'||ev.type==='sacrifice'){fxBurst(p,age/.7,110+ev.index,[w,g],29);fxRing(p[0],p[2],.08,.25+age*1.4,.05,w,1)}
 }
 if(L.alive){for(let i=0;i<st.max;i++){let th=i*.25-Math.PI*.5;vfxP([L.x+(i-(st.max-1)/2)*.14,2.17,L.z],.055,i<st.count?g:'#57453c',i<st.count?1.2:0)}}
}
function frame(now){raf=requestAnimationFrame(frame);if(!viewer)return;let dt=Math.min(.045,(now-(last||now))/1000);last=now;let d=paused?0:dt*speed;if(auto)state.yaw+=dt*24;clock+=d;amb+=d;if(id==='duckhealer')duckRoundTick();if(!paused&&id==='vovkulaka'&&clip==='cast'&&clock>=.06&&clock<.24&&!roarPlayed){roarPlayed=true;playRoar()}let duration=clipDuration(),looping=forgeNativeLoop(),repeat=loop&&clip!=='death'&&!looping,limit=duration+(repeat?forgeBridge(duration):0);if(!looping&&clock>=limit){if(repeat){clock=clock%limit;if(id==='masha')mashaPoisonCleanseAt=Infinity;if(clip==='attack')attackIndex++;roarPlayed=false;spawned=false;particles=[];training.cache='';if(id==='vovkulaka')viewer.setClip(clip)}else if(holdEnd||clip==='death'){clock=duration;paused=true;$('#pause').textContent='Грати'}else{setClip('idle');duration=clipDuration();looping=forgeNativeLoop();repeat=false;limit=duration}}let local=looping?((clock%duration)+duration)%duration:Math.min(clock,limit);viewer._forgeAutoVariant=true;if(id==='duckhealer')duckDisplayForm(local);forgeSamplePose(local,duration,repeat);forgeTransition(d); forgeSampleEffects(d,local,duration,repeat);forgeTransitionFX();syncTimeline();syncTraining();viewer.yaw=state.yaw;viewer.pitch=state.pitch;viewer.zoom=state.zoom;viewer.flash=[flash,flash*.35,0];let canvas=$('#cv'),rect=$('#viewport').getBoundingClientRect();if(rect.width<2||rect.height<2)return;let z=trainingDistance(),fit=training.enabled;viewer.target=id==='duckhealer'?(fit?[0,1.25,z*.42]:[0,star===3?1.25:1.05,0]):id==='ivasyk'?(fit?[0,1.15,z*.43]:[0,1.15,0]):id==='ramrider'?(fit?[0,1.6,z*.43]:[0,1.65,0]):id==='sirko'?(fit?[0,1.38,z*.43]:[0,1.20,0]):id==='fox'?(fit?[clip==='cast'?.28:0,1.25,z*.48]:[0,1.30,0]):id==='bull'?(clip==='cast'?[0,1.22,bullResinTiming().goal*.48]:fit?[0,1.4,z*.32]:[0,1.45,0]):id==='goats'?[0,.95,-.65]:id==='crayfish'?((clip==='cast'||clip==='attack')?[0,.9,(training.enabled?trainingDistance():2.65)*.34]:[0,.95,0]):id==='frog'?((clip==='cast'||clip==='attack')?[0,1.05,(training.enabled?trainingDistance():clip==='cast'?5.4:3.4)*.43]:[0,1.05,0]):id==='hare'?(clip==='cast'?[0,1.55,(fit?z:4.5)*.50+.65]:fit?[0,1.4,z*.4]:[0,1.4,0]):id==='mouse'?(fit?[0,1.25,z*.30]:[0,1.25,0]):id==='kolobok'?(fit?[0,1.65,clip==='cast'?Math.max(2.6,z*.45):z*.42]:[0,1.55,clip==='cast'?Math.max(0,koloPath(clock).z*.44):0]):fit?[0,id==='zmey'?2.1:3.15,z*.40]:id==='zmey'?[0,2.35,.15]:[0,3.6,0];viewer.dist=(id==='masha'?(fit?6.6:5.25):id==='duckhealer'?(fit?(star>=2&&clip==='cast'?9.4:8.2):star===3?6.6:5.7):id==='ivasyk'?7.3:id==='ramrider'?8.1:id==='sirko'?(fit?8.7:6.8):id==='fox'?7.9:id==='bull'?8.1:id==='goats'?(goatSwarmOn()?16.5:10.5):id==='crayfish'?((clip==='cast'||clip==='attack')?(training.enabled&&trainingDistance()>8?13:8.3):6.65):id==='frog'?((clip==='cast'||clip==='attack')?(training.enabled&&trainingDistance()>8?13:10.5):6.5):id==='hare'?(clip==='cast'?11.8:7.8):id==='mouse'?6.9:id==='kolobok'?(clip==='cast'?13:8.6):id==='zmey'?14.8:20.8)*Math.max(1,1.05/(rect.width/rect.height))+(fit?z*.95:0);if(id==='masha')viewer.dist=(fit?6.8+z*.46:5.25)*Math.max(1,.95/(rect.width/rect.height));if(id==='ivasyk')viewer.dist=(fit?7.0+z*.63:5.9)*Math.max(1,.83/(rect.width/rect.height));if(id==='sirko'&&fit)viewer.dist=(clip==='cast'?7.2+z*.65:6.8+z*.48)*Math.max(1,1.10/(rect.width/rect.height));if(id==='bull'&&clip==='cast'){let q=bullResinTiming(),aspect=rect.width/rect.height;viewer.dist=(6.1+q.goal*.50+q.radius*.28)*Math.max(1,1.12/aspect);}if(id==='fox'&&fit){let aspect=rect.width/rect.height;viewer.dist=(6.3+z*.70)*Math.max(1,1.10/aspect);}forgeCamera(dt);let ratio=Math.min(devicePixelRatio||1,id==='ramrider'?(ramMobile()?1:1.25):1.5),w=Math.max(1,Math.round(rect.width*ratio)),h=Math.max(1,Math.round(rect.height*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 if(backend==='three'&&threeView){threeView.draw(w,h);sirkoArtDraw(w,h);ramArtDraw(w,h);ivaWaterDraw(w,h);return}let orig=viewer.props;viewer.props=orig.concat(sceneParticles().map(p=>({mesh:'box',s:p.scale||[p.s,p.s,p.s],mat:fxMat(p),col:mvHex(p.col),em:p.em??1})));viewer.render();viewer.props=orig;sirkoArtDraw(w,h);ramArtDraw(w,h);ivaWaterDraw(w,h);}
function enableThree(){if(!window.THREE||threeView)return;try{let T=window.THREE;let canvas=document.createElement('canvas');canvas.id='threecv';canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none';let renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});let scene=new T.Scene(), camera=new T.PerspectiveCamera(0.62*180/Math.PI,1,.1,100);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;scene.add(new T.HemisphereLight(0xe4edff,0x343038,.75));let sun=new T.DirectionalLight(0xffebd5,2.8);sun.position.set(-6,11,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.5,far:45});sun.shadow.normalBias=.035;sun.shadow.bias=-.0003;scene.add(sun);let rim=new T.DirectionalLight(0xb7d2ff,1.65);rim.position.set(6,5,-7);scene.add(rim);let fill=new T.DirectionalLight(0xf4dcc0,.40);fill.position.set(8,3,7);scene.add(fill);let fireLight=new T.PointLight(0xff9b35,0,7,2);scene.add(fireLight);let root=new T.Group();scene.add(root);let box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,48),mashaOrbGeo=new T.IcosahedronGeometry(.5,2),mashaRingGeo=new T.TorusGeometry(.45,.035,6,40),items=[],floors=[],fx=[],ramBatch=null;const srgb=rgb=>new T.Color().setRGB(rgb[0],rgb[1],rgb[2],T.SRGBColorSpace);const mat=(rgb,em)=>new T.MeshStandardMaterial({color:srgb(rgb),roughness:.92,metalness:0,emissive:srgb(rgb),emissiveIntensity:em?1.05:0});let mesh=(geo,col,em)=>{let o=new T.Mesh(geo,mat(col,em));o.matrixAutoUpdate=false;root.add(o);return o};function put(o,m,s){o.matrix.fromArray(m);o.matrix.scale(new T.Vector3(...s));o.matrixWorldNeedsUpdate=true}
// Pooled native water FX. No full-screen compositing and no fake water sheets.
const waterPool=[],waterGeos={orb:new T.SphereGeometry(.5,12,8),drop:new T.SphereGeometry(.5,8,6),ring:new T.RingGeometry(.84,1,48),foam:new T.PlaneGeometry(1,1),pool:new T.PlaneGeometry(1,1)};
function waterTexture(kind){
 let cv=document.createElement('canvas');cv.width=cv.height=128;let x=cv.getContext('2d'),g=x.createRadialGradient(64,64,5,64,64,62);
 if(kind==='foam'){g.addColorStop(0,'rgba(255,255,255,.92)');g.addColorStop(.38,'rgba(255,255,255,.68)');g.addColorStop(.72,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');}
 else {g.addColorStop(0,'rgba(255,255,255,.65)');g.addColorStop(.42,'rgba(255,255,255,.42)');g.addColorStop(.8,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');}
 x.fillStyle=g;x.fillRect(0,0,128,128);let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex;
}
let foamTex=null,mistTex=null;
function waterObject(kind){
 let o;
 if(kind==='mist'){mistTex??=waterTexture('mist');o=new T.Sprite(new T.SpriteMaterial({map:mistTex,color:0xffffff,transparent:true,depthWrite:false,opacity:1}));}
 else if(kind==='foam'||kind==='pool'){foamTex??=waterTexture('foam');o=new T.Mesh(waterGeos[kind],new T.MeshBasicMaterial({map:foamTex,transparent:true,depthWrite:false,side:T.DoubleSide,color:0xffffff}));o.rotation.x=-Math.PI/2;}
 else if(kind==='ring'){o=new T.Mesh(waterGeos.ring,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,color:0xffffff}));o.rotation.x=-Math.PI/2;}
 else{o=new T.Mesh(waterGeos[kind]||waterGeos.orb,new T.MeshPhysicalMaterial({color:0xffffff,roughness:.18,metalness:.04,clearcoat:1,clearcoatRoughness:.14,emissive:0x0d3345,emissiveIntensity:.35,transparent:true,depthWrite:false,opacity:.9}));}
 o.visible=false;o.frustumCulled=false;root.add(o);return o;
}
function drawIvaWater(){
 for(let e of waterPool)e.o.visible=false;
 if(id!=='ivasyk')return;
 let n={};for(let p of particles){let k=p.waterFX;if(!k||p.em<.015)continue;let i=n[k]||0;n[k]=i+1;let e=waterPool.find(x=>x.kind===k&&x.i===i);
 if(!e){e={kind:k,i,o:waterObject(k)};waterPool.push(e);}
 let o=e.o;o.visible=true;o.position.set(...p.p);o.material.color.set(p.col);o.material.opacity=Math.min(1,p.em);let s=p.scale||[p.s,p.s,p.s];
 if(k==='foam'||k==='pool')o.scale.set(s[0],s[2],1);else if(k==='ring')o.scale.set(s[0],s[2],1);else if(k==='mist')o.scale.set(s[0],s[1],1);else{o.scale.set(...s);o.rotation.set(0,0,0);if(p.rot)o.quaternion.fromArray(p.rot);}
 }
}
function clearRamBatch(){if(!ramBatch)return;for(let o of [ramBatch.solid,ramBatch.outline,ramBatch.glow]){root.remove(o);o.material.dispose();o.dispose?.();}ramBatch=null;}

/* FORGE_SILHOUETTE_V1: screen-space outline of the complete character, not each voxel. */
let silhouetteMask=new T.Scene(),silhouetteBatch=null,silhouetteCapacity=0,silhouetteMatrix=new T.Matrix4(),silhouetteScale=new T.Vector3();
silhouetteMask.background=new T.Color(0x000000);
let silhouetteMat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.DoubleSide});
let silhouetteRT=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});
let silhouettePass=new T.Scene(),silhouetteCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
let silhouetteShader=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{maskTex:{value:silhouetteRT.texture},pixel:{value:new T.Vector2(1,1)},radius:{value:1.55},ink:{value:new T.Color('#253036')},strength:{value:.88}},vertexShader:'varying vec2 vUV; void main(){vUV=uv; gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:'uniform sampler2D maskTex; uniform vec2 pixel; uniform float radius; uniform vec3 ink; uniform float strength; varying vec2 vUV; void main(){float c=texture2D(maskTex,vUV).r; vec2 d=pixel*radius; float n=0.0; n=max(n,texture2D(maskTex,vUV+vec2(d.x,0.0)).r); n=max(n,texture2D(maskTex,vUV-vec2(d.x,0.0)).r); n=max(n,texture2D(maskTex,vUV+vec2(0.0,d.y)).r); n=max(n,texture2D(maskTex,vUV-vec2(0.0,d.y)).r); n=max(n,texture2D(maskTex,vUV+d*0.7071).r); n=max(n,texture2D(maskTex,vUV-d*0.7071).r); n=max(n,texture2D(maskTex,vUV+vec2(d.x,-d.y)*0.7071).r); n=max(n,texture2D(maskTex,vUV+vec2(-d.x,d.y)*0.7071).r); float a=clamp(n-c,0.0,1.0)*strength; gl_FragColor=vec4(ink,a); }'});
let silhouetteQuad=new T.Mesh(new T.PlaneGeometry(2,2),silhouetteShader);silhouetteQuad.frustumCulled=false;silhouettePass.add(silhouetteQuad);
function drawCharacterSilhouette(w,h){if(!viewer.outline||w<2||h<2)return;let parts=viewer.parts,rank=id==='duckhealer'?viewer.star:star;if(parts.length>silhouetteCapacity){if(silhouetteBatch){silhouetteMask.remove(silhouetteBatch);silhouetteBatch.dispose?.()}silhouetteCapacity=Math.max(parts.length,64);silhouetteBatch=new T.InstancedMesh(box,silhouetteMat,silhouetteCapacity);silhouetteBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);silhouetteBatch.frustumCulled=false;silhouetteMask.add(silhouetteBatch)}let count=0;for(let p of parts){if(p.st[0]>rank||rank>p.st[1]||!viewer.W[p.ji])continue;silhouetteMatrix.fromArray(mvMul(viewer.W[p.ji],p.mat)).scale(silhouetteScale.set(...p.s));silhouetteBatch.setMatrixAt(count++,silhouetteMatrix)}silhouetteBatch.count=count;silhouetteBatch.instanceMatrix.needsUpdate=true;
if(silhouetteRT.width!==w||silhouetteRT.height!==h)silhouetteRT.setSize(w,h);silhouetteShader.uniforms.pixel.value.set(1/w,1/h);silhouetteShader.uniforms.radius.value=Math.max(1.15,Math.min(2.4,1.35*(window.devicePixelRatio||1)));let auto=renderer.autoClear,shadow=renderer.shadowMap.enabled;try{renderer.shadowMap.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(silhouetteRT);renderer.clear(true,false,false);renderer.render(silhouetteMask,camera);renderer.setRenderTarget(null);renderer.autoClear=false;renderer.render(silhouettePass,silhouetteCam)}finally{renderer.setRenderTarget(null);renderer.autoClear=auto;renderer.shadowMap.enabled=shadow}}

function makeRamBatch(){
 let n=viewer.parts.length;
 let solid=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0}),n);
 let outline=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0x171c22,side:T.BackSide}),n);
 let glow=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:0xffffff,emissive:0xd9a054,emissiveIntensity:.42,roughness:.80}),n);
 for(let o of [solid,outline,glow]){o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;o.count=0;root.add(o);}
 solid.receiveShadow=!ramMobile();glow.receiveShadow=false;return {solid,outline,glow,m:new T.Matrix4(),v:new T.Vector3(),rank:0};
}
function drawRamBatch(){
 const b=ramBatch;let n=0,g=0,rankChanged=b.rank!==star;
 for(let p of viewer.parts){if(p.st[0]>star||star>p.st[1])continue;
  const o=p.em?b.glow:b.solid,i=p.em?g++:n++;
  b.m.fromArray(mvMul(viewer.W[p.ji],p.mat)).scale(b.v.set(...p.s));o.setMatrixAt(i,b.m);
  if(rankChanged)o.setColorAt(i,srgb(p.col));
  /* no per-part inflated outline */
 }
 b.solid.count=n;b.glow.count=g;b.outline.count=0;b.rank=star;
 for(let o of [b.solid,b.outline,b.glow]){o.instanceMatrix.needsUpdate=true;if(rankChanged&&o.instanceColor)o.instanceColor.needsUpdate=true;}
}
threeView={rebuild(){clearRamBatch();for(let o of [...items,...floors,...fx]){root.remove(o);o.material.dispose();for(let child of o.children)child.material?.dispose()}if(id==='ramrider'){items=[];ramBatch=makeRamBatch();}else items=viewer.parts.map(p=>{
let ghost=id==='goats'&&/^G[1-6]/.test(viewer.J[p.ji].n),rgb=ghost?[p.col[0]*.44+.23,p.col[1]*.55+.38,p.col[2]*.48+.43]:p.col;let o=mesh(box,rgb,ghost?.24:p.em);if(id==='duckhealer'){o.material.emissiveIntensity=Math.min(.38,Math.max(0,Number(p.em)||0)*.46);}if(ghost){o.material.transparent=true;o.material.opacity=.79;}/* silhouette drawn from the character union mask */o.castShadow=(id==='vovkulaka'&&Math.max(...p.s)>.34)||(id==='kolobok'&&Math.max(...p.s)>.15);o.receiveShadow=id!=='zmey';return o});floors=viewer.props.map(p=>{let o=mesh(p.mesh==='cyl'?cyl:box,p.col,p.em);o.receiveShadow=true;return o});fx=[];floors.forEach((o,i)=>put(o,viewer.props[i].mat,viewer.props[i].s))},draw(w,h){if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();let ya=state.yaw*Math.PI/180,pi=state.pitch*Math.PI/180,d=viewer.dist/state.zoom,t=viewer.target;camera.position.set(t[0]+d*Math.cos(pi)*Math.sin(ya),t[1]+d*Math.sin(pi),t[2]+d*Math.cos(pi)*Math.cos(ya));camera.lookAt(...t);if(ramBatch)drawRamBatch();else viewer.parts.forEach((p,i)=>{let o=items[i];let visualStar=id==='duckhealer'?viewer.star:star;o.visible=p.st[0]<=visualStar&&visualStar<=p.st[1];if(o.visible)put(o,mvMul(viewer.W[p.ji],p.mat),p.s)});renderer.shadowMap.enabled=id!=='zmey'&&!(id==='ramrider'&&ramMobile());let sp=sceneParticles(),lightSource=id==='zmey'?particles.find(p=>p.projectile)||particles.find(p=>p.em):id==='masha'?particles.find(p=>p.mashaShape==='orb'&&p.em>.7&&p.mashaAlpha>.9):null;fireLight.intensity=lightSource?(id==='masha'?3.8:18):0;if(lightSource)fireLight.position.set(...lightSource.p);while(fx.length<sp.length)fx.push(mesh(box,[1,.6,.1],1));fx.forEach((o,i)=>{let p=sp[i];o.visible=!!p;if(p){let ms=id==='masha'?p.mashaShape:null,al=ms?Math.max(0,Math.min(1,p.mashaAlpha??1)):1;o.geometry=ms==='orb'?mashaOrbGeo:ms==='ring'?mashaRingGeo:box;let trans=al<.995;if(o.material.transparent!==trans){o.material.transparent=trans;o.material.needsUpdate=true}o.material.opacity=al;o.material.depthWrite=!trans;o.material.color.set(p.col);o.material.emissive.set(p.col);o.material.emissiveIntensity=id==='masha'?Math.max(0,Math.min(.85,Number(p.em)||0)):id==='duckhealer'?Math.min(.65,Math.max(0,Number(p.em)||0)*.48):p.em===0?0:1.2;put(o,fxMat(p),p.scale||[p.s,p.s,p.s])}});drawIvaWater();renderer.toneMappingExposure=id==='duckhealer'?.86:1.1;renderer.render(scene,camera);drawCharacterSilhouette(w,h);if(id==='ramrider')viewer._ramDrawStats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,instanced:!!ramBatch}}};threeView.rebuild();$('#cv').style.visibility='hidden';$('#viewport').insertBefore(canvas,$('.overlay'));attachCamera(canvas);backend='three';$('#rendererLabel').textContent='Three.js · WebGL'}catch(e){console.warn('Three.js adapter unavailable',e);threeView=null;backend='webgl'}}
function attachCamera(canvas){let points=new Map(),oldDist=0;canvas.addEventListener('pointerdown',e=>{if(e.cancelable)e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch(_){};points.set(e.pointerId,[e.clientX,e.clientY]);auto=false;$('#auto').classList.remove('active')});canvas.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;if(e.cancelable)e.preventDefault();let prev=points.get(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===1){state.yaw+=(e.clientX-prev[0])*.45;state.pitch=clamp(state.pitch+(e.clientY-prev[1])*.35,-30,75)}else if(points.size===2){let [a,b]=[...points.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1]);if(oldDist)state.zoom=clamp(state.zoom*dist/oldDist,.5,2.6);oldDist=dist}});let end=e=>{points.delete(e.pointerId);oldDist=0};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);for(const t of ['touchstart','touchmove'])canvas.addEventListener(t,e=>{if(e.cancelable)e.preventDefault()},{passive:false});canvas.addEventListener('wheel',e=>{e.preventDefault();state.zoom=clamp(state.zoom*Math.exp(-e.deltaY*.001),.5,2.6)},{passive:false})}
const KOLO_D={idle:3,walk:.85,attack:1.04,cast:2.9,hit:.5,stun:1.8,knock:1.15,jump:1.05,victory:2.4,death:1.7};
const KOLO_T={launch:.40,bounce:1.58,stop:2.53};
function koloDuration(){return clip==='cast'&&star===1?2.02:KOLO_D[clip]}
function koloPath(t){let a=clamp((t-.40)/1.18,0,1),b=clamp((t-1.58)/.95,0,1),d=7.1*(a*a*(2-a));if(star===1||t<1.58)return {x:0,z:d,yaw:0,dist:d};return{x:-3.35*b,z:7.1-4.9*b,yaw:-145,dist:7.1+Math.hypot(3.35,4.9)*b}}
function koloPose(t){
 let P=viewer.pose;for(let p of P){p.r=[0,0,0];p.t=[0,0,0];p.w=0}
 const j=n=>P[viewer.jidx[n]],r=(n,i,v)=>j(n).r[i]+=v,tr=(n,i,v)=>j(n).t[i]+=v;
 let D=koloDuration(),p=clamp(t/D,0,1),T=t,body=j('Body'),root=j('Root'),alive=clip==='death'?1-p:1;
 let sway=Math.sin(T*3.1);tr('Root',1,.035*Math.sin(T*3.4)*alive);r('Body',2,2*sway*alive);r('ScarfTail',0,8*Math.sin(T*4));r('Bag',2,5*Math.sin(T*3.2));r('Hat',2,star===3?-.40*sway:-1.5*sway);for(let i=0;i<8;i++)j('CrownFacet'+i).r[1]=i*45;
 let blink=false;
 for(let side of ['L','R']){let k=side==='L'?-1:1;r(side+'UpperArm',2,k*9);r(side+'UpperArm',0,5*Math.sin(T*3.6+k));}
 r('Sword',1,-18);r('Sword',0,-7);r('Shield',1,12);
 let tucked=false;
 if(clip==='walk'){let q=T/.85*Math.PI*2;for(let [n,sg] of [['L',-1],['R',1]]){let w=Math.sin(q)*sg;r(n+'UpperLeg',0,34*w);r(n+'LowerLeg',0,28*Math.max(0,-w));r(n+'Foot',0,-15*w);r(n+'UpperArm',0,-24*w);}tr('Root',1,.13*Math.abs(Math.sin(q)));r('Body',2,6*Math.sin(q));r('Body',0,8);r('ScarfTail',0,-19+9*Math.sin(q));}
 if(clip==='attack'){
  let wind=KF(t,[[0,0],[.20,1],[.31,0],[1.04,0]]),drive=KF(t,[[0,0],[.22,0],[.32,1],[.67,.88],[.80,.1],[1.04,0]]),jab=0;
  for(let center of [.34,.48,.62])jab+=Math.max(0,1-Math.abs(t-center)/.067);
  tr('Root',2,-.22*wind+.99*drive+.15*jab);tr('Root',1,-.12*wind+.06*drive);r('Body',0,-12*wind+10*drive);r('Body',1,13*wind-9*drive);
  r('RUpperArm',0,20*wind-40*drive-12*jab);r('RUpperArm',1,28*wind-27*drive);r('RUpperArm',2,-13*drive);r('RLowerArm',0,26*wind-24*drive);r('Sword',1,24*wind-12*drive);r('Sword',0,20*wind+12*drive);r('LUpperArm',0,27*drive);r('LUpperLeg',0,-25*drive);r('RUpperLeg',0,20*drive);r('LFoot',0,13*drive);r('LUpperLeg',2,-8*drive);
 }
 if(clip==='cast'){
  const prep=KF(t,[[0,0],[.25,1],[.40,0],[3,0]]),rollEnd=star===1?1.58:2.53,rec=sst(rollEnd,rollEnd+.31,t),path=koloPath(t),roll=t>=.40&&t<rollEnd;
  tr('Root',0,path.x);tr('Root',2,path.z-.19*prep);tr('Root',1,-.27*prep-.32*(1-rec)*Number(t>=.40));
  r('Root',1,path.yaw*(1-rec*.35));r('Body',0,roll?(path.dist/1.17)*180/Math.PI:0);r('Body',2,roll?4*Math.sin(t*18):8*prep);tucked=roll;
  for(let n of ['L','R']){r(n+'UpperArm',0,-38*prep);r(n+'UpperLeg',0,-35*prep);r(n+'LowerLeg',0,45*prep);}
  if(t>=rollEnd){let k=1-rec;r('Body',0,26*k*Math.sin(k*Math.PI));tr('Root',1,-.12*k);r('ScarfTail',0,-35*k)}
 }
 if(clip==='hit'){let k=KF(p,[[0,0],[.18,1],[1,0]]);tr('Root',2,-.27*k);r('Body',0,-22*k);r('Body',2,-9*k);tr('Mouth',1,-.04*k);}
 if(clip==='stun'){r('Body',2,12*Math.sin(T*7));r('Body',1,8*Math.sin(T*5));r('LUpperArm',0,20);r('RUpperArm',0,20);}
 if(clip==='knock'){let k=KF(p,[[0,0],[.22,1],[.75,.85],[1,0]]);tr('Root',2,-1.25*k);tr('Root',1,.65*Math.sin(Math.PI*p));r('Body',0,-40*k);}
 if(clip==='jump'||clip==='victory'){let k=clip==='jump'?Math.sin(Math.PI*p):Math.abs(Math.sin(T*3.4));tr('Root',1,.75*k);r('LUpperArm',2,-45*k);r('RUpperArm',2,45*k);r('Body',2,9*k);r('ScarfTail',0,-32*k);}
 if(clip==='death'){let k=sst(.15,.83,p);tr('Root',1,-.35*k);tr('Root',2,-.46*k);r('Body',2,82*k);r('RUpperArm',0,-35*k);r('LUpperArm',0,25*k);}
 // During the roll, protruding gear and limbs fold into the spherical silhouette.
 const hide=/^(L|R)(UpperArm|LowerArm|Hand|UpperLeg|LowerLeg|Foot|Eye|Pupil|Brow)$|^(Sword|Shield|Hat|Bag|ScarfTail|Nose|Mouth)$/;
 
// Face direction and expressions are driven by animation state, never random independent eyes.
 let eyes='open',mouth='neutral',brow=5,browY=0,gaze=0;
 const blinkPhase=t%3.0;
 if(clip==='idle'){gaze=.028*KF(blinkPhase,[[0,0],[.65,0],[.83,1],[1.35,1],[1.55,0],[3,0]]);if(blinkPhase>=2.12&&blinkPhase<=2.25)eyes='shut';}
 if(clip==='walk'){brow=7;gaze=0;}
 if(clip==='attack'){let focus=KF(t,[[0,0],[.16,1],[.70,1],[.97,0]]);brow=5+16*focus;browY=-.047*focus;eyes=focus>.48?'focus':'open';mouth=focus>.48?'fight':'neutral';}
 if(clip==='cast'){let focus=KF(t,[[0,0],[.15,1],[.40,1],[koloDuration()-.30,.7],[koloDuration(),0]]);eyes=focus>.45?'focus':'open';mouth=focus>.45?'fight':'neutral';brow=5+17*focus;browY=-.045*focus;}
 if(clip==='hit'||clip==='knock'){let k=KF(p,[[0,0],[.12,1],[.45,1],[.85,0],[1,0]]);eyes=k>.7?'shut':k>.24?'wide':'open';mouth=k>.25?'hurt':'neutral';brow=5-14*k;browY=.045*k;}
 if(clip==='stun'){eyes='shut';mouth='sad';brow=-12;browY=.04;}
 if(clip==='jump'){eyes='wide';mouth='happy';brow=3;browY=.035;}
 if(clip==='victory'){eyes=Math.sin(t*3.4)>.32?'joy':'open';mouth='happy';brow=-5;browY=.045;}
 if(clip==='death'){eyes=p>.28?'shut':'focus';mouth='sad';brow=-9;browY=-.02;}
 for(let n of ['L','R']){let sign=n==='L'?-1:1;j(n+'Eye').r[1]=sign*13;j(n+'Brow').r[1]=sign*13;j(n+'Brow').r[2]=sign*brow;j(n+'Brow').t[1]=browY;j(n+'Pupil').t[0]=gaze;}
 viewer.parts.forEach((v,i)=>{let src=MODELS.kolobok.parts[i],n=src.n,show=true;if(n.startsWith('face-eye-'))show=n.startsWith('face-eye-'+eyes+'-');if(n.startsWith('face-mouth-'))show=n.startsWith('face-mouth-'+mouth+'-');if(tucked&&(hide.test(src.j)||src.j.startsWith('CrownFacet')))show=false;v.st=show?src.st:[4,4];});
 viewer.faceExpression={eyes,mouth};
 viewer._fk(0);
}
function koloBlade(){let m=viewer.W[viewer.jidx.Sword];return [vfxPoint(m,0,0,.28),vfxPoint(m,0,0,star===1?1.72:star===2?1.90:2.03)];}
function koloVFX(){if(clip==='attack'){
  for(let n=0;n<3;n++){let center=[.34,.48,.62][n],a=clock-center;if(a<-.045||a>.13)continue;let [base,tip]=koloBlade(),u=clamp((a+.045)/.175,0,1),c=star===3?'#ffe5a0':'#e6f4ec';fxLine(base,tip,.045*(1-u)+.018,c);for(let i=0;i<7;i++){let f=i/6,pt=base.map((v,k)=>v+(tip[k]-v)*f);fxLine([pt[0]+.12*u,pt[1]+.05,pt[2]-.5*u],pt,.038*(1-u)+.014,i%2?c:'#c58b4b');}}
 }else if(clip==='cast'){let end=star===1?1.58:2.53;if(clock<.40){let u=clamp(clock/.40,0,1);fxRing(0,0,.055,1.6-.4*u,.03,'#d9aa62',.2);return}
  if(clock>end+.26)return;let cur=koloPath(clock);for(let i=1;i<=13;i++){let age=i*.037,old=koloPath(Math.max(.40,clock-age)),v=1-i/15;if(clock-age<.40||clock-age>end)continue;let a=i*2.4;vfxP([old.x+Math.cos(a)*.56,.12+v*.45,old.z+Math.sin(a)*.37],.085*v+.035,i%3?'#b87a3d':'#f3ca78',i%3?0:1);if(i<9)fxLine([old.x+.88,.20,old.z],[old.x+.90,.20,old.z-.46*v],.04*v+.012,'#e1b06d',.5);}
  if(clock<=end){for(let i=0;i<12;i++){let a=i*Math.PI/6+clock*12,b=a+.29;let yaw=cur.yaw*Math.PI/180;let loc=q=>[cur.x+Math.sin(yaw)*Math.sin(q)*1.28+Math.cos(yaw)*.12,1.24+Math.cos(q)*1.28,cur.z+Math.cos(yaw)*Math.sin(q)*1.28];fxLine(loc(a),loc(b),.045,star===3?'#ffe6a1':'#d99b52',.8);}
  if(star===3)fxRing(cur.x,cur.z,.07,1.40,.045,'#ffdc87');}
  if(star>1&&clock>=1.58&&clock<1.91){fxBurst([0,.6,7.1],(clock-1.58)/.33,77,['#f6c780','#e5a152','#e7d2ab'],24);fxRing(0,7.1,.045,.4+(clock-1.58)*3,.045,'#e3b46c');}
 }}
function koloContact(){
 if(!training.enabled||!['attack','cast'].includes(clip))return null;
 const z=trainingDistance(),key=[id,star,clip,attackIndex,z].join('/');
 if(training.cache===key)return training.contact;
 training.cache=key;training.contact=null;training.contacts=[];
 let P=viewer.pose,W=viewer.W,st=viewer.parts.map(p=>p.st);viewer.pose=viewer._emptyPose();viewer.W=[];
 let boxes=dummyBoxes(z),D=koloDuration(),hit=null;
 for(let t=0;t<=D;t+=1/90){
  if(clip==='cast'){if(t<.40||t>(star===1?1.58:2.53))continue;let p=koloPath(t);let point=[p.x,1.22,p.z];if(overlapDummy(point,[2.10,2.1,2.1],boxes)){hit={time:t,point:[p.x,1.6,z-.36]};break}}
  else {if(![.34,.48,.62].some(a=>Math.abs(t-a)<.065))continue;koloPose(t);let [a,b]=koloBlade();for(let i=0;i<=10;i++){let p=a.map((v,j)=>v+(b[j]-v)*i/10);if(overlapDummy(p,[.23,.23,.23],boxes)){hit={time:t,point:p};break}}if(hit)break}
 }
 viewer.pose=P;viewer.W=W;viewer.parts.forEach((v,i)=>v.st=st[i]);training.contact=hit;return hit;
}
function duckRoundReset(){if(!viewer)return;viewer._duckRound={girl:false,transforming:false};viewer.star=star===3?4:star;viewer._forgeTransition=null;}
function duckFormAt(t){if(star!==3)return false;const r=viewer._duckRound;if(!r)return true;return r.transforming&&clip==='cast'?t>=.54:r.girl}
function duckStartClip(c){if(id!=='duckhealer'||!viewer)return;let r=viewer._duckRound;if(!r){duckRoundReset();r=viewer._duckRound}if(r.transforming&&clip==='cast'&&clock>=.54)r.girl=true;r.transforming=star===3&&c==='cast'&&!r.girl;}
function duckRoundTick(){if(id!=='duckhealer'||!viewer||star!==3)return;let r=viewer._duckRound;if(!r)return;if(r.transforming&&clip==='cast'&&clock>=.54)r.girl=true;if(r.transforming&&clip==='cast'&&clock>=duckDuration())r.transforming=false;}
function duckDisplayForm(t){if(id!=='duckhealer'||!viewer)return;viewer.star=star===3?(duckFormAt(t)?3:4):star;if(typeof document!=='undefined'){let e=document.getElementById('duckRoundStatus');if(e){e.hidden=star!==3;e.textContent=duckFormAt(t)?'Форма: дівчина · до кінця раунду':'Форма: качечка · перетворення через Q';}let b=document.getElementById('duckRoundReset');if(b)b.hidden=star!==3;}}
function duckTransformPose(t){let rr=viewer._duckRound;if(star!==3||!rr?.transforming||clip!=='cast'||t>=.76)return;
 let sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},g=t>=.54,k=g?(.27+.73*sm((t-.54)/.22)):(1-.77*sm((t-.27)/.27)),lift=g?.18*(1-sm((t-.54)/.22)):.22*sm(t/.43);
 // Scale both rig groups about their ground plane; only one is visible.
 let root=g?'Girl':'Duck',selected=new Set([root]);for(let j of viewer.J)if(selected.has(j.p))selected.add(j.n);
 for(let j of viewer.J){if(!selected.has(j.n))continue;let i=viewer.jidx[j.n],m=Array.from(viewer.W[i]);for(let a of [0,1,2,4,5,6,8,9,10])m[a]*=k;m[12]*=k;m[13]=m[13]*k+lift;m[14]*=k;viewer.W[i]=m;}
}
function duckGreenAura(x,z,t,r,weight=1){
 const tau=Math.PI*2,leaf='#64ed37',emerald='#22b950',lime='#b5ff69',core='#e7ffd1';
 const w=weight;if(w<.02)return;
 for(let i=0;i<32;i++){let a=tau*i/32,b=tau*(i+1)/32,rad=r*(1+.018*Math.sin(t*5+a*3));fxLine([x+Math.cos(a)*rad,.052,z+Math.sin(a)*rad],[x+Math.cos(b)*rad,.052,z+Math.sin(b)*rad],.021*w,i%4===0?lime:emerald,.85);}
 for(let i=0;i<16;i++){let a=t*.95+i*tau/16,rad=r*.81,arc=.13+.05*Math.sin(t*3+i);fxLine([x+Math.cos(a)*rad,.078,z+Math.sin(a)*rad],[x+Math.cos(a+arc)*rad,.078,z+Math.sin(a+arc)*rad],.026*w,leaf,.8);}
 for(let i=0;i<10;i++){let f=((t*.58+i/10)%1+1)%1,a=i*2.399+t*.8,rad=r*(.75+.17*f),s=.044*Math.sin(Math.PI*f)*w;if(s>.008)vfxP([x+Math.cos(a)*rad,.07+f*.79,z+Math.sin(a)*rad],s,i%3===0?core:leaf,.95,[s*.7,s*2.1,s*.7]);}
}
function duckTransformVFX(t){let rr=viewer._duckRound;if(star!==3||!rr?.transforming||clip!=='cast'||t>.99)return;
 let sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},f=clamp(t/.99,0,1),env=sm(t/.12)*(1-sm((t-.71)/.28)),peak=Math.exp(-Math.pow((t-.54)/.135,2));
 if(env<.015)return;
 duckGreenAura(0,0,t,.8+.48*peak,env);
 for(let k=0;k<3;k++){let pts=[],n=22;for(let i=0;i<=n;i++){let u=i/n,a=u*Math.PI*2.1+k*2.094-t*10,rad=(.66+.16*Math.sin(u*Math.PI))*(1-.44*peak),y=.11+u*(1.55+1.15*peak);pts.push([Math.cos(a)*rad,y,Math.sin(a)*rad]);}for(let i=1;i<pts.length;i++)fxLine(pts[i-1],pts[i],(.025+.025*peak)*env,k===1?'#b8ff6c':'#47e75f',1);}
 for(let i=0;i<26;i++){let a=i*2.399+t*7,u=((i/26+t*.92)%1),rad=.24+.62*Math.sin(Math.PI*u),y=.14+u*2.5,s=(.025+.055*peak)*env;vfxP([Math.cos(a)*rad,y,Math.sin(a)*rad],s,i%3?'#8cff65':'#efffca',1,[s*.75,s*2,s*.75]);}
 if(peak>.15){for(let i=0;i<18;i++){let a=i*Math.PI/9,r=.16+.62*(1-peak),y=1.03+.29*Math.sin(a),s=.07*peak;fxLine([Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(a)*(r+.17),y+.21,Math.sin(a)*(r+.17)],s*.53,i%2?'#bfff83':'#f2ffdc',1.25);}}
}
function duckDuration(){return ({idle:3.2,walk:1.08,attack:1.1,cast:2.65,hit:.56,stun:1.8,knock:1.0,jump:1.1,victory:2.8,death:2.0})[clip]||1.2}
function duckDistance(){return training.preset==='auto'?3.6:training.preset==='near'?2.4:training.preset==='far'?8.5:training.distance}
function duckPose(t){let P=viewer.pose;for(let i=0;i<P.length;i++){P[i].r=(viewer.J[i].br||[0,0,0]).slice();P[i].t=[0,0,0];P[i].w=0}let p=n=>P[viewer.jidx[n]],r=(n,x,y,z)=>p(n).r=[x,y,z],tr=(n,x,y,z)=>p(n).t=[x,y,z],u=clamp(t/duckDuration(),0,1),a=u*Math.PI*2,s=Math.sin(a),c=Math.cos(a),e=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},bell=Math.sin(Math.PI*u),wind=e(u/.25)*(1-e((u-.35)/.5)),cast=e(u/.25)*(1-e((u-.72)/.28)),girl=duckFormAt(t);
let bob=.018*s,lean=0,roll=0,neck=3*s,wing=4+3*s,arm=0,jaw=2,dy=0,dz=0,fall=0;
if(clip==='walk'){bob=.035*Math.cos(a*2);lean=8;roll=5*s;neck=-5*s;wing=10+5*s;for(const [k,f] of [['L',0],['R',Math.PI]]){let w=Math.sin(a+f),lift=Math.max(0,Math.cos(a+f));tr('DLeg'+k,0,lift*(k==='L'?.065:.115),w*.15);r('DLeg'+k,w*13,0,0);r('DFoot'+k,-w*13,0,0);r('GLeg'+k,22*w,0,0);r('GShin'+k,16*lift,0,0);r('GFoot'+k,-10*w,0,0);r('GArm'+k,-18*w,0,k==='L'?12:-12)}}
if(clip==='attack'){let v=attackIndex%3;lean=-13*wind+23*Math.sin(Math.PI*e((u-.26)/.64));neck=-16*wind+30*Math.sin(Math.PI*e((u-.28)/.55));wing=25*wind;jaw=25*wind;arm=wind*(v===0?55:v===1?80:38);roll=(v===1?-1:1)*8*wind;dz=.09*wind}
if(clip==='cast'){wing=65*cast;neck=-20*cast;jaw=16*cast;arm=78*cast;bob=.055*cast;lean=-7*cast;roll=3*s*cast}
if(clip==='hit'){lean=-28*bell;roll=12*bell;wing=28*bell;arm=22*bell;neck=-15*bell}
if(clip==='stun'){roll=6*s;neck=10*c;wing=9+9*s}
if(clip==='knock'){lean=-35*bell;dy=.25*bell;dz=-.45*bell;wing=40*bell}
if(clip==='jump'){dy=.49*Math.pow(bell,1.2);wing=44*bell;arm=30*bell;lean=6*bell}
if(clip==='victory'){wing=30+20*s;arm=38+18*s;dy=.13*Math.pow(Math.max(0,s),2);jaw=8+8*s;neck=-8*s}
if(clip==='death'){fall=e((u-.15)/.68);lean=-10*fall;wing=22*fall;jaw=12*fall;arm=38*fall;}
tr('Root',0,dy,dz);r('Duck',lean,0,roll);tr('Duck',0,bob-.44*fall,0);r('DHead',neck,4*s,0);r('DJaw',jaw,0,0);r('DTail',-6*s,0,5*s);
for(const [k,sign] of [['L',1],['R',-1]]){r('DWing'+k,0,sign*wing*.35,sign*wing);r('GMantle'+k,8*s-10*cast,0,sign*(10+wing*.14));}
r('Girl',lean*.4,roll*.5,roll*.5);tr('Girl',0,bob-.8*fall,0);r('GHead',neck*.45,3*s,0);r('GHair',4*s,0,-3*s);r('GBack',-7*s-8*cast,0,0);r('GSkirt',3*s,0,2*s);
if(clip!=='walk'){r('GArmL',-arm*.6,0,12+arm*.55);r('GArmR',-arm*.85,0,-18-arm*.24)}r('GForeL',-20-arm*.3,0,0);r('GForeR',-50+arm*.2,0,0);r('GHandR',10,0,0);
if(fall){r('Duck',0,0,-76*fall);r('Girl',0,0,-80*fall);tr('Girl',0,-.86*fall,0)}
let blink=clip==='idle'||clip==='walk'?Math.max(0,1-Math.abs(u-.68)/.024):0;for(let k of ['L','R']){tr('DEye'+k,0,-.02*blink,-.12*blink);tr('GEye'+k,0,-.02*blink,-.105*blink)}
duckPoseV5(t,r,tr,girl);viewer.amb=t;viewer._fk(0);if(girl){let i=viewer.jidx.GStaff,M=viewer.W[i],p=[M[12],M[13],M[14]],tilt=clip==='death'?76*fall:clip==='attack'?-36*wind:clip==='cast'?-15*cast:clip==='walk'?8*s:3*s;viewer.W[i]=(clip==='attack'||clip==='cast')?duckStaffV5(t,p):mvTRS(p,mvQeuler(tilt,0,clip==='death'?-72*fall:clip==='cast'?-8*cast:4));}
duckTransformPose(t);
}
function duckContact(){if(!training.enabled||!['attack','cast'].includes(clip)||duckDistance()>5.5)return null;return {time:clip==='cast'?1.46:.82,point:[0,1.22,duckDistance()],pos:[0,1.22,duckDistance()],kind:clip==='cast'?'Q':'attack'}}
function duckAttackPhaseV7(t){const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};return {w:sm(t/.25),k:sm((t-.25)/.17),follow:sm((t-.42)/.10),rec:sm((t-.55)/.49)}}
function duckAttackPoseV7(t,r,tr,girl){
 const {w,k,follow,rec}=duckAttackPhaseV7(t),h=1-rec,v=((attackIndex%3)+3)%3,side=attackIndex%2?'R':'L',sg=side==='L'?1:-1,other=side==='L'?'R':'L';
 const sweep=[54,69,44][v],lift=[38,54,24][v];
 r('DWing'+side,(-14*w+(v===1?34:18)*k+10*follow)*h,sg*(sweep*w-(sweep+26)*k-12*follow)*h,sg*(lift*w-(lift-22)*k-12*follow)*h);
 r('DWing'+other,(-6*w+9*k)*h,-sg*(9*w-4*k)*h,-sg*(14*w-6*k)*h);
 r('Duck',(-12*w+20*k+3*follow)*h,sg*(-14*w+20*k)*h,sg*(-9*w+13*k)*h);
 tr('Duck',sg*(-.04*w+.04*k)*h,(-.045*w+.065*k)*h,.065*k*h);
 r('DHead',(-5*w+6*k)*h,-sg*(9*w-7*k)*h,sg*3*w*h);r('DJaw',0,0,0);r('DTail',(-9*w+17*k)*h,sg*11*k*h,-sg*8*w*h);
 if(girl){
  const high=v===1, low=v===2;
  r('Girl',(-8*w+(low?18:11)*k)*h,(-18*w+31*k)*h,(-8*w+9*k)*h);
  tr('Girl',(-.045*w+.03*k)*h,(-.035*w+.025*k)*h,(low?.13:.085)*k*h);
  r('GArmR',(-12*w-(high?32:low?6:15)*w-(low?48:65)*k)*h,(-24*w+(low?35:28)*k)*h,-18-(high?48:low?22:34)*w*h+13*k*h);
  r('GForeR',-35-32*w*h+47*k*h,0,(high?-14:-7)*w*h);
  r('GHandR',10-19*k*h,0,4*w*h);
  r('GArmL',(-28*w-18*k)*h,0,12+(high?50:30)*w*h-9*k*h);r('GForeL',-25-24*w*h+14*k*h,0,0);
  r('GHead',(-6*w+9*k)*h,(14*w-19*k)*h,0);
  r('GHair',(8*w-15*k-7*follow)*h,0,8*w*h);r('GBack',(-18*k+5*follow)*h,0,0);r('GSkirt',(-5*k+2*follow)*h,0,-6*w*h);
  r('GMantleL',(-9*w+15*k)*h,0,10+19*w*h-7*k*h);r('GMantleR',(-12*w+19*k)*h,0,-10-23*w*h+9*k*h);
 }
}
function duckAttackStaffV7(t,p){const {w,k,follow,rec}=duckAttackPhaseV7(t),h=1-rec,v=((attackIndex%3)+3)%3;return mvTRS(p,mvQeuler(([-24,-39,-12][v]*w+[66,78,49][v]*k+7*follow)*h,(-22*w+34*k)*h,4+([30,44,19][v]*w-15*k)*h))}
function duckFeatherV8(p,d,size,fade=1,heal=false){
 if(fade<.05)return;
 d=vfxNorm(d);
 let horizontal=vfxNorm([d[2],0,-d[0]]);if(Math.hypot(...horizontal)<.1)horizontal=[1,0,0];
 let side=vfxNorm([horizontal[0]*.78,.63,horizontal[2]*.78]);
 let normal=vfxNorm([d[1]*side[2]-d[2]*side[1],d[2]*side[0]-d[0]*side[2],d[0]*side[1]-d[1]*side[0]]);
 side=vfxNorm([normal[1]*d[2]-normal[2]*d[1],normal[2]*d[0]-normal[0]*d[2],normal[0]*d[1]-normal[1]*d[0]]);
 const outline=heal?'#165c30':'#6d351c',main=heal?'#69d94b':'#e9a43c',light=heal?'#b9ed75':'#f6cf79',shade=heal?'#329c38':'#bb6b27',shaft=heal?'#d8f6a4':'#e6c187';
 const q=(f,w=0,n=0)=>p.map((x,j)=>x+d[j]*size*f+side[j]*size*w+normal[j]*size*n);
 const widths=[.09,.17,.24,.28,.29,.26,.23,.18,.12,.055];
 for(let i=0;i<widths.length;i++){
  let f=-.35+i*.10,w=widths[i],asym=.84;
  fxLine(q(f,-w*asym),q(f+.035,w),size*.087,outline,0);
  for(let n of [-.045,.045])fxLine(q(f,-w*asym+.035,n),q(f+.035,w-.034,n),size*.070,i%3===0?shade:main,.16);
  fxLine(q(f,.02,.079),q(f+.022,w-.035,.079),size*.043,light,.12);
 }
 fxLine(q(-.64),q(.57),size*.064,outline,0);
 fxLine(q(-.61,0,.087),q(.54,0,.087),size*.027,shaft,.16);
 fxLine(q(-.61,0,-.087),q(.54,0,-.087),size*.027,shaft,.16);
}
function duckAttackFXV8(t,g,z,side){
 const release=.42,end=.82,sg=side==='L'?1:-1,v=((attackIndex%3)+3)%3,valid=!training.enabled||z<=5.5,dest=[0,1.22,valid?z:5.5],amber='#d57525',gold='#efaf39',dark='#703920',light='#f7d27b',now=duckSocketV5(side,t);
 const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},norm=v=>vfxNorm(v);
 function line(a,b,w,c,em=.2){if(w>=.008)fxLine(a,b,w,c,em)}
 function dot(p,s,c){if(s>.008)vfxP(p,s,c,.24,[s*.75,s*1.1,s*.75]);}
 function ribbon(pts,w,c,fade=1,em=.24){for(let j=1;j<pts.length;j++)line(pts[j-1],pts[j],w*(.35+.65*j/pts.length)*fade,c,em)}
 if(t>=.22&&t<release){let f=sm((t-.22)/.20),d=norm([g?-.55:sg*.9,.12,.38]);if(f>.12)duckFeatherV8(now,d,.42+.34*f,f);}
 if(t>=.30&&t<.53){let f=sm((t-.30)/.09)*(1-sm((t-.45)/.08)),pts=[];for(let i=0;i<=6;i++)pts.push(duckSampleSocketV5(Math.max(.26,Math.min(.46,t-.105+i*.0175)),side));ribbon(pts,.063,amber,f,.12);}
 if(t>=release&&t<=end){
  let a=duckSampleSocketV5(release,side),f=(t-release)/(end-release);
  let path=u=>{let p=duckPathV5(a,dest,u,sg,false,0,g),b=Math.sin(Math.PI*clamp(u,0,1));p[1]+=(g?[.04,.24,-.04][v]:[-.34,-.24,-.42][v])*b;if(!g)p[0]+=sg*.45*b;return p},p=path(f),prev=path(f-.016),next=path(f+.016),d=norm(next.map((x,i)=>x-prev[i]));
  duckFeatherV8(p,d,g?.88:.86);
  let pts=[];for(let i=9;i>=0;i--){let u=f-i*.027;if(u>=0)pts.push(path(u))}
  ribbon(pts,.083,dark,1,0);ribbon(pts,.045,amber,1,.25);
  for(let i=2;i<=5;i++){let u=f-i*.048;if(u<0)continue;let p=path(u);dot(p,.048*(1-i/7),gold)}
 }
 if(t>=end&&t<end+.26&&valid){let f=(t-end)/.26,fade=1-sm(f);
  for(let i=0;i<8;i++){let a=i*2.399,rad=.08+f*(.36+.10*(i%3)),p=[dest[0]+Math.cos(a)*rad,dest[1]+Math.sin(a)*rad,dest[2]+.07*f];line(p,[p[0]+Math.cos(a)*.12*fade,p[1]+Math.sin(a)*.12*fade,p[2]+.03],.035*fade,i%3?amber:gold,.3);}
  for(let i=0;i<3;i++){let a=i*2.094+.3,rad=.14+f*.42,p=[dest[0]+Math.cos(a)*rad,dest[1]+.05+Math.sin(a)*rad,dest[2]+.02];duckFeatherV8(p,norm([Math.cos(a),Math.sin(a),.25]),.14,fade);}
 }
}
function duckAttackFXV7(t,g,z,side){
 const release=.42,end=.73,sg=side==='L'?1:-1,v=((attackIndex%3)+3)%3,valid=!training.enabled||z<=5.5,dest=[0,1.22,valid?z:5.5],white='#fffbe5',gold='#ffc95c',amber='#ef9a37',cream='#ffe6a3',tint=g?'#d9f9af':gold,now=duckSocketV5(side,t);
 const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},norm=v=>vfxNorm(v),mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
 function line(a,b,w,c,em=1){if(w>=.008)fxLine(a,b,w,c,em)}
 function dot(p,s,c){if(s>.008)vfxP(p,s,c,1,[s*.7,s*1.1,s*.7]);}
 function ribbon(pts,w,c,fade=1){for(let j=1;j<pts.length;j++)line(pts[j-1],pts[j],w*(.35+.65*j/pts.length)*fade,c,1)}
 function feather(p,d,len,fade=1){if(fade<=.02)return;let r=norm([d[2],.03,-d[0]]),b=p.map((x,i)=>x-d[i]*len*.57),tip=p.map((x,i)=>x+d[i]*len*.7);line(b,tip,.035*fade,white,1.15);for(let i=0;i<8;i++){let f=i/8,a=mix(b,tip,f),w=len*.31*Math.sin(Math.PI*(.1+.85*f));for(let s of [-1,1]){let e=a.map((x,j)=>x+d[j]*len*.28+r[j]*w*s);line(a,e,.039*fade,i%3===0?cream:tint,.95);line(mix(a,e,.55),e,.016*fade,gold,1)}}}
 if(t>=.13&&t<release){let f=sm((t-.13)/.29),sz=.12+.15*f;feather(now,[g?-.35:sg*.75,.08,.8],sz,f);for(let i=0;i<8;i++){let a=t*14+i*2.399,rad=.24*(1-f)+.04;dot([now[0]+Math.cos(a)*rad,now[1]+Math.sin(a)*rad,now[2]+Math.sin(a*.7)*rad],.035*f,i%2?gold:white)}}
 if(t>=.27&&t<=.56){
  // The actual moving socket leaves the slash: no detached fake arc at the mouth.
  let f=sm((t-.27)/.10)*(1-sm((t-.45)/.11)),pts=[];for(let i=0;i<=6;i++)pts.push(duckSampleSocketV5(Math.max(.25,Math.min(.48,t-.105+i*.0175)),side));
  ribbon(pts,.072,gold,f);ribbon(pts,.030,white,f);for(let i=1;i<pts.length;i+=2)dot(pts[i],.042*f,cream);
 }
 if(t>=release&&t<=end){let a=duckSampleSocketV5(release,side),f=(t-release)/(end-release),path=u=>{let p=duckPathV5(a,dest,u,sg,false,0,g),b=Math.sin(Math.PI*clamp(u,0,1));p[1]+=[.02,.29,-.06][v]*b;return p},p=path(f),d=norm(path(f+.014).map((x,i)=>x-path(f-.014)[i]));
  feather(p,d,g?.43:.37);let pts=[];for(let i=12;i>=0;i--){let u=f-i*.019;if(u>=0)pts.push(path(u))}
  ribbon(pts,.064,amber);ribbon(pts,.038,gold);ribbon(pts,.018,white,.92);
  for(let i=1;i<=9;i++){let u=f-i*.029;if(u<0)continue;let p=path(u);p[0]+=.032*Math.sin(i*2.4);p[1]+=.04*Math.cos(i*2);dot(p,.048*(1-i/10),i%2?cream:gold)}
 }
 if(t>=end&&t<end+.33&&valid){let f=(t-end)/.33,fade=1-sm(f),b=sm(f/.13);
  for(let i=0;i<12;i++){let a=i*2.399,rad=.06+f*(.36+.12*(i%3)),p=[dest[0]+Math.cos(a)*rad,dest[1]+Math.sin(a)*rad,dest[2]+.12*f];line(p,[p[0]+Math.cos(a)*.18*fade,p[1]+Math.sin(a)*.18*fade,p[2]+.04],.042*fade,i%3?gold:white,1.12);dot(p,.037*fade,cream)}
  let pts=[];for(let i=0;i<=20;i++){let a=i*Math.PI/10,rad=.12+.42*f;pts.push([dest[0]+Math.cos(a)*rad,dest[1]+Math.sin(a)*rad,dest[2]-.03]);}ribbon(pts,.024,amber,fade*b);
  if(f<.21){let s=.14*(1-f/.21);dot(dest,s,white);}
 }
}
function duckPoseV5(t,r,tr,girl){
 if(clip==='attack'){duckAttackPoseV7(t,r,tr,girl);return}
 if(clip!=='attack'&&clip!=='cast')return;
 const q=clip==='cast',side=q?'L':(attackIndex%2?'R':'L'),sg=side==='L'?1:-1,other=side==='L'?'R':'L',v=attackIndex%3;
 const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const release=q?.76:.42,wind=sm(t/(release-.14)),snap=sm((t-release+.14)/.14),rec=sm((t-release-.09)/(q?.66:.43)),h=1-rec;
 // Wing opens to the SIDE, never folds into the face on release.
 r('DWing'+side,(-10*wind+18*snap)*h,sg*(34*wind-54*snap)*h,sg*(33*wind-13*snap)*h);
 r('DWing'+other,(-5*wind+4*snap)*h,-sg*(q?22:5)*wind*h,-sg*(q?33:10)*wind*h);
 r('Duck',(-8*wind+11*snap)*h,sg*(-9*wind+12*snap)*h,-sg*5*wind*h);
 tr('Duck',0,(-.045*wind+.065*snap)*h,.065*snap*h);
 r('DHead',(-4*wind+5*snap)*h,-sg*4*wind*h,0);r('DJaw',0,0,0);
 if(girl){
 const w=wind*h,k=snap*h;
 // Staff-hand stays outside the torso; three different anticipation poses.
 r('Girl',(-5*wind+11*snap)*h,(-12*wind+22*snap)*h,(-5*wind+7*snap)*h);
 tr('Girl',-.035*w,-.035*w+.052*k,.085*k);
 r('GArmR',(-12*w-58*k)-(v===1?22*w:0),(-18*w+22*k),-18-(v===1?40:27)*w+8*k);
 r('GForeR',-35-28*w+42*k,0,-8*w);
 r('GHandR',10-16*k,0,0);
 r('GArmL',-32*w-12*k,0,12+(q?50:23)*w);r('GForeL',-25-20*w,0,0);
 r('GHead',-5*w+8*k,10*w-12*k,0);
 r('GHair',-8*k+6*w,0,6*w);r('GBack',-14*k,0,0);r('GSkirt',-5*k,0,-4*w);
 }
}
function duckStaffV5(t,p){
 if(clip==='attack')return duckAttackStaffV7(t,p);
 const q=clip==='cast',release=q?.76:.42,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const w=sm(t/(release-.14)),k=sm((t-release+.14)/.14),h=1-sm((t-release-.09)/(q?.66:.43)),v=attackIndex%3;
 return mvTRS(p,mvQeuler((-14*w+(q?38:64)*k)*h,(-18*w+25*k)*h,4+(22*w-7*k+(v===1?13*w:0))*h));
}
function duckSocketV5(side,t=clock){
 const girl=duckFormAt(t),sg=side==='L'?1:-1,M=viewer.W[viewer.jidx[girl?'GStaff':'DWing'+side]];
 // Surface of the outer primary feather, not the wing's pivot.
 return girl?vfxPoint(M,0,1.04,.105):vfxPoint(M,sg*.332,.04,.205);
}
function duckSampleSocketV5(t,side){
 // Sample without changing the displayed rig or animation transition.
 const saved=viewer.W.slice(),pose=viewer.pose.map(p=>({r:p.r.slice(),t:p.t.slice(),w:p.w})),amb=viewer.amb;
 duckPose(t);const p=duckSocketV5(side,t);
 viewer.W.length=saved.length;for(let i=0;i<saved.length;i++)viewer.W[i]=saved[i];for(let i=0;i<pose.length;i++){viewer.pose[i].r=pose[i].r;viewer.pose[i].t=pose[i].t;viewer.pose[i].w=pose[i].w}viewer.amb=amb;
 return p;
}
function duckPathV5(a,b,f,sg,q,i,girl){
 f=clamp(f,0,1);let k=1-f;
 // Cubic path first sweeps OUTWARD from the wing/staff, then bends toward target.
 const lateral=girl?-.54:sg*.79, c1=[a[0]+lateral,a[1]+(q?.23:.09),a[2]+.22],c2=[b[0]+lateral*.65,b[1]+(q?.65:.12),b[2]-.65];
 let p=a.map((v,j)=>k*k*k*v+3*k*k*f*c1[j]+3*k*f*f*c2[j]+f*f*f*b[j]);
 let env=Math.sin(Math.PI*f);if(q){p[0]+=Math.cos(i*2.094+f*3.4)*.13*env;p[1]+=Math.sin(i*2.094+f*3.4)*.12*env}return p;
}
function duckVFX(){
 const t=clock,q=clip==='cast',atk=clip==='attack',g=duckFormAt(t),z=duckDistance(),gold=q?'#72ed40':'#ffb84e',cream=q?'#dcffc0':'#fff0b0',mint=q?'#a1ff60':'#99ffd2',jade='#29bd52',dark='#228f3e',white=q?'#efffd9':'#ffffe4',side=q?'L':attackIndex%2?'R':'L',sg=side==='L'?1:-1;
 const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},norm=v=>vfxNorm(v),mix=(a,b,f)=>a.map((v,k)=>v+(b[k]-v)*f);
 function line(a,b,w,c,em=1){if(w>=.008)fxLine(a,b,w,c,em)}
 function feather(p,d,len,col,fade=1){
  if(fade<.03)return;let right=norm([d[2],.03,-d[0]]),base=p.map((v,k)=>v-d[k]*len*.57),tip=p.map((v,k)=>v+d[k]*len*.69);
  line(base,tip,.023*fade,white,1.1);
  for(let j=0;j<7;j++){let f=j/7,a=mix(base,tip,f),w=len*.26*Math.sin(Math.PI*(.1+.87*f));for(let s of [-1,1]){let end=a.map((v,k)=>v+d[k]*len*.24+right[k]*w*s);line(a,end,.028*fade,col,.92);if(j%2===0)line(mix(a,end,.45),end,.013*fade,cream,1.1)}}
  vfxP(p,.037*fade,white,1.15);
 }
 function spark(p,s,c,em=1){if(s<.008)return;vfxP(p,s,c,em,[s*.85,s*1.6,s*.85]);}
 function ribbon(points,w,col,fade=1){for(let j=1;j<points.length;j++){let f=j/points.length;line(points[j-1],points[j],w*(.3+.7*f)*fade,col,.85)}}
 function wisp(x,y,zz,a,fade,scale=1){
  const c=[x,y,zz],d=norm([-Math.sin(a),.18,Math.cos(a)]);
  spark(c,.073*fade*scale,cream,1.2);
  feather([x+.065*Math.cos(a),y,zz+.065*Math.sin(a)],d,.14*scale,mint,fade);
  feather([x-.065*Math.cos(a),y+.025,zz-.065*Math.sin(a)],d,.12*scale,gold,fade);
 }
 function heal(x,zz,f,scale=1){duckGreenAura(x,zz,t,.82*scale,sm(f/.08)*(1-sm((f-.78)/.22)));
  const env=sm(f/.10)*(1-sm((f-.72)/.28));if(env<.015)return;
  // A soft expanding wreath and distinct orbiting spirit wings (no screen-filling block rings).
  for(let i=0;i<6;i++){let a=i*Math.PI/3+f*9.4,rad=(.53+.10*Math.sin(f*7+i))*scale,y=.55+.47*Math.sin(a+i*.6)+.42*f;let p=[x+Math.cos(a)*rad,y,zz+Math.sin(a)*rad];wisp(...p,a,env,scale);
   let trail=[];for(let j=5;j>=0;j--){let b=a-j*.11;trail.push([x+Math.cos(b)*rad,.55+.47*Math.sin(b+i*.6)+.42*f,zz+Math.sin(b)*rad])}ribbon(trail,.024,i%2?mint:gold,env);}
  for(let i=0;i<12;i++){let a=i*Math.PI/6+f*2.4,r=(.56+.23*sm(f))*scale;let p=[x+Math.cos(a)*r,.055,zz+Math.sin(a)*r],b=[x+Math.cos(a+.13)*r,.07,zz+Math.sin(a+.13)*r];line(p,b,.025*env,i%2?mint:gold,.85);}
  for(let i=0;i<10;i++){let k=(f*1.4+i/10)%1,a=i*2.399+f*4,rr=.29+.18*k;let p=[x+Math.cos(a)*rr,.22+k*1.65,zz+Math.sin(a)*rr];spark(p,.035*Math.sin(Math.PI*k)*env,i%2?mint:gold,.8);}
 }
 if(clip!=='death'&&star>=2){duckGreenAura(0,0,t,g?1.27:1.04,g?.95:.58);}duckTransformVFX(t);
 if(clip!=='death'&&g){let a=t*1.6;for(let i=0;i<3;i++){let b=a+i*2.094;wisp(Math.cos(b)*.92,.28+.13*Math.sin(b*2),Math.sin(b)*.92,b,.56,.52)}}
 if(!q&&!atk)return;
 if(atk){duckAttackFXV8(t,g,z,side);return;}
 const release=q?.76:.42,end=q?1.46:.73,valid=!training.enabled||z<=5.5,zz=valid?z:5.5,target=[0,1.22,zz],now=duckSocketV5(side),start=release-.25;
 if(t>=start&&t<release&&(!viewer._duckRound?.transforming||t>=.70)){
  let f=sm((t-start)/.25),a=t*12;feather(now,[sg*.6,.1,.8],.20+.08*f,q?mint:gold,f);
  for(let i=0;i<6;i++){let b=a+i*1.047,r=.18*(1-f)+.045;spark([now[0]+Math.cos(b)*r,now[1]+Math.sin(b)*r,now[2]+.06*Math.sin(b*2)],.038*f,i%2?mint:gold,1.05)}
 }
 if(t>=release&&t<release+.20){
  // Slash/fan originates at the exact sampled socket, opening away from the head.
  let f=(t-release)/.20,o=duckSampleSocketV5(release,side),fade=1-f,fan=[];
  for(let j=0;j<=10;j++){let a=-.70+j*.14,rr=.11+.49*f;fan.push([o[0]+(g?-1:sg)*rr*Math.cos(a),o[1]+rr*Math.sin(a),o[2]+.18*f+.09*Math.sin(j/10*Math.PI)])}ribbon(fan,.038,q?mint:gold,fade);
  for(let j=0;j<7;j++){let a=j*.8,rr=.09+.48*f;spark([o[0]+(g?-1:sg)*rr,o[1]+Math.sin(a)*rr*.7,o[2]+Math.cos(a)*rr*.45],.047*fade,j%2?mint:cream,.9)}
 }
 if(t>=release&&t<=end){
  let n=q?(star===1?3:6):1;
  for(let i=0;i<n;i++){let delay=q?(i%3)*.035:0,tt=(t-release-delay)/(end-release-delay);if(tt<0||tt>1)continue;let a=duckSampleSocketV5(release+delay,side),b=q&&i>=3?[1.65,1.22,zz+.28]:target,path=f=>duckPathV5(a,b,f,sg,q,i,g),p=path(tt),prev=path(tt-.012),next=path(tt+.012),dir=norm(next.map((v,j)=>v-prev[j])),col=q?(i%2?mint:gold):gold;
   feather(p,dir,q?.27:.39,col,1);
   let trail=[];for(let j=9;j>=0;j--){let f=tt-j*.019;if(f>=0)trail.push(path(f))}ribbon(trail,q?.027:.047,col);ribbon(trail,.016,white,.75);
   for(let j=1;j<7;j++){let f=tt-j*.03;if(f>0){let a=path(f);a[1]+=.04*Math.sin(i+j*3);spark(a,.035*(1-j/7),j%2?mint:cream,.7)}}
  }
 }
 if(valid&&t>=end){
  if(q&&t<2.64){let f=(t-end)/(2.64-end);heal(0,zz,f);if(star>=2)heal(1.65,zz+.28,f,.92);
   if(f<.22){let v=f/.22;for(let i=0;i<12;i++){let a=i*2.399,r=.08+v*.45;spark([Math.cos(a)*r,1.22+v*.48+.16*Math.sin(a),zz+Math.sin(a)*r],.055*(1-v),i%2?mint:cream,1.1)}}}
  if(atk&&t<end+.33){let f=(t-end)/.33;for(let i=0;i<10;i++){let a=i*2.399,rr=.08+f*.42,p=[Math.cos(a)*rr,1.22+Math.sin(a)*rr,zz+.08*f];line(p,[p[0]+Math.cos(a)*.17*(1-f),p[1]+Math.sin(a)*.17*(1-f),p[2]+.05],.041*(1-f),i%3?gold:white,1.15);spark(p,.045*(1-f),cream,1.05)}}
 }
}
function duckTrainingVisuals(){if(!training.enabled)return [];if(clip!=='cast')return trainingVisuals();let z=duckDistance(),out=[],healed=clock>=1.46&&clock<2.55&&z<=5.5;for(let i=0;i<(star>=2?2:1);i++){let dx=i*1.65,dz=z+i*.28;for(let b of dummyBoxesBase(dz)){let p=b.c.slice();p[0]+=dx;let col=b.base?'#3e5b4b':b.hit?'#6c957c':b.col;if(healed&&b.hit)col='#91d7ad';out.push({p,s:b.s[0],scale:b.s,col,em:healed&&b.hit?.18:0})}for(let a=0;a<12;a++){let angle=a*Math.PI/6;out.push({p:[dx+Math.cos(angle)*.72,.035,dz+Math.sin(angle)*.72],s:.085,scale:[.12,.025,.12],col:healed?'#78e6a8':'#416f61',em:healed?.7:0})}}return out}
function mashaStepTrack(v,base,steps){let p=base.slice(),lift=0,toe=0;for(let [a,b,x,z,yaw,height] of steps){if(v<a)break;let goal=[x,z,yaw];if(v>=b){p=goal;continue}let u=clamp((v-a)/(b-a),0,1),e=mashaEase(u);p=mashaMix(p,goal,e);lift=height*Math.sin(Math.PI*u);toe=14*Math.sin(Math.PI*2*u);break}return {x:p[0],z:p[1],yaw:p[2],lift,toe}}
function mashaFootPlan(t){let sc=mashaSchedule(),idx=Math.min(sc.n-1,Math.floor(t/sc.cycle)),v=clamp((t-idx*sc.cycle)/sc.cycle,0,1),sign=(attackIndex+idx)%2?1:-1;let l,r;
if(clip==='walk'){let cycle=t/mashaDuration(),walk=k=>{let u=((cycle+k)%1+1)%1,swing=u<.43,a=swing?u/.43:(u-.43)/.57;return {x:k===0?-.15:.15,z:swing?-.21+.42*mashaEase(a):.21-.42*a,yaw:k===0?-8:8,lift:swing?.12*Math.sin(Math.PI*a):0,toe:swing?19*Math.sin(Math.PI*2*a):0}};l=walk(0);r=walk(.5);return [l,r]}
if(clip==='attack'||clip==='cast'){l=mashaStepTrack(v,[-.15,0,-8],[[.02,.16,-.32,-.13,-38,.095],[.28,.45,-.20,.24,12,.13],[.68,.82,-.29,.08,34,.10],[.88,.99,-.15,0,-8,.08]]);r=mashaStepTrack(v,[.15,0,8],[[.15,.29,.26,-.25,-72,.105],[.46,.60,.28,.08,20,.12],[.72,.87,.15,0,8,.10]]);
if(sign<0){let mirror=f=>({...f,x:-f.x,yaw:-f.yaw});return [mirror(r),mirror(l)]}return [l,r]}
return [{x:-.15,z:0,yaw:-8,lift:0,toe:0},{x:.15,z:0,yaw:8,lift:0,toe:0}]}
function mashaLegIK(k,ankle,yaw,toe,forward){let W=viewer.W,I=viewer.jidx,hip=vfxPoint(W[I['Hip'+k]],0,0,0),d=ankle.map((v,i)=>v-hip[i]),dist=Math.hypot(...d)||.001,n=d.map(v=>v/dist),len=clamp(dist,.055,.548),end=hip.map((v,i)=>v+n[i]*len),a=.30,b=.25,along=(a*a-b*b+len*len)/(2*len),height=Math.sqrt(Math.max(0,a*a-along*along)),dot=forward.reduce((s,v,i)=>s+v*n[i],0),perp=vfxNorm(forward.map((v,i)=>v-dot*n[i])),knee=hip.map((v,i)=>v+n[i]*along+perp[i]*height);W[I['Hip'+k]]=mvTRS(hip,mvSwing([0,-1,0],vfxNorm(knee.map((v,i)=>v-hip[i]))));W[I['Knee'+k]]=mvTRS(knee,mvSwing([0,-1,0],vfxNorm(end.map((v,i)=>v-knee[i]))));W[I['Boot'+k]]=mvTRS(end,mvQeuler(toe,yaw,0));return end}
function mashaFeet(t){if(!['idle','walk','attack','cast','stun'].includes(clip))return;let W=viewer.W,I=viewer.jidx,plan=mashaFootPlan(t),face=viewer.face||0,world=mvTRS([viewer.pos?.[0]||0,0,viewer.pos?.[1]||0],mvQeuler(0,face,0)),targets=plan.map(f=>vfxPoint(world,f.x,.135+f.lift,f.z));let mid=targets[0].map((v,i)=>(v+targets[1][i])*.5),support=plan[0].lift>plan[1].lift?1:0,weight=Math.min(.29,Math.abs(plan[0].lift-plan[1].lift)*2),root=W[I.Root],want=mashaMix(mid,targets[support],weight),dx=want[0]-root[12],dz=want[2]-root[14];if(clip==='idle'||clip==='stun')dx+=.018*Math.sin(t*2.4);let dy=0;
for(let [i,k] of [[0,'L'],[1,'R']]){let hip=W[I['Hip'+k]],f=targets[i],horiz=Math.hypot(hip[12]+dx-f[0],hip[14]+dz-f[2]),maxY=Math.sqrt(Math.max(.016,.545*.545-horiz*horiz));dy=Math.min(dy,f[1]+maxY-hip[13])}
for(let mat of W){mat[12]+=dx;mat[13]+=dy;mat[14]+=dz}let forward=vfxNorm([W[I.Root][8],0,W[I.Root][10]]);for(let [i,k] of [[0,'L'],[1,'R']])mashaLegIK(k,targets[i],plan[i].yaw+face,plan[i].toe,forward)}
function mashaV5Ring(dest,r,y,w,col,em,n=24,phase=0){if(r<.012||w<.008)return;for(let i=0;i<n;i++){let a=phase+i*6.283185/n,b=phase+(i+1)*6.283185/n;fxLine([dest[0]+Math.cos(a)*r,y,dest[2]+Math.sin(a)*r],[dest[0]+Math.cos(b)*r,y,dest[2]+Math.sin(b)*r],w,col,em)}}
function mashaCharge(t){if(!['attack','cast'].includes(clip))return;let sc=mashaSchedule(),idx=Math.min(sc.n-1,Math.floor(t/sc.cycle)),v=clamp((t-idx*sc.cycle)/sc.cycle,0,1);if(v<.16||v>.56)return;let u=(v-.16)/.40,e=Math.sin(Math.PI*u),q=sc.q,bag=viewer.W[viewer.jidx.Basket],hand=viewer.W[viewer.jidx.HandR],p=vfxPoint(bag,0,-.08,0),end=vfxPoint(hand,0,-.035,.04);let count=q?10:4;
for(let j=0;j<count;j++){let a=j*2.39996+t*8,k=(j%5)/4,blend=mashaEase((v-.22)/.17),c=mashaMix(p,end,blend*k);let r=(q?.16:.09)*e*(1-k*.45),pos=[c[0]+Math.cos(a)*r,c[1]+.06+k*.15+Math.sin(a*1.6)*r*.35,c[2]+Math.sin(a)*r],w=(q?.044:.025)*e;vfxP(pos,w,j%3===0?'#f6d990':'#bc70e5',.7,[w,w*1.8,w],mvQeuler(t*240,0,j*45))}
if(q&&v>.25){let e2=Math.sin(Math.PI*clamp((v-.25)/.31,0,1));mashaV5Ring(end,.12+.07*e2,end[1]-.03,.021*e2,'#dca5ee',.65,10,t*4)}}
function mashaPieV5(p,u,q){let size=q?.32:.20,rot=mvQeuler(22+u*360,20+u*160,12*Math.sin(u*6.28)),mat=mvTRS(p,rot),layers=[[-.10,.60,.58,'#925026'],[-.05,.88,.78,'#b66b2d'],[0,1,.84,'#dd943e'],[.047,.94,.79,'#edb75d'],[.085,.76,.62,'#f8cb7a']];for(let [y,w,d,c] of layers){for(let j=-1;j<=1;j++){let k=j===0?1:.72;vfxP(vfxPoint(mat,j*size*w*.31,y*size*3,0),size,c,0,[size*w*.34,size*.17,size*d*k],rot)}}for(let j=-1;j<=1;j++)vfxP(vfxPoint(mat,j*size*.18,size*.34,.02*size),size*.12,q?'#c06ae0':'#9e572b',q?.42:0,[size*.08,size*.05,size*.23],rot);if(q){for(let j=0;j<4;j++){let a=j*Math.PI/2+u*6.28;vfxP(vfxPoint(mat,Math.cos(a)*size*.48,0,Math.sin(a)*size*.42),.038,'#efca8a',.6)}}}
function mashaExplosionV5(dest,b,q,i){let dur=q?1.16:.31,u=b/dur;if(b<0||u>=1)return;let fade=1-u,rad=(q?1.18:.31)*Math.pow(u,.48),cols=['#fff1c1','#ffd282','#ed963d','#bc5c2d'],hot=Math.max(0,1-b/(q?.19:.095)),core=q?.34:.145;
if(hot>0){for(let k=0;k<7;k++){let a=k*2.39996,r=rad*.34,w=core*(.65+.35*hot)*hot;vfxP([dest[0]+Math.cos(a)*r,dest[1]+Math.sin(a*1.3)*r*.65,dest[2]+Math.sin(a)*r],w,cols[k%3],.65,[w*1.2,w*1.1,w],mvQeuler(k*31,0,k*19))}vfxP(dest,core*hot,'#fff0c1',.8,[core*hot,core*hot,core*hot])}
if(q){let flame=clamp(1-b/.43,0,1);for(let k=0;k<12&&flame>.02;k++){let a=k*2.39996+i*.7,r=.14+rad*(.45+(k%3)*.10),h=(.26+(k%4)*.11)*Math.sin(Math.PI*clamp(b/.48,0,1)),p=[dest[0]+Math.cos(a)*r,dest[1]+h,dest[2]+Math.sin(a)*r],w=(.10+.07*(k%3))*flame;vfxP(p,w,cols[(k+1)%4],.45,[w*1.3,w*1.65,w*1.2],mvQeuler(k*31+b*180,k*29,0));fxLine(p,[p[0]+.10*Math.cos(a),p[1]+.18*flame,p[2]+.10*Math.sin(a)],w*.36,cols[k%3],.55)}
let ringAge=b/.43;if(ringAge<1){let r=.14+1.23*mashaEase(ringAge),w=.065*(1-ringAge);mashaV5Ring(dest,r,.063,w,'#f5bc68',.65,24);mashaV5Ring(dest,r*.79,.09,w*.55,'#fff0ae',.6,18,0.12)}
if(b>.09&&b<.76){let k=(b-.09)/.67;for(let j=0;j<10;j++){let a=j*2.39996+i*.8,r=(.16+.61*mashaEase(k))*(.6+(j%4)*.14),y=.16+(.25+(j%3)*.13)*k,w=(.13+.075*Math.sin(Math.PI*k))*(1-k*.75);vfxP([dest[0]+Math.cos(a)*r,y,dest[2]+Math.sin(a)*r],w,star>=2?(j%2?'#805183':'#a575b2'):(j%2?'#695145':'#92705a'),.03,[w*1.7,w*1.25,w*1.65])}}
if(b>.25){let k=(b-.25)/.91,em=(1-k)*.28;mashaV5Ring(dest,.83,.035,.026*(1-k),star>=2?'#a467b6':'#b07545',em,20);for(let j=0;j<7;j++){let a=j*6.283/7;vfxP([dest[0]+Math.cos(a)*.58,.044,dest[2]+Math.sin(a)*.58],.065*(1-k),star>=2?'#ab69c3':'#bb783f',em,[.06,.022,.09],mvQeuler(0,-a*180/Math.PI,0))}}
}
let n=q?18:8;for(let j=0;j<n;j++){let a=j*2.39996+i*.6,speed=.48+(j%6)*.11,r=rad*speed,y=Math.max(.08,dest[1]+(.7+(j%4)*.24)*b-2.2*b*b),p=[dest[0]+Math.cos(a)*r,y,dest[2]+Math.sin(a)*r],w=(q?.065:.042)*fade;if(w>.008){let crust=j%3===0;vfxP(p,w,crust?'#b46c32':cols[j%4],crust?0:.45,[w*1.55,w*.8,w],mvQeuler(b*280+j*23,0,j*39));if(!crust&&b<.55)fxLine(p,[p[0]-.12*Math.cos(a),p[1]+.08,p[2]-.12*Math.sin(a)],w*.36,cols[j%3],.65)}}
}
function mashaCurve(u,keys){if(u<=keys[0][0])return keys[0][1].slice();for(let i=1;i<keys.length;i++)if(u<=keys[i][0]){let [a,A]=keys[i-1],[b,B]=keys[i],prev=keys[Math.max(0,i-2)],next=keys[Math.min(keys.length-1,i+1)],x=(u-a)/(b-a),x2=x*x,x3=x2*x;return A.map((v,k)=>{let d=(B[k]-v)/(b-a),m0=i===1?0:(B[k]-prev[1][k])/(b-prev[0]),m1=i===keys.length-1?0:(next[1][k]-v)/(next[0]-a);if(Math.abs(d)<1e-8)m0=m1=0;else{m0=Math.sign(m0)===Math.sign(d)?Math.sign(d)*Math.min(Math.abs(m0),2.6*Math.abs(d)):0;m1=Math.sign(m1)===Math.sign(d)?Math.sign(d)*Math.min(Math.abs(m1),2.6*Math.abs(d)):0;}return (2*x3-3*x2+1)*v+(x3-2*x2+x)*(b-a)*m0+(-2*x3+3*x2)*B[k]+(x3-x2)*(b-a)*m1})}return keys.at(-1)[1].slice()}
function mashaDanceKeys(q,variant){return variant%2?[[0,[0,0,0,0]],[.12,[-18,-.045,-.06,.01]],[.25,[-56,-.075,-.12,.03]],[.39,[-83,-.025,-.10,.10]],[.51,[-27,.035,.01,.16]],[.56,[16,.055,.12,.17]],[.69,[61,.025,.13,.11]],[.83,[39,-.025,.06,.02]],[1,[0,0,0,0]]]:[[0,[0,0,0,0]],[.13,[-23,-.035,-.08,-.02]],[.26,[-62,-.065,-.14,.02]],[.39,[-91,-.01,-.11,.07]],[.51,[-32,.045,.02,.15]],[.56,[12,.06,.12,.18]],[.72,[76,.025,.16,.09]],[.87,[38,-.035,.04,-.015]],[1,[0,0,0,0]]]}
function mashaSecondary(t,r,tr,combat,v,sign,idx){let sc=mashaSchedule(),a=t/mashaDuration()*Math.PI*2,k=attackIndex+idx,keys=mashaDanceKeys(sc.q,k),sample=phase=>mashaCurve(clamp(phase,0,1),keys)[0]*sign,vel=combat?(sample(v)-sample(v-.035))/.035:clip==='walk'?26*Math.sin(a):8*Math.sin(a),delay=combat?Math.sin(Math.PI*v):1,sw=clamp(vel*.045,-15,15)*delay,osc=combat?Math.sin(v*6.283*2)*delay:Math.sin(a),breath=Math.sin(a);
r('Hat',combat?-2-4*osc:1.6*breath,-sw*.12,-sw*.32);
for(let [k,d] of [['L',-1],['R',1]]){r('Braid'+k,-5*osc,0,-sw*.52+d*3*breath);r('BraidMid'+k,-6*osc-2,sw*.16,-sw*.72+d*4*Math.sin(a-.45));r('BraidTip'+k,-7*Math.sin(a-.55)*delay,sw*.22,-sw*.82+d*4*Math.sin(a-.9));}
for(let j=0;j<4;j++){let d=j<2?-1:1;r('HairFall'+j,4*Math.sin(a-j*.45)*delay,sw*.14,-sw*.42+d*2*breath);r('HairEnd'+j,6*Math.sin(a-j*.45-.5)*delay,sw*.20,-sw*.64)}
r('SkirtMid',2*osc,sw*.35,sw*.23);r('SkirtHem',3*osc,sw*.43,sw*.26);for(let [k,d] of [['L',-1],['R',1]])r('Cape'+k,-4*osc,sw*.15,d*(3+Math.abs(sw)*.28));
}
function mashaFXShape(p,scale,col,em,shape,alpha=1,rot=null){vfxP(p,Math.max(...scale),col,em,scale,rot);Object.assign(particles.at(-1),{mashaShape:shape,mashaAlpha:alpha})}
function mashaBloom(p,scale,col,em,alpha=1){mashaFXShape(p,scale,col,em,'orb',alpha)}
function mashaShock(p,r,y,w,col,alpha){if(r<.01||alpha<.025)return;mashaFXShape([p[0],y,p[2]],[r*2,r*2,w*4],col,.45,'ring',alpha,mvQeuler(90,0,0))}
function mashaExplosionV6(dest,b,q,i){let dur=q?1.38:.32;if(b<0||b>=dur)return;let u=b/dur,fade=1-u,rad=q?1.30:.32,front=[dest[0],dest[1],dest[2]-.16],colors=['#fff5cf','#ffd98c','#ffad43','#e46c29','#983e34'];
if(b<(q?.20:.09)){let e=1-b/(q?.20:.09),size=(q?.88:.23)*(.46+.54*Math.sin(Math.PI*Math.min(1,b/.21)))*Math.sqrt(e);mashaBloom(front,[size*1.45,size*1.35,size*1.30],colors[0],.92,1);if(q)mashaBloom(front,[size*2.15,size*1.9,size*2.0],colors[2],.72,.35*e)}
if(q){let a=b/.53;if(a<1){let e=Math.sin(Math.PI*clamp(a+.08,0,1)),r=.18+rad*.74*Math.pow(a,.60);for(let j=0;j<12;j++){let az=j*2.399963+i*.45,yy=(j%4-1.0)*.24,sz=(.38+(j%4)*.055)*e,p=[front[0]+Math.cos(az)*r*(.55+(j%3)*.14),front[1]+yy*r+.38*a,front[2]+Math.sin(az)*r*.82-.12];mashaBloom(p,[sz*1.2,sz*1.35,sz],colors[2+j%3],.48,1);if(j%2===0)mashaBloom([p[0]*.86+front[0]*.14,p[1]+.05,p[2]*.86+front[2]*.14],[sz*.72,sz*.84,sz*.74],colors[j%2],.75,.90)}}
let k=b/.46;if(k<1){let r=.15+rad*1.20*Math.pow(k,.55),al=(1-k)*.85;mashaShock(dest,r,.064,.035,colors[2],al);mashaShock(dest,r*.68,.087,.022,colors[0],al*.8);for(let j=0;j<8;j++){let az=j*Math.PI/4,rr=r*.72,p=[dest[0]+Math.cos(az)*rr,.12,dest[2]+Math.sin(az)*rr];fxLine(p,[p[0]+Math.cos(az)*.24*(1-k),.14+.26*(1-k),p[2]+Math.sin(az)*.24*(1-k)],.025*(1-k),colors[j%3],.5)}}
if(b>.12){let k=(b-.12)/1.26;for(let j=0;j<14;j++){let a=j*2.39996+i*.9,r=(.18+.82*Math.pow(k,.7))*(.55+(j%4)*.14),sz=(.24+.17*Math.sin(Math.PI*k))*(1-.45*k),y=.24+(j%4)*.11+k*(.48+(j%3)*.16);mashaBloom([front[0]+Math.cos(a)*r,y,front[2]+Math.sin(a)*r],[sz*1.5,sz*1.22,sz*1.4],star>=2?(j%2?'#7e458b':'#9e63b8'):(j%2?'#604e45':'#8c6b50'),.015,.40*Math.pow(1-k,1.35))}}
if(b>.22){let k=(b-.22)/1.16;mashaShock(dest,.95,.038,.019,star>=2?'#ad6bd2':'#cd8950',.65*(1-k));for(let j=0;j<8;j++){let a=j*Math.PI/4;let p=[dest[0]+Math.cos(a)*.67,.045,dest[2]+Math.sin(a)*.67];vfxP(p,.064*(1-k),star>=2?'#bd79d9':'#d99a55',.3,[.064,.015,.14],mvQeuler(0,-a*180/Math.PI,0))}}
}
let n=q?22:7;for(let j=0;j<n;j++){let a=j*2.39996+i*.55,r=(.15+rad*1.06*Math.pow(u,.62))*(.42+(j%5)*.16),y=Math.max(.08,front[1]+(1.0+(j%5)*.32)*b-3.1*b*b),p=[front[0]+Math.cos(a)*r,y,front[2]+Math.sin(a)*r],sz=(q?.079:.046)*fade;if(sz<.009)continue;let crust=j%3===0;vfxP(p,sz,crust?'#b87435':colors[j%3],crust?0:.55,[sz*1.6,sz*.72,sz],mvQeuler(j*24+b*320,j*13,b*140));if(!crust&&b<.58)fxLine(p,[p[0]-Math.cos(a)*.19*(1-u),p[1]+.075,p[2]-Math.sin(a)*.19*(1-u)],sz*.36,colors[j%3],.65)}
}
var mashaPoisonDemo=false,mashaPoisonTier=2,mashaPoisonCleanseAt=Infinity;
function mashaPreviewDuration(){let base=mashaDuration();if(!training.enabled||mashaPoisonTier<2||!['attack','cast'].includes(clip))return base;let sc=mashaSchedule(),last=(sc.n-1)*sc.cycle+sc.release+sc.flight;return Math.max(base,last+mashaPoisonDuration()+.2)}
function mashaCleanse(){if(id!=='masha'||!training.enabled)return;mashaPoisonCleanseAt=clock;mashaPoisonPanel()}
function mashaIdleTail(t){if(!['attack','cast'].includes(clip))return false;let sc=mashaSchedule(),end=sc.n*sc.cycle;if(t<=end+.06)return false;let saved=clip;clip='idle';try{mashaPoseRaw((t-end)%mashaDuration());}finally{clip=saved}return true}
function mashaPoisonDuration(){return mashaPoisonTier>=4?6:4}
function mashaPoisonHits(i){if(!training.enabled||mashaPoisonTier<2||!['attack','cast'].includes(clip))return [];let sc=mashaSchedule(),hits=[];for(let j=0;j<sc.n;j++){if(sc.q&&sc.n===3&&j!==i)continue;hits.push(j*sc.cycle+sc.release+sc.flight)}return hits}
function mashaPoisonState(i,t){let hits=mashaPoisonHits(i),d=mashaPoisonDuration(),stacks=[],damage=0,previous=0,events=hits.map((time,j)=>({time,n:j===0&&mashaPoisonTier>=4?2:1}));if(Number.isFinite(mashaPoisonCleanseAt))events.push({time:mashaPoisonCleanseAt,n:0});events.sort((a,b)=>a.time-b.time);for(let e of events){let at=e.time;if(at>t)break;for(let expiry of stacks)damage+=8*Math.max(0,Math.min(at,expiry)-previous);stacks=stacks.filter(x=>x>at);if(!e.n)stacks=[];else for(let j=0;j<e.n;j++){if(stacks.length>=5)stacks.shift();stacks.push(at+d)}previous=at}for(let expiry of stacks)damage+=8*Math.max(0,Math.min(t,expiry)-previous);stacks=stacks.filter(e=>e>t);return {n:stacks.length,dps:stacks.length*8,as:stacks.length*6,heal:stacks.length*10,remaining:stacks.length?Math.max(...stacks)-t:0,damage,hits}}
function mashaPoisonFX(){if(!training.enabled||!['attack','cast'].includes(clip))return;let sc=mashaSchedule(),n=sc.q&&sc.n===3?3:1;for(let i=0;i<n;i++){let st=mashaPoisonState(i,clock);if(!st.n)continue;let p=mashaDest(i),age=clock-st.hits.filter(x=>x<=clock).at(-1),fade=clamp(st.remaining/.35,0,1),base=[p[0],.035,p[2]],pulse=.55+.45*Math.sin(clock*9+i);mashaShock(base,.46+st.n*.04,.043,.018,'#a1c743',.64*fade);for(let j=0;j<st.n;j++){let a=j*6.283/Math.max(1,st.n)+clock*.9;vfxP([p[0]+Math.cos(a)*.47,.10,p[2]+Math.sin(a)*.47],.09,'#b5d84c',.4,[.065,.024,.13],mvQeuler(0,-a*180/Math.PI,0))}for(let j=0;j<5+st.n;j++){let u=((clock*.72+j*.173+i*.11)%1+1)%1,a=j*2.39996+clock*.6,r=.23+.17*u,w=(.06+.055*Math.sin(Math.PI*u))*fade;let pt=[p[0]+Math.cos(a)*r,.24+u*1.35,p[2]+Math.sin(a)*r];mashaBloom(pt,[w*1.6,w*1.4,w*1.6],j%2?'#769628':'#adc643',.10,.35*fade*Math.sin(Math.PI*u));if(j%3===0)vfxP([pt[0],pt[1]+.08,pt[2]],w*.46,'#d7e97b',.35,[w*.45,w*.72,w*.45])}
if(age<.32){let k=age/.32;mashaShock(base,.18+.57*k,.09,.028,'#c4e65c',.88*(1-k));for(let j=0;j<6;j++){let a=j*1.047,p0=[p[0]+Math.cos(a)*(.12+.35*k),.95+.42*Math.sin(Math.PI*k),p[2]+Math.sin(a)*(.12+.35*k)];vfxP(p0,.057*(1-k),'#b6d84e',.38,[.05,.10,.05])}}
}}
function mashaPoisonPanel(){let el=$('#mashaPoisonLab');if(!el)return;el.hidden=id!=='masha';if(id!=='masha')return;let s=$('#mashaPoisonReadout'),st=mashaPoisonState(0,clock);if(clip==='cast'&&star===3){let all=[0,1,2].map(i=>mashaPoisonState(i,clock));st=all.reduce((a,b)=>a.n>=b.n?a:b);s.textContent='Цілі: '+all.map(x=>x.n+'/5').join(' · ')+' | '+st.dps+' HP/с · AS −'+st.as+'% · лікування −'+st.heal+'%'}else s.textContent='Стаки '+st.n+'/5 · '+st.dps+' HP/с · AS −'+st.as+'% · лікування −'+st.heal+'% · '+st.remaining.toFixed(1)+' с · DoT '+st.damage.toFixed(0)+' HP';}
function mashaPoisonRun(){if(id!=='masha')return;training.enabled=true;training.cache='';setClip('attack');mashaPoisonDemo=true;clock=0;paused=false;$('#pause').textContent='Пауза';syncTraining();}
function mashaPoisonSet(v){mashaPoisonTier=Number(v);mashaPoisonDemo=false;mashaPoisonCleanseAt=Infinity;clock=0;if(id==='masha')mashaPoisonPanel()}
function mashaSchedule(){let q=clip==='cast',n=q&&star===3?3:(!q&&clip==='attack'&&mashaPoisonDemo?5:1),cycle=q?(n===3?1.25:1.55):1.24;return {q,n,cycle,release:cycle*.56,flight:q?.48:.35}}
function mashaDuration(){return ({idle:3.2,walk:1.04,attack:1.48,cast:star===3?4.25:2.55,hit:.56,stun:1.8,knock:1,jump:1.1,victory:2.8,death:1.9})[clip]||1.2}
function mashaEase(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function mashaMix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function mashaKey(u,keys){return mashaCurve(u,keys)}
function mashaKeyOld(u,keys){if(u<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(u<=keys[i][0])return mashaMix(keys[i-1][1],keys[i][1],mashaEase((u-keys[i-1][0])/(keys[i][0]-keys[i-1][0])));return keys[keys.length-1][1]}
function mashaArm(k,target,body,yaw){let W=viewer.W,I=viewer.jidx,origin=vfxPoint(body,k==='L'?-.30:.30,.40,0),d=target.map((v,i)=>v-origin[i]),dist=Math.hypot(...d)||.001,unit=d.map(v=>v/dist),len=clamp(dist,.06,.525),end=origin.map((v,i)=>v+unit[i]*len),a=.28,b=.25,along=(a*a-b*b+len*len)/(2*len),height=Math.sqrt(Math.max(0,a*a-along*along)),pole=vfxPoint(body,k==='L'?-.85:.85,.08,-.03).map((v,i)=>v-origin[i]),dot=pole.reduce((s,v,i)=>s+v*unit[i],0),perp=vfxNorm(pole.map((v,i)=>v-dot*unit[i])),elbow=origin.map((v,i)=>v+unit[i]*along+perp[i]*height);W[I['Arm'+k]]=mvTRS(origin,mvSwing([0,-1,0],vfxNorm(elbow.map((v,i)=>v-origin[i]))));W[I['Elbow'+k]]=mvTRS(elbow,mvSwing([0,-1,0],vfxNorm(end.map((v,i)=>v-elbow[i]))));W[I['Hand'+k]]=mvTRS(end,mvQeuler(-12,yaw,0));return end}
function mashaPose(t){if(mashaIdleTail(t))return;mashaPoseRaw(t)}
function mashaPoseRaw(t){let P=viewer.pose;for(let i=0;i<P.length;i++){P[i].r=(viewer.J[i].br||[0,0,0]).slice();P[i].t=[0,0,0];P[i].w=0}let p=n=>P[viewer.jidx[n]],r=(n,x,y,z)=>p(n).r=[x,y,z],tr=(n,x,y,z)=>p(n).t=[x,y,z],u=clamp(t/mashaDuration(),0,1),ang=u*Math.PI*2,s=Math.sin(ang),c=Math.cos(ang),bell=Math.sin(Math.PI*u),combat=clip==='attack'||clip==='cast',q=mashaSchedule(),idx=Math.min(q.n-1,Math.floor(t/q.cycle)),v=clamp((t-idx*q.cycle)/q.cycle,0,1),sign=(attackIndex+idx)%2?1:-1,yaw=0,right=[.44,.08,.19],left=[-.30,.05,.33],held=false;
r('Body',3*s,5*s,3.8*c);tr('Body',.018*s,.014*c,0);r('Head',4*c,9*s,-6*s);r('BraidL',7*s,0,5*c);r('BraidR',7*c,0,-5*s);r('Skirt',2*s,0,2*c);
if(clip==='walk'){let step=Math.sin(ang);tr('Root',0,.045*(1-Math.cos(2*ang)),0);for(let [k,d] of [['L',1],['R',-1]]){r('Hip'+k,29*step*d,0,4*d);r('Knee'+k,27*Math.max(0,-step*d),0,0);r('Boot'+k,-11*step*d,0,0)}right=[.43,.08+.04*c,.17+.18*step];r('Skirt',7*s,0,4*c);r('Head',-3*c,4*s,-3*s)}
if(combat){let k=mashaCurve(v,mashaDanceKeys(q.q,attackIndex+idx));yaw=k[0]*sign;tr('Root',k[2]*sign,k[1],k[3]);r('Root',0,yaw,0);let chest=mashaCurve(v,[[0,[0,0,0]],[.17,[12,-10,-6]],[.28,[17,-18,-9]],[.40,[-17,-15,8]],[.49,[-8,8,7]],[.56,[14,21,-10]],[.72,[9,-10,7]],[.86,[-7,-6,-5]],[1,[0,0,0]]]);r('Body',chest[0],chest[1]*sign,chest[2]*sign);tr('Body',.025*Math.sin(v*6.283)*sign,-.04*Math.sin(v*Math.PI)*Math.sin(v*Math.PI),.025*Math.sin(v*Math.PI));r('Head',mashaCurve(v,[[0,[0]],[.24,[19]],[.40,[-10]],[.56,[-3]],[.78,[6]],[1,[0]]])[0],clamp(-yaw*.54-chest[1]*sign,-38,38),-5*Math.sin(v*6.283)*sign);
let spin=Math.sin(v*Math.PI),step=Math.sin(v*2*Math.PI);r('HipL',-22*spin,0,-10*step);r('KneeL',30*Math.max(0,step),0,0);r('HipR',18*spin,0,10*step);r('KneeR',35*Math.max(0,-step),0,0);r('BootL',-8*step,0,0);r('BootR',8*step,0,0);r('Skirt',-7*step,16*spin*sign,10*spin*sign);r('BraidL',-15*spin,0,17*spin*sign);r('BraidR',-12*spin,0,19*spin*sign);
left=mashaKey(v,[[0,left],[.12,left],[.24,[-.08,.18,.29]],[.34,[-.16,.13,.31]],[.56,[-.31,.10,.27]],[1,left]]);right=mashaCurve(v,[[0,[.43,.08,.19]],[.12,[.24,.09,.30]],[.24,[.02,.08,.35]],[.32,[.29,.25,.21]],[.41,[.49,.53,-.17]],[.49,[.46,.57,.03]],[.56,[.16,.44,.47]],[.65,[.10,.21,.43]],[.78,[.52,.13,.22]],[1,[.43,.08,.19]]]);held=v>=.24&&v<.56}
if(clip==='hit'||clip==='knock'){r('Body',-25*bell,0,10*bell);tr('Root',0,.12*bell,-.27*bell);right=[.48,.10,-.13*bell]}
if(clip==='stun'){r('Head',10*s,10*c,13*s);r('Body',5*c,0,5*s)}
if(clip==='jump'||clip==='victory'){tr('Root',0,(clip==='jump'?.65:.27)*Math.abs(Math.sin(Math.PI*u*(clip==='victory'?2:1))),0);right=[.38,.29+.47*bell,.12];r('HipL',-26*bell,0,-10*bell);r('KneeL',35*bell,0,0);r('Skirt',7*s,0,6*c)}
if(clip==='death'){r('Root',0,0,-83*mashaEase(u));tr('Root',0,.04*bell,0);right=[.70,.10,.05]}
let blink=clip==='idle'||clip==='walk'?Math.max(0,1-Math.abs(u-.68)/.025):0;for(let k of ['L','R'])tr('Eye'+k,0,-.025*blink,-.12*blink);mashaSecondary(t,r,tr,combat,v,sign,idx);viewer.amb=t;viewer._fk(0);let W=viewer.W,I=viewer.jidx,B=W[I.Body],l=mashaArm('L',vfxPoint(B,...left),B,yaw);let bSwing=combat?Math.sin(v*Math.PI)*Math.sin(v*6.283):Math.sin(ang)*.28;W[I.Basket]=mvTRS([l[0],l[1]-.02,l[2]+.025],mvQeuler(-7*bSwing,yaw*.82,9*bSwing*sign));let target=vfxPoint(B,...right);
if(combat&&v>.14&&v<.32){let grab=vfxPoint(W[I.Basket],.13,-.10,-.04),weight=mashaEase((v-.14)/.10)*(1-mashaEase((v-.24)/.08));target=mashaMix(target,grab,weight)}let hand=mashaArm('R',target,B,yaw);let mat=mvTRS(held?[hand[0],hand[1]-.048,hand[2]+.055]:[0,-3,0],mvQeuler(0,yaw,0));W[I.Pie]=mat;mashaFeet(t)}
function mashaThrowOrigin(t){let key=[star,clip,attackIndex,t].join('/'),cache=viewer._mashaOrigin;if(cache&&cache.key===key)return cache.p;let pose=viewer.pose,W=viewer.W,amb=viewer.amb;viewer.pose=viewer._emptyPose();viewer.W=new Array(viewer.J.length);mashaPose(t-.0001);let p=vfxPoint(viewer.W[viewer.jidx.Pie],0,0,0);viewer.pose=pose;viewer.W=W;viewer.amb=amb;viewer._mashaOrigin={key,p};return p}
function mashaDest(i){let sc=mashaSchedule(),side=sc.n===3?i-1:0;return [side*1.35,1.28,trainingDistance()-side*.80]}
function mashaImpact(i){let p=mashaDest(i);return [p[0],p[1],p[2]-.32]}
function mashaContact(){if(!training.enabled||!['attack','cast'].includes(clip))return null;let sc=mashaSchedule(),i=Math.max(0,Math.min(sc.n-1,Math.floor((clock-sc.release-sc.flight)/sc.cycle)));return {time:i*sc.cycle+sc.release+sc.flight,point:mashaImpact(i)}}
function mashaPastry(p,u,q){let size=q?.29:.18,rot=mvQeuler(30+u*360,20+u*160,12*Math.sin(u*6.28)),mat=mvTRS(p,rot);for(let [y,w,d,c] of [[-.075,.72,.69,'#9b4e23'],[-.043,.97,.82,'#d48b35'],[0,1,.89,'#eaa750'],[.044,.85,.77,'#f5c673'],[.078,.61,.55,'#ffd991']])vfxP(vfxPoint(mat,0,y*size*4,0),size,c,.12,[size*w,size*.18,size*d],rot);for(let k=0;k<3;k++)vfxP(vfxPoint(mat,(k-1)*size*.20,size*.40,0),size*.12,q?'#c16ce2':'#9e562d',q?.5:0,[size*.10,size*.045,size*.23],rot)}
function mashaBlast(dest,b,q,i){let dur=q?.84:.28,u=b/dur;if(u<0||u>=1)return;let fade=1-u,rad=(q?1.05:.29)*Math.pow(u,.57),hot=1-mashaEase(u/.29),col=['#fff2b1','#ffd16b','#f79438','#c8642b'];
if(hot>.01){vfxP(dest,(q?.32:.13)*hot,'#fff0b0',.85,[(q?.55:.23)*hot,(q?.48:.19)*hot,(q?.50:.23)*hot]);for(let k=0;k<9;k++){let a=k*2.39996;let p=[dest[0]+Math.cos(a)*rad*.52,dest[1]+Math.sin(a*1.7)*rad*.4,dest[2]+Math.sin(a)*rad*.52];vfxP(p,.18*hot*(q?1:.5),col[k%3],.65)}}
if(q&&u<.52){let f=1-mashaEase(u/.52),r=.13+rad*.50;for(let k=0;k<12;k++){let a=k*2.399963,yy=(k%4-1.5)/2,p=[dest[0]+Math.cos(a)*r,dest[1]+yy*r+u*.36,dest[2]+Math.sin(a)*r],w=(.16+.13*Math.sin(Math.PI*u/.52))*f;vfxP(p,w,k%3===0?'#ffe9a1':k%3===1?'#eea343':'#d9652a',.46,[w*1.2,w*1.5,w*1.15],mvQeuler(k*19+u*110,k*27,0));}for(let k=0;k<6;k++){let a=k*Math.PI/3,p=[dest[0]+Math.cos(a)*rad*.7,dest[1]+.13,dest[2]+Math.sin(a)*rad*.7];fxLine(p,[p[0]+.15*Math.cos(a),p[1]+.22+u*.25,p[2]+.15*Math.sin(a)],.064*f,'#ffb255',.5)}}
let n=q?18:8;for(let k=0;k<n;k++){let a=k*2.39996+i*.4,speed=.45+(k%5)*.11,p=[dest[0]+Math.cos(a)*rad*speed,dest[1]+(q?.8:.26)*Math.sin(Math.PI*u)*(k%4+1)/4-.35*u*u,dest[2]+Math.sin(a)*rad*speed],w=(q?.085:.045)*fade;vfxP(p,w,k%3===0?'#ab612a':col[k%4],k%3===0?0:.45,[w*1.6,w,w*.8],mvQeuler(u*240+k*13,0,k*27));if(q&&k%3===0)fxLine(p,[p[0]-.13*Math.cos(a),p[1]-.10,p[2]-.13*Math.sin(a)],w*.34,'#ffd28c',.7)}
if(q){let ground=.055,ring=rad*1.16;for(let k=0;k<18;k++){let a=k*Math.PI*2/18,b=(k+1)*Math.PI*2/18;fxLine([dest[0]+Math.cos(a)*ring,ground,dest[2]+Math.sin(a)*ring],[dest[0]+Math.cos(b)*ring,ground,dest[2]+Math.sin(b)*ring],.052*fade,'#f5aa53',.65)}if(u>.10)for(let k=0;k<12;k++){let a=k*2.39996,r=rad*(.37+(k%4)*.15),p=[dest[0]+Math.cos(a)*r,.20+(k%3)*.10+u*.36,dest[2]+Math.sin(a)*r],w=.14*(1-u*.75);vfxP(p,w,star>=2?(k%2?'#724476':'#a66ac1'):(k%2?'#784a36':'#a76d42'),.10,[w*1.7,w,w*1.6])}}
}
function mashaVFX(){mashaPoisonFX();mashaCharge(clock);if(!['attack','cast'].includes(clip)){if(clip==='idle'&&star>1)for(let i=0;i<4;i++){let a=clock*2+i*1.57,p=vfxPoint(viewer.W[viewer.jidx.Basket],.20*Math.cos(a),-.08+.05*Math.sin(a*2),.20*Math.sin(a));vfxP(p,.022,'#c38bdf',.4)}return}let sc=mashaSchedule();for(let i=0;i<sc.n;i++){let release=i*sc.cycle+sc.release,age=clock-release,b=age-sc.flight,dest=mashaImpact(i);if(age>=0&&age<sc.flight){let start=mashaThrowOrigin(release),u=age/sc.flight,pt=k=>[start[0]+(dest[0]-start[0])*k,start[1]+(dest[1]-start[1])*k+Math.sin(k*Math.PI)*(sc.q?.71:.36),start[2]+(dest[2]-start[2])*k];let p=pt(u);mashaPieV5(p,u,sc.q);for(let k=1;k<=5;k++){let a=Math.max(0,u-k*.048),b=Math.max(0,u-(k-1)*.048),w=(sc.q?.049:.025)*(1-k*.13);fxLine(pt(a),pt(b),w,k%2?'#f8cb7d':'#e7a54c',.65);if(sc.q){let p=pt(a);vfxP([p[0]+.065*Math.sin(k*2.4+u*8),p[1]+.035,p[2]+.035],.026*(1-k*.12),k%2?'#bf77df':'#f1bc72',.5)}}}if(b>=0)mashaExplosionV6(dest,b,sc.q,i)}}
function mashaTrainingVisuals(){if(!training.enabled)return [];let sc=mashaSchedule(),n=clip==='cast'?sc.n:1,out=[];for(let i=0;i<n;i++){let dest=mashaDest(i),age=clock-(i*sc.cycle+sc.release+sc.flight),hit=['attack','cast'].includes(clip)&&age>=0&&age<.28,k=hit?Math.sin(age*40)*.07*(1-age/.28):0;for(let b of dummyBoxesBase(dest[2]))out.push({p:[b.c[0]+dest[0]+(b.base?0:k),b.c[1],b.c[2]],s:Math.max(...b.s),scale:b.s,col:hit&&b.hit?'#e7a75b':b.col,em:hit&&b.hit?.18:0})}return out}
function clipDuration(){if(id==='masha')return mashaPreviewDuration();if(id==='duckhealer')return duckDuration();if(id==='ivasyk')return ivaDuration();if(id==='ramrider')return ramDuration();if(id==='sirko')return sirkoDuration();if(id==='fox')return foxDuration();if(id==='bull')return bullDuration();if(id==='goats')return goatsDuration();if(id==='crayfish')return crayDuration();if(id==='frog')return frogDuration();if(id==="hare")return hareDuration();if(id==='mouse')return mouseDuration();return id==='kolobok'?koloDuration():id==='zmey'?durations[clip]:clip==='cast'?WQ.end:clip==='idle'?3:DOM_CLIPS[clip].dur}
function syncTimeline(){let D=clipDuration(),f=Math.round((forgeNativeLoop()?clock%D:Math.min(clock,D))*30),max=Math.round(D*30);$('#seek').max=max;$('#seek').value=Math.min(f,max);$('#timecode').textContent=(Math.min(f,max)/30).toFixed(2)+' / '+D.toFixed(2);let p=Math.min(1,f/(max||1)),phase=id==='mouse'&&clip==='attack'?(['ДІАГОНАЛЬНИЙ РІЗ','ЗВОРОТНИЙ РІЗ','КОЛЮЧИЙ ВИПАД'][mouseAttackVariant()]+' · '+(clock<.2?'ЗАМАХ':clock<.46?'УДАР':'ПОВЕРНЕННЯ В СТІЙКУ')):id==='mouse'&&clip==='death'?(clock<.34?'ПОХИТНУЛАСЬ':clock<.98?'НА КОЛІНО / ВИПУСКАЄ ЗБРОЮ':clock<1.58?'ПАДІННЯ ВПЕРЕД':'ЗАВМИРАЄ'):id==='mouse'&&clip==='victory'?(clock<.70?'ОГЛЯД':clock<1.65?'ФЛОРИШ КИНДЖАЛАМИ':clock<2.75?'САЛЮТ':'ПЕРЕМОЖНА ПОЗА'):id==='mouse'&&clip==='cast'?((t)=>t<.20?'ХОВАЄ КИНДЖАЛ':t<.39?'ДІСТАЄ КРИСТАЛ':t<.65?'ЗАМАХ ЧЕРЕЗ ПЛЕЧЕ':t<.73?'КИДОК':t<1.06?'ПОЛІТ':t<1.17?'ДІСТАЄ КИНДЖАЛ':'БОЙОВА СТІЙКА')(mouseCastLocal(clock)):id==='kolobok'&&clip==='cast'?(clock<.40?'ЗГОРТАННЯ':clock<1.58?'ТАРАН':star>1&&clock<2.53?'РИКОШЕТ':'ВІДНОВЛЕННЯ'):id==='kolobok'&&clip==='attack'?(clock<.26?'ЗАМАХ':clock<.69?'СЕРІЯ ВИПАДІВ':'ВІДНОВЛЕННЯ'):id==='zmey'&&clip==='attack'?(p<shotRelease('C')?'ЗАРЯД': 'ЗАЛП '+dragonHeads().filter(head=>p>=shotRelease(head)).length+'/'+star):id==='vovkulaka'&&clip==='cast'?(clock<WQ.roarEnd?'РИК':clock<WQ.launch?'ПРИСІДАННЯ':clock<WQ.land?'СТРИБОК':clock<WQ.recover?'УДАР / ПРИЗЕМЛЕННЯ':'КРОВОТЕЧА / ВІДНОВЛЕННЯ'):(clip==='attack'||clip==='cast')?(p<.30?'ЗАМАХ':p<.48?'ВИКИД':p<.80?'АКТИВНА ФАЗА':'ВІДНОВЛЕННЯ'):clips[clip].toUpperCase();$('#phase').textContent='КАДР '+Math.min(f,max)+' / '+max+' · '+phase}
function seekTo(t){if(!viewer)return;let D=clipDuration();paused=true;$('#pause').textContent='Грати';clock=clamp(t,0,D);amb=clock;particles=[];spawned=false;flash=0;viewer._forgeTransition=null;forgeSamplePose(clock,D,false);forgeSampleEffects(0,clock,D,false);syncTimeline();syncTraining()}
function syncMouseLab(){
 const panel=$('#mouseLab');if(!panel)return;panel.hidden=id!=='mouse';if(id!=='mouse'||!viewer)return;
 let hero=25,target=60,labels=[];const ev=mouseCombatEvents(clock);
 for(const e of ev){if(e.type==='manaSteal'){hero+=e.amount;target-=e.amount;labels.push('P · КРАДІЖКА +'+e.amount+' / −'+e.amount);}else if(e.type==='manaBurn'){target-=e.amount;labels.push('Q · СПАЛЕННЯ −'+e.amount);}else if(e.type==='isolatedBonus')labels.push('P · БОНУС ІЗОЛЯЦІЇ (поріг '+e.level+')');else if(e.type==='repeatCrystal')labels.push('Q · ПОВТОР ПІСЛЯ ДОБИВАННЯ');else if(e.type==='crystalHit')labels.push('Q · ВЛУЧАННЯ КРИСТАЛА');else if(e.type==='hit')labels.push('УДАР · КОНТАКТ');}
 $('#mouseHeroMana').value=hero;$('#mouseTargetMana').value=Math.max(0,target);$('#mouseHeroManaText').textContent='Мишка · '+hero+' / 65';$('#mouseTargetManaText').textContent='Манекен · '+Math.max(0,target)+' / 100';
 const el=$('#mouseEvents'),message=labels.join('  |  ');let result=message||(!training.enabled?'Увімкніть манекен для перевірки':!['attack','cast'].includes(clip)?'Оберіть тест':clock>=clipDuration()-.02?'ПРОМАХ · пасивка не спрацювала':'Очікування контакту');
 if(clip==='attack'&&ev.length&&!training.mouseIsolated)result+='  |  P · ціль не ізольована';
 if(clip==='attack'&&ev.length&&training.mouseIsolated&&training.mouseAlliance<3)result+='  |  крадіжка неактивна (потрібен поріг 3)';
 if(el.textContent!==result)el.textContent=result;
}
function mouseTest(c,alliance){training.enabled=true;training.preset='auto';$('#dummyPreset').value='auto';training.cache='';if(alliance!==null){training.mouseAlliance=alliance;$('#mouseAlliance').value=String(alliance);}if(alliance!==null){training.mouseIsolated=alliance===3;$('#mouseIsolated').checked=training.mouseIsolated;}setClip(c);}

id=heroId;
viewer=new SoftViewer({getContext:()=>({})},structuredClone(model));
training.enabled=false;
const validClips=Object.keys(clips);
function configure(opts={}){
 star=opts.star??1; if(![1,2,3].includes(star))throw Error('Invalid star');
 clip=opts.clip??'idle'; if(!validClips.includes(clip))throw Error('Invalid clip');
 viewer.star=star; viewer.clip=clip; viewer.atk=opts.attackVariant??0; attackIndex=viewer.atk;
 training.enabled=!!opts.training; training.preset=opts.preset??'auto'; training.distance=opts.distance??3.6; training.mouseAlliance=opts.allianceTier??1; training.mouseIsolated=opts.isolated===true; training.mouseKill=opts.killed===true; training.mouseHitConfirmed=opts.hitConfirmed===true; training.mouseTargetMana=opts.targetMana??60; training.mouseHeroMana=opts.heroMana??25;
}
return {
 clips:validClips,
 duration(name='idle',rank=1){configure({clip:name,star:rank});return clipDuration();},
 cycleDuration(name='idle',rank=1){configure({clip:name,star:rank});const d=clipDuration();return d+(clip!=='death'&&!forgeNativeLoop()?forgeBridge(d):0);},
 sample(opts={}){
 configure(opts); const d=clipDuration(),t=opts.time??0; if(!Number.isFinite(t))throw Error('Invalid time');
 const repeat=opts.loop===true&&clip!=='death'&&!forgeNativeLoop(),cycle=d+(repeat?forgeBridge(d):0);clock=forgeNativeLoop()||repeat?((t%cycle)+cycle)%cycle:Math.max(0,Math.min(d,t));amb=clock;viewer.amb=clock;
 shotCache={key:'',socket:null}; particles=[]; flash=0;
 forgeSamplePose(clock,d,repeat);
 forgeSampleEffects(0,clock,d,repeat);
 return {id,star,clip,time:clock,duration:d,joints:viewer.J.map((j,i)=>({name:j.n,matrix:Array.from(viewer.W[i])})),particles:structuredClone(particles),flash,events:id==='ramrider'?ramEvents(clock):id==='sirko'?sirkoEvents(clock):id==='mouse'?mouseCombatEvents(clock):id==='hare'?hareEvents(clock):id==='goats'?goatsEvents(clock):id==='crayfish'?crayEvents(clock):id==='fox'?foxEvents(clock):id==='bull'?bullEvents(clock):id==='frog'?frogEvents(clock):[]};
 },
 parts(rank=1){if(![1,2,3].includes(rank))throw Error('Invalid star');return model.parts.filter(p=>!p.st||(rank>=p.st[0]&&rank<=p.st[1]));}
};

}
