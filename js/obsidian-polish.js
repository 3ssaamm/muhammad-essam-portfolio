(function () {
  var reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.documentElement.setAttribute("data-h1", "serif");
  document.documentElement.setAttribute("data-particles", "liquid");

  var glReady = false;
  var wakeFallback = function () {};

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function parseColor(value) {
    var text = String(value || "").trim();
    var hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
    if (!hex) return [1, 1, 1];
    var full = hex[1].length === 3 ? hex[1].replace(/./g, function (d) { return d + d; }) : hex[1];
    return [
      parseInt(full.slice(0, 2), 16) / 255,
      parseInt(full.slice(2, 4), 16) / 255,
      parseInt(full.slice(4, 6), 16) / 255
    ];
  }

  function toLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function buildPalette(colors, size) {
    var values = colors.map(function (c) { return parseColor(c).map(toLinear); });
    var data = new Uint8Array(size * 4);
    for (var i = 0; i < size; i++) {
      var t = clamp((i / (size - 1)) * values.length - 0.5, 0, values.length - 1);
      var from = Math.min(Math.floor(t), Math.max(values.length - 2, 0));
      var to = Math.min(from + 1, values.length - 1);
      var k = t - from;
      var eased = k * k * (3 - 2 * k);
      for (var ch = 0; ch < 3; ch++) {
        var val = values[from][ch] + (values[to][ch] - values[from][ch]) * eased;
        data[i * 4 + ch] = Math.round(clamp(val, 0, 1) * 255);
      }
      data[i * 4 + 3] = 255;
    }
    return data;
  }

  var sharedPtr = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.46,
    dx: 0,
    dy: 0,
    inside: false,
    ready: false
  };

  window.addEventListener("pointermove", function (e) {
    if (!sharedPtr.ready) {
      sharedPtr.x = e.clientX;
      sharedPtr.y = e.clientY;
      sharedPtr.ready = true;
    } else {
      sharedPtr.dx = sharedPtr.dx * 0.68 + (e.clientX - sharedPtr.x) * 0.32;
      sharedPtr.dy = sharedPtr.dy * 0.68 + (e.clientY - sharedPtr.y) * 0.32;
      sharedPtr.x = e.clientX;
      sharedPtr.y = e.clientY;
    }
    sharedPtr.inside = true;
  }, { passive: true });

  window.addEventListener("pointerleave", function () {
    sharedPtr.inside = false;
  });

  // ---------------------------------------------------------------------------
  // 1. Locked Liquid Ether (WebGL2 Navier-Stokes Velocity Fluid)
  //    Adapted from DavidHDev/react-bits LiquidEther (MIT + Commons Clause)
  //    Contrast-safe emerald palette rendered strictly behind frosted cards.
  // ---------------------------------------------------------------------------
  function initLiquidEther(stage) {
    if (reducedMotion || !stage) return;

    var canvas = document.createElement("canvas");
    canvas.id = "cursor-fx-gl";
    canvas.className = "cursor-fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    stage.appendChild(canvas);

    var gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance"
    });

    if (
      !gl ||
      (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float"))
    ) {
      document.documentElement.setAttribute("data-gl-fallback", "1");
      return;
    }

    var PIXEL_BUDGET = 2.0e6;
    var MAX_CELLS = 110000;
    var PRESSURE_STEPS = 24;
    var PALETTE_SIZE = 256;
    var COLORS = ["#022c22", "#047857", "#10b981", "#34d399"];
    var INTENSITY = 1.65;
    var FORCE = 26;
    var RADIUS = 108;
    var PERSISTENCE = 0.64;
    var VISCOSITY = 0.08;
    var RESOLUTION = 0.48;

    var VERT =
      "#version 300 es\n" +
      "const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));\n" +
      "out vec2 vUv;\n" +
      "void main() {\n" +
      "  vUv = corners[gl_VertexID] * 0.5 + 0.5;\n" +
      "  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);\n" +
      "}";

    var HDR =
      "#version 300 es\n" +
      "precision highp float;\n" +
      "precision highp sampler2D;\n" +
      "in vec2 vUv;\n" +
      "out vec4 fragColor;\n" +
      "uniform vec2 uTexel;\n";

    var SPLAT = HDR +
      "uniform sampler2D uVelocity;\n" +
      "uniform vec2 uSize;\n" +
      "uniform vec4 uSegment;\n" +
      "uniform vec2 uForce;\n" +
      "uniform float uRadius;\n" +
      "float segment(vec2 p, vec2 a, vec2 b) {\n" +
      "  vec2 ab = b - a;\n" +
      "  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);\n" +
      "  return length(p - a - ab * t);\n" +
      "}\n" +
      "void main() {\n" +
      "  float d = segment(vUv * uSize, uSegment.xy, uSegment.zw) / uRadius;\n" +
      "  vec2 velocity = texture(uVelocity, vUv).xy + uForce * exp(-d * d * 5.6);\n" +
      "  fragColor = vec4(velocity, 0.0, 1.0);\n" +
      "}";

    var SMOOTH = HDR +
      "uniform sampler2D uVelocity;\n" +
      "uniform float uAmount;\n" +
      "void main() {\n" +
      "  vec2 center = texture(uVelocity, vUv).xy;\n" +
      "  vec2 around =\n" +
      "    texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).xy +\n" +
      "    texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).xy +\n" +
      "    texture(uVelocity, vUv - vec2(0.0, uTexel.y)).xy +\n" +
      "    texture(uVelocity, vUv + vec2(0.0, uTexel.y)).xy;\n" +
      "  fragColor = vec4(mix(center, around * 0.25, uAmount), 0.0, 1.0);\n" +
      "}";

    var DIVERGENCE = HDR +
      "uniform sampler2D uVelocity;\n" +
      "void main() {\n" +
      "  float left = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;\n" +
      "  float right = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).x;\n" +
      "  float down = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).y;\n" +
      "  float up = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).y;\n" +
      "  if (vUv.x - uTexel.x < 0.0) left = 0.0;\n" +
      "  if (vUv.x + uTexel.x > 1.0) right = 0.0;\n" +
      "  if (vUv.y - uTexel.y < 0.0) down = 0.0;\n" +
      "  if (vUv.y + uTexel.y > 1.0) up = 0.0;\n" +
      "  fragColor = vec4(0.5 * (right - left + up - down), 0.0, 0.0, 1.0);\n" +
      "}";

    var EDGE =
      "float pressureAt(sampler2D field, vec2 uv) {\n" +
      "  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));\n" +
      "  return texture(field, uv).x * inside.x * inside.y;\n" +
      "}\n";

    var PRESSURE = HDR +
      "uniform sampler2D uPressure;\n" +
      "uniform sampler2D uDivergence;\n" +
      EDGE +
      "void main() {\n" +
      "  vec2 reach = uTexel * 2.0;\n" +
      "  float sum =\n" +
      "    pressureAt(uPressure, vUv - vec2(reach.x, 0.0)) +\n" +
      "    pressureAt(uPressure, vUv + vec2(reach.x, 0.0)) +\n" +
      "    pressureAt(uPressure, vUv - vec2(0.0, reach.y)) +\n" +
      "    pressureAt(uPressure, vUv + vec2(0.0, reach.y));\n" +
      "  fragColor = vec4(sum * 0.25 - texture(uDivergence, vUv).x, 0.0, 0.0, 1.0);\n" +
      "}";

    var PROJECT = HDR +
      "uniform sampler2D uPressure;\n" +
      "uniform sampler2D uVelocity;\n" +
      EDGE +
      "void main() {\n" +
      "  float left = pressureAt(uPressure, vUv - vec2(uTexel.x, 0.0));\n" +
      "  float right = pressureAt(uPressure, vUv + vec2(uTexel.x, 0.0));\n" +
      "  float down = pressureAt(uPressure, vUv - vec2(0.0, uTexel.y));\n" +
      "  float up = pressureAt(uPressure, vUv + vec2(0.0, uTexel.y));\n" +
      "  vec2 velocity = texture(uVelocity, vUv).xy - 0.5 * vec2(right - left, up - down);\n" +
      "  fragColor = vec4(velocity, 0.0, 1.0);\n" +
      "}";

    var ADVECT = HDR +
      "uniform sampler2D uVelocity;\n" +
      "uniform vec2 uStep;\n" +
      "uniform float uKeep;\n" +
      "vec2 at(vec2 uv) {\n" +
      "  vec2 outside = max(-uv, uv - 1.0) / uTexel;\n" +
      "  float open = clamp(1.0 - max(outside.x, outside.y) / 1.5, 0.0, 1.0);\n" +
      "  return texture(uVelocity, uv).xy * open;\n" +
      "}\n" +
      "void main() {\n" +
      "  vec2 start = vUv - at(vUv) * uStep;\n" +
      "  vec2 back = start + at(start) * uStep;\n" +
      "  vec2 corrected = vUv - (back - vUv) * 0.5;\n" +
      "  vec2 origin = corrected - at(corrected) * uStep;\n" +
      "  vec2 a = at(origin + vec2(-0.5, -0.5) * uTexel);\n" +
      "  vec2 b = at(origin + vec2(0.5, -0.5) * uTexel);\n" +
      "  vec2 c = at(origin + vec2(-0.5, 0.5) * uTexel);\n" +
      "  vec2 d = at(origin + vec2(0.5, 0.5) * uTexel);\n" +
      "  vec2 velocity = clamp(at(origin), min(min(a, b), min(c, d)), max(max(a, b), max(c, d)));\n" +
      "  fragColor = vec4(velocity * uKeep, 0.0, 1.0);\n" +
      "}";

    var DISPLAY = HDR +
      "uniform sampler2D uVelocity;\n" +
      "uniform sampler2D uPalette;\n" +
      "uniform vec2 uSimSize;\n" +
      "uniform float uSpeedScale;\n" +
      "vec2 velocityAt(vec2 uv) {\n" +
      "  vec2 st = uv * uSimSize - 0.5;\n" +
      "  vec2 i = floor(st);\n" +
      "  vec2 f = st - i;\n" +
      "  vec2 f2 = f * f;\n" +
      "  vec2 f3 = f2 * f;\n" +
      "  vec2 w0 = (-f3 + 3.0 * f2 - 3.0 * f + 1.0) / 6.0;\n" +
      "  vec2 w1 = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0;\n" +
      "  vec2 w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) / 6.0;\n" +
      "  vec2 w3 = f3 / 6.0;\n" +
      "  vec2 g0 = w0 + w1;\n" +
      "  vec2 g1 = w2 + w3;\n" +
      "  vec2 h0 = (i - 0.5 + w1 / g0) / uSimSize;\n" +
      "  vec2 h1 = (i + 1.5 + w3 / g1) / uSimSize;\n" +
      "  vec2 a = texture(uVelocity, vec2(h0.x, h0.y)).xy;\n" +
      "  vec2 b = texture(uVelocity, vec2(h1.x, h0.y)).xy;\n" +
      "  vec2 c = texture(uVelocity, vec2(h0.x, h1.y)).xy;\n" +
      "  vec2 d = texture(uVelocity, vec2(h1.x, h1.y)).xy;\n" +
      "  return g0.y * (g0.x * a + g1.x * b) + g1.y * (g0.x * c + g1.x * d);\n" +
      "}\n" +
      "void main() {\n" +
      "  float speed = length(velocityAt(vUv)) * uSpeedScale;\n" +
      "  float level = speed < 0.75 ? speed : 0.75 + 0.25 * tanh((speed - 0.75) * 4.0);\n" +
      "  vec3 ink = texture(uPalette, vec2(level, 0.5)).rgb;\n" +
      "  float hot = 1.0 - exp(-max(speed - 0.75, 0.0) * 1.15);\n" +
      "  ink = mix(ink, min(ink * 1.22, vec3(0.35, 0.88, 0.68)), hot * 0.45);\n" +
      "  float alpha = clamp(level * 0.56, 0.0, 0.58);\n" +
      "  vec3 color = ink * alpha;\n" +
      "  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));\n" +
      "  color += (grain - 0.5) / 255.0 * step(0.002, alpha);\n" +
      "  fragColor = vec4(clamp(color, vec3(0.0), vec3(alpha)), alpha);\n" +
      "}";

    function compile(type, source) {
      var shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    function link(frag) {
      var vs = compile(gl.VERTEX_SHADER, VERT);
      var fs = compile(gl.FRAGMENT_SHADER, frag);
      var prog = vs && fs ? gl.createProgram() : null;
      if (!vs || !fs || !prog) return null;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return null;
      }
      var uniforms = {};
      var count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < count; i++) {
        var info = gl.getActiveUniform(prog, i);
        if (info) uniforms[info.name] = gl.getUniformLocation(prog, info.name);
      }
      return { program: prog, uniforms: uniforms };
    }

    var programs = {
      splat: link(SPLAT),
      smooth: link(SMOOTH),
      divergence: link(DIVERGENCE),
      pressure: link(PRESSURE),
      project: link(PROJECT),
      advect: link(ADVECT),
      display: link(DISPLAY)
    };

    if (
      !programs.splat ||
      !programs.smooth ||
      !programs.divergence ||
      !programs.pressure ||
      !programs.project ||
      !programs.advect ||
      !programs.display
    ) {
      document.documentElement.setAttribute("data-gl-fallback", "1");
      return;
    }

    glReady = true;
    var vao = gl.createVertexArray();
    var size = { width: 1, height: 1 };
    var grid = { width: 0, height: 0 };
    var targets = {};
    var splats = [];
    var puffs = [];
    var ptr = { x: 0, y: 0, fromX: 0, fromY: 0, ready: false, moved: false, last: 0 };
    var opening = { active: true, time: 0 };
    var energy = 1;
    var raf = 0;
    var last = 0;
    var lost = false;
    var pageVisible = document.visibilityState !== "hidden";

    var paletteTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, paletteTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PALETTE_SIZE, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildPalette(COLORS, PALETTE_SIZE));

    function makeTarget(w, h, ch) {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        ch === 2 ? gl.RG16F : gl.R16F,
        w,
        h,
        0,
        ch === 2 ? gl.RG : gl.RED,
        gl.HALF_FLOAT,
        null
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { texture: tex, framebuffer: fb };
    }

    function dropTargets() {
      Object.keys(targets).forEach(function (k) {
        gl.deleteTexture(targets[k].texture);
        gl.deleteFramebuffer(targets[k].framebuffer);
        delete targets[k];
      });
    }

    function resize() {
      var w = Math.max(1, window.innerWidth);
      var h = Math.max(1, window.innerHeight);
      var ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (w * h)));
      var cw = Math.max(1, Math.round(w * ratio));
      var ch = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      size.width = w;
      size.height = h;
      var base = RESOLUTION * 0.5;
      var scale = base * Math.min(1, Math.sqrt(MAX_CELLS / (w * h * base * base)));
      var gw = clamp(Math.round(w * scale), 16, 768);
      var gh = clamp(Math.round(h * scale), 16, 768);
      if (gw === grid.width && gh === grid.height) return;
      dropTargets();
      grid.width = gw;
      grid.height = gh;
      targets.velocity = makeTarget(gw, gh, 2);
      targets.velocityNext = makeTarget(gw, gh, 2);
      targets.divergence = makeTarget(gw, gh, 1);
      targets.pressure = makeTarget(gw, gh, 1);
      targets.pressureNext = makeTarget(gw, gh, 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function swap(a, b) {
      var tmp = targets[a];
      targets[a] = targets[b];
      targets[b] = tmp;
    }

    function bindTex(unit, tex, loc) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc, unit);
    }

    function run(entry, out, bindFn) {
      gl.useProgram(entry.program);
      gl.uniform2f(entry.uniforms.uTexel, 1 / grid.width, 1 / grid.height);
      bindFn(entry.uniforms);
      gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.framebuffer : null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function keepFor(persistence, dt) {
      return Math.pow(0.5, dt / (0.35 + persistence * persistence * 10));
    }

    function addStroke(from, to, dt, scale, radius) {
      splats.push({
        ax: from[0],
        ay: from[1],
        bx: to[0],
        by: to[1],
        vx: clamp(((to[0] - from[0]) / dt) * scale, -6000, 6000),
        vy: clamp(((to[1] - from[1]) / dt) * scale, -6000, 6000),
        radius: radius
      });
    }

    function openingArc(t) {
      var k = clamp(t / 1.25, 0, 1);
      var eased = 1 - Math.pow(1 - k, 3);
      var angle = -0.8 + eased * 3.1;
      var rx = size.width * 0.24;
      var ry = size.height * 0.16;
      return [
        size.width * 0.48 + Math.cos(angle) * rx,
        size.height * 0.56 + Math.sin(angle) * ry
      ];
    }

    function simulate(dt) {
      gl.viewport(0, 0, grid.width, grid.height);
      for (var s = 0; s < splats.length; s++) {
        var sp = splats[s];
        run(programs.splat, targets.velocityNext, function (u) {
          bindTex(0, targets.velocity.texture, u.uVelocity);
          gl.uniform2f(u.uSize, size.width, size.height);
          gl.uniform4f(u.uSegment, sp.ax, sp.ay, sp.bx, sp.by);
          gl.uniform2f(u.uForce, sp.vx, sp.vy);
          gl.uniform1f(u.uRadius, sp.radius);
        });
        swap("velocity", "velocityNext");
      }
      splats.length = 0;

      run(programs.smooth, targets.velocityNext, function (u) {
        bindTex(0, targets.velocity.texture, u.uVelocity);
        gl.uniform1f(u.uAmount, VISCOSITY * 3.2 * 0.9);
      });
      swap("velocity", "velocityNext");

      run(programs.divergence, targets.divergence, function (u) {
        bindTex(0, targets.velocity.texture, u.uVelocity);
      });

      for (var i = 0; i < PRESSURE_STEPS; i++) {
        run(programs.pressure, targets.pressureNext, function (u) {
          bindTex(0, targets.pressure.texture, u.uPressure);
          bindTex(1, targets.divergence.texture, u.uDivergence);
        });
        swap("pressure", "pressureNext");
      }

      run(programs.project, targets.velocityNext, function (u) {
        bindTex(0, targets.pressure.texture, u.uPressure);
        bindTex(1, targets.velocity.texture, u.uVelocity);
      });
      swap("velocity", "velocityNext");

      run(programs.advect, targets.velocityNext, function (u) {
        bindTex(0, targets.velocity.texture, u.uVelocity);
        gl.uniform2f(u.uStep, dt / size.width, dt / size.height);
        gl.uniform1f(u.uKeep, keepFor(PERSISTENCE, dt));
      });
      swap("velocity", "velocityNext");
    }

    function render() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      run(programs.display, null, function (u) {
        bindTex(0, targets.velocity.texture, u.uVelocity);
        bindTex(1, paletteTex, u.uPalette);
        gl.uniform2f(u.uSimSize, grid.width, grid.height);
        gl.uniform1f(u.uSpeedScale, (1.65 * INTENSITY) / (0.82 * Math.max(size.width, size.height)));
      });
    }

    function frame(now) {
      raf = 0;
      if (lost || !pageVisible) return;
      var dt = clamp((now - last) / 1000 || 0, 0, 1 / 30);
      last = Math.max(last, now);
      var pace = Math.min(1, dt * 60);

      if (opening.active && dt > 0) {
        var from = openingArc(opening.time);
        opening.time += dt;
        var fade = Math.sin(Math.min(1, opening.time / 1.25) * Math.PI);
        addStroke(from, openingArc(opening.time), dt, 0.24 * fade, RADIUS * 1.15);
        energy = 1;
        if (opening.time >= 1.25) opening.active = false;
      }

      if (ptr.moved && dt > 0) {
        ptr.moved = false;
        var span = Math.max(now - ptr.last, 8) / 1000;
        addStroke([ptr.fromX, ptr.fromY], [ptr.x, ptr.y], span, (FORCE / 20) * 0.19 * pace, RADIUS);
        ptr.fromX = ptr.x;
        ptr.fromY = ptr.y;
        ptr.last = now;
        energy = 1;
      }

      var puff = puffs.shift();
      if (puff) splats.push(puff);

      gl.bindVertexArray(vao);
      gl.disable(gl.BLEND);
      if (dt > 0) simulate(dt);
      render();

      energy *= keepFor(PERSISTENCE, dt);
      var busy = opening.active || energy > 0.0025 || puffs.length > 0 || ptr.moved;
      if (busy) raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (lost || !pageVisible || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    window.addEventListener("pointermove", function (e) {
      var sy = size.height - e.clientY;
      var now = performance.now();
      opening.active = false;
      if (!ptr.ready) {
        ptr.fromX = e.clientX;
        ptr.fromY = sy;
        ptr.x = e.clientX;
        ptr.y = sy;
        ptr.last = now;
        ptr.ready = true;
      } else {
        ptr.x = e.clientX;
        ptr.y = sy;
      }
      ptr.moved = true;
      wake();
    }, { passive: true });

    window.addEventListener("pointerdown", function (e) {
      var sy = size.height - e.clientY;
      var angle = Math.hypot(sharedPtr.dx, -sharedPtr.dy) > 1
        ? Math.atan2(-sharedPtr.dy, sharedPtr.dx)
        : Math.random() * Math.PI * 2;
      var dx = Math.cos(angle);
      var dy = Math.sin(angle);
      var reach = RADIUS * 0.48;
      var push = 1350 * (FORCE / 20);
      puffs.push({
        ax: e.clientX - dx * reach,
        ay: sy - dy * reach,
        bx: e.clientX + dx * reach,
        by: sy + dy * reach,
        vx: dx * push,
        vy: dy * push,
        radius: RADIUS * 0.92
      });
      if (puffs.length > 3) puffs.shift();
      energy = 1;
      wake();
    }, { passive: true });

    window.addEventListener("resize", function () {
      resize();
      wake();
    });

    document.addEventListener("visibilitychange", function () {
      pageVisible = document.visibilityState !== "hidden";
      if (pageVisible) wake();
    });

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      lost = true;
      document.documentElement.setAttribute("data-gl-fallback", "1");
      wakeFallback();
    });

    resize();
    wake();
  }

  // ---------------------------------------------------------------------------
  // 2. Graceful 2D Fallback Trail (only activates if WebGL2 fails/lost)
  // ---------------------------------------------------------------------------
  function initFallback2d(stage) {
    if (reducedMotion || !stage) return;

    var canvas = document.createElement("canvas");
    canvas.id = "cursor-fx-2d";
    canvas.className = "cursor-fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    stage.appendChild(canvas);

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var raf = 0;
    var pageVisible = document.visibilityState !== "hidden";
    var trail = [];

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function frame() {
      raf = 0;
      if (glReady || !pageVisible) return;
      ctx.clearRect(0, 0, width, height);
      if (sharedPtr.inside) {
        trail.push({ x: sharedPtr.x, y: sharedPtr.y, life: 1 });
        if (trail.length > 26) trail.shift();
      }
      var alive = [];
      for (var i = 0; i < trail.length; i++) {
        var pt = trail[i];
        pt.life -= 0.032;
        if (pt.life <= 0) continue;
        alive.push(pt);
        var g = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, 92 * pt.life);
        g.addColorStop(0, "rgba(16, 185, 129, " + (0.28 * pt.life).toFixed(3) + ")");
        g.addColorStop(0.55, "rgba(52, 211, 153, " + (0.11 * pt.life).toFixed(3) + ")");
        g.addColorStop(1, "rgba(9, 10, 12, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 92 * pt.life, 0, Math.PI * 2);
        ctx.fill();
      }
      trail = alive;
      if (trail.length > 0) raf = requestAnimationFrame(frame);
    }

    wakeFallback = function () {
      if (glReady || !pageVisible || raf) return;
      raf = requestAnimationFrame(frame);
    };

    window.addEventListener("pointermove", wakeFallback, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      pageVisible = document.visibilityState !== "hidden";
      if (pageVisible) wakeFallback();
    });

    resize();
  }

  // ---------------------------------------------------------------------------
  // 3. Butter-Smooth Spring #faq Controller (CSS Grid 0fr <-> 1fr)
  // ---------------------------------------------------------------------------
  function initSmoothFaq() {
    var items = document.querySelectorAll("#faq .faq-item");
    if (!items.length) return;

    items.forEach(function (details) {
      var summary = details.querySelector("summary");
      var panel = details.querySelector(".faq-panel");
      if (!summary || !panel) return;

      var closeTimer = null;
      if (details.open) details.classList.add("is-expanded");

      summary.addEventListener("click", function (e) {
        e.preventDefault();
        if (closeTimer) {
          window.clearTimeout(closeTimer);
          closeTimer = null;
        }

        if (!details.classList.contains("is-expanded")) {
          details.open = true;
          void panel.offsetHeight;
          details.classList.add("is-expanded");
        } else {
          details.classList.remove("is-expanded");
          var done = function (ev) {
            if (ev && ev.target !== panel) return;
            panel.removeEventListener("transitionend", done);
            if (!details.classList.contains("is-expanded")) details.open = false;
          };
          panel.addEventListener("transitionend", done);
          closeTimer = window.setTimeout(function () {
            panel.removeEventListener("transitionend", done);
            if (!details.classList.contains("is-expanded")) details.open = false;
          }, 420);
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Hero SVG 1+3: Animated Beam + Interactive Node-Focus Highlight
  // ---------------------------------------------------------------------------
  function initArchitectureDiagram() {
    var svg = document.getElementById("hero-arch-svg");
    if (!svg) return;

    var nodes = Array.prototype.slice.call(svg.querySelectorAll(".svg-node"));
    var beams = Array.prototype.slice.call(svg.querySelectorAll(".beam-pulse"));
    var syncLabel = document.getElementById("svg-sync-label");
    var syncFill = document.getElementById("svg-sync-fill");

    var STATES = {
      "1": { label: "SHEETS BASE \u00b7 FORMULAS SYNCED", width: 74, beams: ["1", "sync"] },
      "2": { label: "APPS SCRIPT \u00b7 TRIGGERS ARMED", width: 128, beams: ["1", "2"] },
      "3": { label: "WEB PORTAL \u00b7 LIVE ROLE VIEWS", width: 178, beams: ["2", "sync"] }
    };
    var DEFAULT_STATE = { label: "SYSTEM SYNC \u00b7 LIVE STACK", width: 146 };
    var pinnedLayer = null;

    function applyLayer(layerId) {
      var st = layerId ? STATES[layerId] : null;
      svg.classList.toggle("has-focus", Boolean(st));

      nodes.forEach(function (n) {
        var active = Boolean(st) && n.getAttribute("data-layer") === layerId;
        n.classList.toggle("is-active", active);
        n.setAttribute("aria-pressed", pinnedLayer === n.getAttribute("data-layer") ? "true" : "false");
      });

      beams.forEach(function (b) {
        var active = Boolean(st) && st.beams.indexOf(b.getAttribute("data-beam")) !== -1;
        b.classList.toggle("is-active", active);
      });

      if (syncLabel) syncLabel.textContent = st ? st.label : DEFAULT_STATE.label;
      if (syncFill) syncFill.setAttribute("width", String(st ? st.width : DEFAULT_STATE.width));
    }

    nodes.forEach(function (node) {
      var id = node.getAttribute("data-layer");
      node.addEventListener("pointerenter", function () {
        applyLayer(id);
      });
      node.addEventListener("focus", function () {
        applyLayer(id);
      });
      node.addEventListener("blur", function () {
        applyLayer(pinnedLayer);
      });
      node.addEventListener("click", function () {
        pinnedLayer = pinnedLayer === id ? null : id;
        applyLayer(pinnedLayer);
      });
      node.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pinnedLayer = pinnedLayer === id ? null : id;
          applyLayer(pinnedLayer);
        } else if (e.key === "Escape") {
          pinnedLayer = null;
          applyLayer(null);
        }
      });
    });

    svg.addEventListener("pointerleave", function () {
      applyLayer(pinnedLayer);
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Hero Stage A+E (Production Final): Pure Floating Layers + Calm Tilt
  //    Uses full .tile-hero-figure reference box with restrained spring physics
  // ---------------------------------------------------------------------------
  function initHeroSpringTilt() {
    if (reducedMotion) return;
    var outer = document.querySelector(".tile-hero-figure");
    if (!outer) return;

    outer.classList.add("hero-3d-target");

    var connectors = document.getElementById("svg-connectors");
    var l1 = document.getElementById("svg-layer-1");
    var l2 = document.getElementById("svg-layer-2");
    var l3 = document.getElementById("svg-layer-3");
    var syncBox = document.getElementById("svg-sync-box");

    // Restrained spring physics matching Option 1's calm weighted feel
    var STIFF = 0.09;
    var DAMP = 0.78;
    var MAX_TILT = 5.5;
    var HOVER_SCALE = 1.012;

    var target = { rx: 0, ry: 0, sc: 1, px: 0, py: 0 };
    var state = { rx: 0, ry: 0, sc: 1, px: 0, py: 0 };
    var vel = { rx: 0, ry: 0, sc: 0, px: 0, py: 0 };
    var raf = 0;

    function stepSpring(key) {
      vel[key] = (vel[key] + (target[key] - state[key]) * STIFF) * DAMP;
      state[key] += vel[key];
      return Math.abs(target[key] - state[key]) + Math.abs(vel[key]);
    }

    function applyTransforms() {
      outer.style.setProperty("--tilt-rx", state.rx.toFixed(2) + "deg");
      outer.style.setProperty("--tilt-ry", state.ry.toFixed(2) + "deg");
      outer.style.setProperty("--tilt-sc", state.sc.toFixed(4));

      var px = state.px;
      var py = state.py;
      if (l1) {
        l1.style.transform = "translate3d(" + (px * 2.5).toFixed(2) + "px, " + (py * 1.8).toFixed(2) + "px, 0)";
      }
      if (connectors) {
        connectors.style.transform = "translate3d(" + (px * 3.2).toFixed(2) + "px, " + (py * 2.3).toFixed(2) + "px, 0)";
      }
      if (l2) {
        l2.style.transform = "translate3d(" + (px * 4.5).toFixed(2) + "px, " + (py * 3.2).toFixed(2) + "px, 0)";
      }
      if (l3) {
        l3.style.transform = "translate3d(" + (px * 6.2).toFixed(2) + "px, " + (py * 4.4).toFixed(2) + "px, 0)";
      }
      if (syncBox) {
        syncBox.style.transform = "translate3d(" + (px * 2.8).toFixed(2) + "px, " + (py * 2.0).toFixed(2) + "px, 0)";
      }
    }

    function tick() {
      raf = 0;
      var err = 0;
      err += stepSpring("rx");
      err += stepSpring("ry");
      err += stepSpring("sc");
      err += stepSpring("px");
      err += stepSpring("py");
      applyTransforms();
      if (err > 0.015) {
        raf = requestAnimationFrame(tick);
      } else {
        state.rx = target.rx;
        state.ry = target.ry;
        state.sc = target.sc;
        state.px = target.px;
        state.py = target.py;
        vel.rx = vel.ry = vel.sc = vel.px = vel.py = 0;
        applyTransforms();
      }
    }

    function kick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    outer.addEventListener("pointermove", function (e) {
      var rect = outer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = clamp(((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)), -1, 1);
      var ny = clamp(((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)), -1, 1);
      target.rx = -ny * MAX_TILT;
      target.ry = nx * MAX_TILT;
      target.sc = HOVER_SCALE;
      target.px = nx;
      target.py = ny;
      kick();
    }, { passive: true });

    outer.addEventListener("pointerleave", function () {
      target.rx = 0;
      target.ry = 0;
      target.sc = 1;
      target.px = 0;
      target.py = 0;
      kick();
    });
  }

  function init() {
    var stage = document.querySelector(".liquid-bg-stage");
    initLiquidEther(stage);
    initFallback2d(stage);
    initSmoothFaq();
    initArchitectureDiagram();
    initHeroSpringTilt();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
