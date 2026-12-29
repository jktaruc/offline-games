const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.resolve(__dirname, "../startup.js"), "utf8");
const api = vm.runInNewContext(source + "\nflightStartup");

function context({ texture = 4096, buffer = 4096, attrs = 16, missing } = {}) {
  return {
    MAX_TEXTURE_SIZE: texture,
    MAX_RENDERBUFFER_SIZE: buffer,
    MAX_VERTEX_ATTRIBS: attrs,
    isContextLost: () => false,
    getParameter: (id) => id,
    getExtension: (name) => (name === missing ? null : {}),
  };
}

test("Graphics caps reflect the terrain, shadow and buffer sizes", () => {
  for (const [options, tier] of [
    [{}, 3],
    [{ buffer: 2048 }, 2],
    [{ buffer: 1024 }, 1],
    [{ texture: 1024 }, 0],
  ]) {
    const gl = context(options);
    const choice = api.graphics({ getContext: () => gl }, 3, false);
    assert.equal(choice.quality, tier);
    assert.equal(choice.ceiling, tier);
    assert.equal(choice.gl, gl);
  }
  assert.equal(api.graphics({ getContext: () => context() }, 0, true).quality, 0);
});

test("A rejected antialiased context retries on the same canvas without MSAA", () => {
  const calls = [];
  const canvas = {
    getContext(type, options) {
      calls.push([type, options.antialias]);
      if (options.antialias) throw new Error("Unavailable");
      return context();
    },
  };
  assert.equal(api.graphics(canvas, 2, false).quality, 1);
  assert.deepEqual(calls, [
    ["webgl2", true],
    ["webgl2", false],
  ]);
});

test("WebGL 1 keeps Low and reports each missing feature separately", () => {
  const canvas = (options) => ({
    getContext: (type) => (type === "webgl" ? context(options) : null),
  });
  assert.equal(api.graphics(canvas(), 3, false).quality, 0);
  for (const name of ["ANGLE_instanced_arrays", "OES_element_index_uint"])
    assert.throws(
      () => api.graphics(canvas({ missing: name }), 0, true),
      (e) => e.code === "unsupported" && e.detail.includes(name),
    );
  assert.throws(
    () => api.graphics(canvas({ attrs: 9 }), 0, true),
    (e) => e.code === "unsupported" && e.detail.includes("10 vertex attributes"),
  );
  assert.throws(
    () => api.graphics({ getContext: () => null }, 0, true),
    (e) => e.code === "no-context",
  );
});

test("Context loss, shader failure and out-of-memory have distinct diagnostics", () => {
  const gl = { ...context(), OUT_OF_MEMORY: 1285, getError: () => 1285 };
  const renderer = {
    getContext: () => gl,
    info: { programs: [{ diagnostics: { runnable: false } }] },
  };
  assert.throws(
    () => api.checkFrame(renderer),
    (e) => e.code === "renderer" && /memory/.test(e.detail),
  );
  gl.getError = () => 0;
  assert.throws(
    () => api.checkFrame(renderer),
    (e) => e.code === "renderer" && /shader/.test(e.detail),
  );
  gl.isContextLost = () => true;
  assert.throws(
    () => api.checkFrame(renderer),
    (e) => e.code === "context-lost",
  );
});
