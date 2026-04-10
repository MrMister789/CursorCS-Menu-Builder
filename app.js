

(function () {
  "use strict";

  
  const CANVAS_H_BASE = 900;
  const REF_Z = 1.93;
  const REF_SCALE_RATIO = 255;

  const ASPECT_RATIOS = {
    "16:9":  16 / 9,
    "16:10": 16 / 10,
    "21:9":  21 / 9,
    "4:3":   4 / 3,
    "5:4":   5 / 4,
  };

  
  const state = {
    menuName: "roblox",
    namespace: "roblox",
    group: "",
    alias: "",
    sound: "",
    openAnimPreset: "",
    openAnimDuration: undefined,
    openAnimStagger: undefined,
    elements: [],
    images: [],
    selectedId: null,
    nextId: 1,
    zoom: 1,
    panX: 0,
    panY: 0,
    snap: false,
    fov: 70,
    cameraDistance: 10,
    sizeCalibration: 1.0,
    maxOffsetX: 2.72,
    maxOffsetY: 0.5,
    showReachable: true,
    aspectKey: "16:9",
    canvasW: Math.round(CANVAS_H_BASE * (16 / 9)),
    canvasH: CANVAS_H_BASE,
  };

  function updateCanvasDims() {
    const ratio = ASPECT_RATIOS[state.aspectKey] || 16 / 9;
    state.canvasW = Math.round(CANVAS_H_BASE * ratio);
    state.canvasH = CANVAS_H_BASE;
  }

  
  const $ = (sel) => document.querySelector(sel);
  const canvas = $("#canvas");
  const canvasInner = $("#canvasInner");
  const canvasElements = $("#canvasElements");
  const elementListEl = $("#elementList");
  const propsPanel = $("#propertiesPanel");
  const imageLibraryEl = $("#imageLibrary");
  const toastEl = $("#toast");

  
  function uid() {
    return "el_" + state.nextId++;
  }

  
  function computeFocalLen(canvasW, canvasH, hFov) {
    const hFovRad = hFov * Math.PI / 180;
    const aspect = canvasW / canvasH;
    const vFovRad = 2 * Math.atan(Math.tan(hFovRad / 2) / aspect);
    return canvasH / (2 * Math.tan(vFovRad / 2));
  }

  
  function gameToPxIn(x, y, z, canvasW, canvasH, fov) {
    const d = state.cameraDistance || 10;
    const f = computeFocalLen(canvasW, canvasH, fov);
    return {
      px: canvasW / 2 + (x / d) * f,
      py: canvasH / 2 - (y / d) * f,
    };
  }

  function getFocalLen() {
    return computeFocalLen(state.canvasW, state.canvasH, state.fov || 70);
  }

  
  function gameToPx(x, y, z) {
    return gameToPxIn(x, y, z, state.canvasW, state.canvasH, state.fov || 70);
  }

  function pxToGame(px, py, z) {
    const d = state.cameraDistance || 10;
    const f = getFocalLen();
    return {
      x: ((px - state.canvasW / 2) / f) * d,
      y: ((state.canvasH / 2 - py) / f) * d,
    };
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function round(v, p) {
    p = p || 2;
    const f = Math.pow(10, p);
    return Math.round(v * f) / f;
  }

  function snap(v, step) {
    return Math.round(v / step) * step;
  }

  function showToast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = "toast show " + (kind || "");
    setTimeout(() => {
      toastEl.className = "toast";
    }, 2400);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }

  function slug(s) {
    return String(s)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .substring(0, 32) || "image";
  }

  
  function createElement(type, opts) {
    opts = opts || {};
    const base = {
      id: uid(),
      type: type,
      name: opts.name || (type + "_" + state.nextId),
      offset_x: opts.offset_x !== undefined ? opts.offset_x : 0,
      offset_y: opts.offset_y !== undefined ? opts.offset_y : 0,
      offset_z: opts.offset_z !== undefined ? opts.offset_z : -1.93,
      scale: opts.scale !== undefined ? opts.scale : 0.4,
      rotation_x: 0,
      rotation_y: 0,
      rotation_z: 0,
      visible: true,
      alignment: "CENTER",
      line_width: undefined,
      opacity: undefined,
      billboard: undefined,
      see_through: undefined,
      shadow: undefined,
      background_r: undefined,
      background_g: undefined,
      background_b: undefined,
      background_a: undefined,
      brightness_block: undefined,
      brightness_sky: undefined,
      animation_enabled: undefined,
      animation_type: undefined,
      animation_interval_ticks: undefined,
      animation_frames: undefined,
      placeholder_refresh_interval_ticks: undefined,
      spawn_trigger: undefined,
      spawn_delay: undefined,
      spawn_wait_hologram: undefined,
      spawn_steps: undefined,
    };

    if (type === "text") {
      return Object.assign(base, {
        text: opts.text || "Texte",
        color: "§f§l",
        contentType: "text",
      });
    }

    if (type === "placeholder") {
      return Object.assign(base, {
        text: opts.text || "%player_name%",
        contentType: "text",
      });
    }

    if (type === "image") {
      return Object.assign(base, {
        imageName: opts.imageName || "",
        scale: opts.scale !== undefined ? opts.scale : 0.12,
        contentType: "image",
      });
    }

    if (type === "clickable") {
      return {
        id: uid(),
        type: "clickable",
        name: opts.name || ("zone_" + state.nextId),
        min_x: opts.min_x !== undefined ? opts.min_x : -0.5,
        max_x: opts.max_x !== undefined ? opts.max_x : 0.5,
        min_y: opts.min_y !== undefined ? opts.min_y : -0.2,
        max_y: opts.max_y !== undefined ? opts.max_y : 0.2,
        action: "",
        change_to: "",
        command: "",
        hologram_to_change: "",
        new_text: "",
        message: "",
        url: "",
        link_text: "",
        hover_text: "",
        priority: undefined,
        conditions: {
          required_group: "",
          required_class: "",
          group_exists: "",
          has_class: "",
          class_contains: "",
        },
        on_hover: [],
        on_unhover: [],
        on_click: [],
        hotbar: undefined,
      };
    }
  }

  
  function renderCanvas() {
    canvasElements.innerHTML = "";
    state.elements.forEach((el) => {
      const node = renderElement(el);
      canvasElements.appendChild(node);
    });
    renderReachableZone();
  }

  
  function renderReachableZone() {
    const node = document.getElementById("reachableZone");
    if (!node) return;
    if (!state.showReachable) {
      node.style.display = "none";
      return;
    }
    node.style.display = "";
    const tl = gameToPx(-state.maxOffsetX, state.maxOffsetY, REF_Z);
    const br = gameToPx(state.maxOffsetX, -state.maxOffsetY, REF_Z);
    node.style.left = tl.px + "px";
    node.style.top = tl.py + "px";
    node.style.width = (br.px - tl.px) + "px";
    node.style.height = (br.py - tl.py) + "px";
  }

  function renderElement(el) {
    if (el.type === "clickable") {
      return renderClickable(el);
    }
    return renderHologram(el);
  }

  function renderHologram(el) {
    const div = document.createElement("div");
    div.className = "cel cel-" + el.type;
    div.dataset.id = el.id;
    if (el.id === state.selectedId) div.classList.add("selected");

    const pos = gameToPx(el.offset_x, el.offset_y, el.offset_z);
    div.style.left = pos.px + "px";
    div.style.top = pos.py + "px";

    const absZ = Math.abs(el.offset_z || REF_Z);
    const zFactor = REF_Z / absZ;
    const visualScale = el.scale * 80 * zFactor;

    if (el.type === "text" || el.type === "placeholder") {
      div.classList.add(el.type === "placeholder" ? "placeholder-el" : "cel-text");
      div.style.fontSize = Math.max(8, visualScale * 0.7) + "px";
      const text = el.text || "Texte";
      div.textContent = text.replace(/§./g, "");
      if (!el.visible) div.style.opacity = "0.35";
    } else if (el.type === "image") {
      const img = state.images.find((i) => i.name === el.imageName);
      const imgAspect = img ? (img.width / img.height) : 1;
      const screenAspect = state.canvasW / state.canvasH;
      const effectiveScale = el.scale * zFactor * (state.sizeCalibration || 1);
      let width, height;
      if (imgAspect >= screenAspect) {
        width = state.canvasW * effectiveScale;
        height = width / imgAspect;
      } else {
        height = state.canvasH * effectiveScale;
        width = height * imgAspect;
      }
      width = Math.max(6, width);
      height = Math.max(6, height);
      div.style.width = width + "px";
      div.style.height = height + "px";
      if (img) {
        const tag = document.createElement("img");
        tag.src = img.dataUrl;
        div.appendChild(tag);
      } else {
        const ph = document.createElement("div");
        ph.className = "placeholder";
        ph.textContent = "Image ?";
        div.appendChild(ph);
      }
      if (!el.visible) div.style.opacity = "0.35";
    }

    attachDragHandlers(div, el);
    return div;
  }

  function renderClickable(el) {
    const div = document.createElement("div");
    div.className = "cel cel-clickable";
    div.dataset.id = el.id;
    if (el.id === state.selectedId) div.classList.add("selected");

    const tl = gameToPx(el.min_x, el.max_y, REF_Z);
    const br = gameToPx(el.max_x, el.min_y, REF_Z);
    div.style.left = tl.px + "px";
    div.style.top = tl.py + "px";
    div.style.width = br.px - tl.px + "px";
    div.style.height = br.py - tl.py + "px";

    const label = document.createElement("div");
    label.className = "label";
    label.textContent = el.name;
    div.appendChild(label);

    const handle = document.createElement("div");
    handle.className = "resize-handle";
    div.appendChild(handle);

    attachClickableDrag(div, el, handle);
    return div;
  }

  
  function attachDragHandlers(node, el) {
    let dragging = false;
    let startX, startY, startPxX, startPxY, startZ;

    node.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      selectElement(el.id);
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startZ = el.offset_z;
      const p = gameToPx(el.offset_x, el.offset_y, startZ);
      startPxX = p.px;
      startPxY = p.py;
      document.body.style.cursor = "grabbing";
    });

    document.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const newPx = startPxX + (e.clientX - startX) / state.zoom;
      const newPy = startPxY + (e.clientY - startY) / state.zoom;
      const g = pxToGame(newPx, newPy, startZ);
      let nx = g.x;
      let ny = g.y;
      if (state.snap) {
        nx = snap(nx, 0.1);
        ny = snap(ny, 0.1);
      }
      el.offset_x = round(nx, 3);
      el.offset_y = round(ny, 3);
      updateElementPosition(node, el);
      if (el.id === state.selectedId) refreshPropsValues(el);
    });

    document.addEventListener("mouseup", () => {
      if (dragging) {
        dragging = false;
        document.body.style.cursor = "";
      }
    });
  }

  function attachClickableDrag(node, el, handle) {
    let mode = null;
    let startX, startY, snap0;

    node.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      selectElement(el.id);
      if (e.target === handle) {
        mode = "resize";
      } else {
        mode = "move";
      }
      startX = e.clientX;
      startY = e.clientY;
      snap0 = {
        min_x: el.min_x,
        max_x: el.max_x,
        min_y: el.min_y,
        max_y: el.max_y,
      };
    });

    document.addEventListener("mousemove", (e) => {
      if (!mode) return;
      const d = state.cameraDistance || 10;
      const f = getFocalLen();
      const dx = ((e.clientX - startX) / state.zoom / f) * d;
      const dy = ((e.clientY - startY) / state.zoom / f) * d;
      if (mode === "move") {
        el.min_x = round(snap0.min_x + dx, 3);
        el.max_x = round(snap0.max_x + dx, 3);
        el.min_y = round(snap0.min_y - dy, 3);
        el.max_y = round(snap0.max_y - dy, 3);
      } else if (mode === "resize") {
        el.max_x = round(snap0.max_x + dx, 3);
        el.min_y = round(snap0.min_y - dy, 3);
      }
      updateClickablePosition(node, el);
      if (el.id === state.selectedId) refreshPropsValues(el);
    });

    document.addEventListener("mouseup", () => {
      mode = null;
    });
  }

  function updateElementPosition(node, el) {
    const pos = gameToPx(el.offset_x, el.offset_y, el.offset_z);
    node.style.left = pos.px + "px";
    node.style.top = pos.py + "px";
  }

  function updateClickablePosition(node, el) {
    const tl = gameToPx(el.min_x, el.max_y, REF_Z);
    const br = gameToPx(el.max_x, el.min_y, REF_Z);
    node.style.left = tl.px + "px";
    node.style.top = tl.py + "px";
    node.style.width = br.px - tl.px + "px";
    node.style.height = br.py - tl.py + "px";
  }

  
  function selectElement(id) {
    state.selectedId = id;
    document.querySelectorAll(".cel.selected").forEach((n) => n.classList.remove("selected"));
    document.querySelectorAll(".element-row.selected").forEach((n) => n.classList.remove("selected"));
    const node = document.querySelector('.cel[data-id="' + id + '"]');
    if (node) node.classList.add("selected");
    const row = document.querySelector('.element-row[data-id="' + id + '"]');
    if (row) row.classList.add("selected");
    renderProperties();
  }

  function deselect() {
    state.selectedId = null;
    document.querySelectorAll(".cel.selected").forEach((n) => n.classList.remove("selected"));
    document.querySelectorAll(".element-row.selected").forEach((n) => n.classList.remove("selected"));
    renderProperties();
  }

  
  function renderElementList() {
    elementListEl.innerHTML = "";
    if (state.elements.length === 0) {
      elementListEl.innerHTML = '<p class="help">No elements. Add some from the palette above.</p>';
      return;
    }
    state.elements.forEach((el) => {
      const row = document.createElement("div");
      row.className = "element-row";
      row.dataset.id = el.id;
      if (el.id === state.selectedId) row.classList.add("selected");

      const badge = document.createElement("span");
      badge.className = "badge badge-" + el.type;
      badge.textContent = el.type.substring(0, 4);

      const label = document.createElement("span");
      label.className = "label";
      label.textContent = el.name;

      const vis = document.createElement("span");
      vis.className = "vis";
      vis.textContent = el.visible === false ? "○" : "●";
      vis.title = "Visibility";
      vis.addEventListener("click", (e) => {
        e.stopPropagation();
        el.visible = !el.visible;
        renderCanvas();
        renderElementList();
      });

      row.appendChild(badge);
      row.appendChild(label);
      if (el.type !== "clickable") row.appendChild(vis);

      row.addEventListener("click", () => selectElement(el.id));
      elementListEl.appendChild(row);
    });
  }

  
  function renderProperties() {
    propsPanel.innerHTML = "";
    if (!state.selectedId) {
      renderMenuProps();
      return;
    }
    const el = state.elements.find((e) => e.id === state.selectedId);
    if (!el) {
      propsPanel.innerHTML = '<p class="empty">Element not found.</p>';
      return;
    }

    if (el.type === "clickable") {
      renderClickableProps(el);
    } else {
      renderHologramProps(el);
    }
  }

  
  function renderMenuProps() {
    const root = document.createElement("div");

    const hint = document.createElement("p");
    hint.className = "help";
    hint.style.marginBottom = "10px";
    hint.textContent = "No element selected. Edit the global menu parameters here (root of the holograms file).";
    root.appendChild(hint);

    root.appendChild(makeSection("Menu (holograms file)", [
      makeInput("group (activation key)", state.group, (v) => { state.group = v; }),
      makeInput("alias (/cursor start <alias>)", state.alias, (v) => { state.alias = v; }),
      makeInput("sound (on group change)", state.sound, (v) => { state.sound = v; }),
    ]));

    root.appendChild(makeCollapsibleSection("open_animation", [
      makeInput("preset", state.openAnimPreset, (v) => { state.openAnimPreset = v; }),
      makeOptionalNumber("duration (s)", state.openAnimDuration, 0.05, (v) => { state.openAnimDuration = v; }),
      makeOptionalNumber("stagger_delay (s)", state.openAnimStagger, 0.01, (v) => { state.openAnimStagger = v; }),
    ]));

    const info = document.createElement("p");
    info.className = "help";
    info.style.marginTop = "14px";
    info.innerHTML =
      "Tips:<br>" +
      "• <b>group</b>: if set, this file becomes an activable group (not static)<br>" +
      "• <b>alias</b>: shortcut for <code>/cursor start &lt;alias&gt;</code><br>" +
      "• <b>sound</b>: e.g. <code>minecraft:ui.button.click</code><br>" +
      "• <b>open_animation</b>: animation applied when the group activates";
    root.appendChild(info);

    propsPanel.appendChild(root);
  }

  function renderHologramProps(el) {
    const root = document.createElement("div");

    const generalChildren = [
      makeInput("Name (YAML key)", el.name, (v) => {
        el.name = v.replace(/[^a-zA-Z0-9_]/g, "_");
        renderElementList();
      }),
    ];

    if (el.type === "text") {
      generalChildren.push(
        makeSelect("Content type", el.contentType || "text",
          ["text", "item", "block", "entity"], (v) => {
            el.contentType = v;
            renderProperties();
            renderCanvas();
          })
      );
      const labelText = el.contentType === "item" ? "Item (ex: minecraft:diamond_sword)"
        : el.contentType === "block" ? "Block (ex: minecraft:stone)"
        : el.contentType === "entity" ? "Entity (ex: minecraft:zombie)"
        : "Texte";
      generalChildren.push(
        makeTextarea(labelText, el.text, (v) => {
          el.text = v;
          renderCanvas();
          renderElementList();
        })
      );
    }
    if (el.type === "placeholder") {
      generalChildren.push(
        makeInput("Placeholder", el.text, (v) => {
          el.text = v;
          renderCanvas();
          renderElementList();
        })
      );
    }
    if (el.type === "image") {
      generalChildren.push(
        makeImageSelect("Image", el.imageName, (v) => {
          el.imageName = v;
          renderProperties();
          renderCanvas();
        })
      );
      const linkedImg = state.images.find((i) => i.name === el.imageName);
      if (linkedImg) {
        generalChildren.push(
          makeNumber("scale_ratio (in-game size)", linkedImg.scale_ratio != null ? linkedImg.scale_ratio : 32, 1, (v) => {
            linkedImg.scale_ratio = Math.round(v);
            renderCanvas();
          })
        );
        const tip = document.createElement("p");
        tip.className = "help";
        tip.innerHTML = "Final in-game size ≈ <b>scale_ratio × scale</b>.<br>" +
          "Small: 8-32 · Medium: 64-128 · Large: 256+<br>" +
          "Shared across all occurrences of this image.";
        generalChildren.push(tip);
      }
    }
    generalChildren.push(
      makeSelect("Alignment", el.alignment, ["CENTER", "LEFT", "RIGHT"], (v) => {
        el.alignment = v;
      })
    );
    generalChildren.push(
      makeCheckbox("Visible", el.visible, (v) => {
        el.visible = v;
        renderCanvas();
        renderElementList();
      })
    );
    root.appendChild(makeSection("General", generalChildren));

    root.appendChild(makeSection("3D position", [
      makeGrid([
        makeNumber("offset_x", el.offset_x, 0.01, (v) => {
          el.offset_x = v;
          renderCanvas();
        }),
        makeNumber("offset_y", el.offset_y, 0.01, (v) => {
          el.offset_y = v;
          renderCanvas();
        }),
        makeNumber("offset_z", el.offset_z, 0.01, (v) => {
          el.offset_z = v;
        }),
      ]),
    ]));

    root.appendChild(makeSection("Transform", [
      makeNumber("scale", el.scale, 0.01, (v) => {
        el.scale = v;
        renderCanvas();
      }),
      makeGrid([
        makeNumber("rotation_x", el.rotation_x, 1, (v) => { el.rotation_x = v; }),
        makeNumber("rotation_y", el.rotation_y, 1, (v) => { el.rotation_y = v; }),
        makeNumber("rotation_z", el.rotation_z, 1, (v) => { el.rotation_z = v; }),
      ]),
    ]));

    root.appendChild(makeCollapsibleSection("TextDisplay (advanced)", [
      makeGrid2([
        makeOptionalNumber("line_width", el.line_width, 1, (v) => { el.line_width = v; }),
        makeOptionalNumber("opacity (0-255)", el.opacity, 1, (v) => { el.opacity = v; }),
      ]),
      makeOptionalSelect("billboard", el.billboard,
        ["", "CENTER", "HORIZONTAL", "VERTICAL", "FIXED"],
        (v) => { el.billboard = v || undefined; }),
      makeGrid2([
        makeTriCheckbox("see_through", el.see_through, (v) => { el.see_through = v; }),
        makeTriCheckbox("shadow", el.shadow, (v) => { el.shadow = v; }),
      ]),
      makeGrid2([
        makeOptionalNumber("brightness_block (0-15)", el.brightness_block, 1, (v) => { el.brightness_block = v; }),
        makeOptionalNumber("brightness_sky (0-15)", el.brightness_sky, 1, (v) => { el.brightness_sky = v; }),
      ]),
    ]));

    root.appendChild(makeCollapsibleSection("Background (RGBA)", [
      makeGrid2([
        makeOptionalNumber("background_r", el.background_r, 1, (v) => { el.background_r = v; }),
        makeOptionalNumber("background_g", el.background_g, 1, (v) => { el.background_g = v; }),
        makeOptionalNumber("background_b", el.background_b, 1, (v) => { el.background_b = v; }),
        makeOptionalNumber("background_a", el.background_a, 1, (v) => { el.background_a = v; }),
      ]),
    ]));

    const framesText = (el.animation_frames || []).join("\n");
    root.appendChild(makeCollapsibleSection("Text animation", [
      makeTriCheckbox("animation_enabled", el.animation_enabled, (v) => { el.animation_enabled = v; }),
      makeOptionalSelect("animation_type", el.animation_type, ["", "loop", "one_time"], (v) => {
        el.animation_type = v;
      }),
      makeOptionalNumber("interval_ticks", el.animation_interval_ticks, 1, (v) => {
        el.animation_interval_ticks = isNum(v) ? Math.round(v) : undefined;
      }),
      makeTextarea("frames (1 per line)", framesText, (v) => {
        const lines = v.split("\n").map((s) => s.replace(/\r$/, ""));
        const nonEmpty = lines.filter((s) => s.length > 0);
        el.animation_frames = nonEmpty.length > 0 ? lines : undefined;
      }),
      makeOptionalNumber("placeholder_refresh_interval_ticks", el.placeholder_refresh_interval_ticks, 1, (v) => {
        el.placeholder_refresh_interval_ticks = isNum(v) ? Math.round(v) : undefined;
      }),
    ]));

    root.appendChild(makeSpawnAnimSection(el, () => renderProperties()));

    const actions = document.createElement("div");
    actions.className = "prop-actions";
    actions.appendChild(makeBtn("Duplicate", () => duplicateElement(el)));
    actions.appendChild(makeBtn("Delete", () => deleteElement(el), "btn-danger"));
    root.appendChild(actions);

    propsPanel.appendChild(root);
  }

  function renderClickableProps(el) {
    const root = document.createElement("div");

    const generalChildren = [
      makeInput("Name (YAML key)", el.name, (v) => {
        el.name = v.replace(/[^a-zA-Z0-9_]/g, "_");
        renderElementList();
        renderCanvas();
      }),
      makeSelect("Action", el.action,
        ["", "change_hologram", "apply_holograms", "apply_group", "command", "clear_group", "open_url"],
        (v) => {
          el.action = v;
          renderProperties();
        }),
    ];

    if (el.action === "change_hologram") {
      generalChildren.push(makeInput("hologram_to_change", el.hologram_to_change, (v) => {
        el.hologram_to_change = v;
      }));
      generalChildren.push(makeInput("new_text (literal text)", el.new_text, (v) => {
        el.new_text = v;
      }));
      generalChildren.push(makeInput("change_to (copy from)", el.change_to, (v) => {
        el.change_to = v;
      }));
      generalChildren.push(makeInput("message (fallback)", el.message, (v) => {
        el.message = v;
      }));
    }
    if (el.action === "apply_holograms" || el.action === "apply_group") {
      generalChildren.push(makeInput("change_to (target group)", el.change_to, (v) => {
        el.change_to = v;
      }));
    }
    if (el.action === "command") {
      generalChildren.push(makeInput("Command (without /)", el.command, (v) => {
        el.command = v;
      }));
    }
    if (el.action === "open_url") {
      generalChildren.push(makeInput("url", el.url, (v) => { el.url = v; }));
      generalChildren.push(makeInput("link_text", el.link_text, (v) => { el.link_text = v; }));
      generalChildren.push(makeInput("hover_text (tooltip)", el.hover_text, (v) => { el.hover_text = v; }));
    }

    generalChildren.push(makeOptionalNumber("priority", el.priority, 1, (v) => {
      el.priority = v;
    }));

    root.appendChild(makeSection("General", generalChildren));

    root.appendChild(makeSection("Zone (cursor coordinates)", [
      makeGrid2([
        makeNumber("min_x", el.min_x, 0.01, (v) => { el.min_x = v; renderCanvas(); }),
        makeNumber("max_x", el.max_x, 0.01, (v) => { el.max_x = v; renderCanvas(); }),
        makeNumber("min_y", el.min_y, 0.01, (v) => { el.min_y = v; renderCanvas(); }),
        makeNumber("max_y", el.max_y, 0.01, (v) => { el.max_y = v; renderCanvas(); }),
      ]),
    ]));

    if (!el.conditions) {
      el.conditions = { required_group: "", required_class: "", group_exists: "", has_class: "", class_contains: "" };
    }
    root.appendChild(makeCollapsibleSection("Conditions", [
      makeInput("required_group", el.conditions.required_group, (v) => { el.conditions.required_group = v; }),
      makeInput("required_class", el.conditions.required_class, (v) => { el.conditions.required_class = v; }),
      makeInput("group_exists", el.conditions.group_exists, (v) => { el.conditions.group_exists = v; }),
      makeSelect("has_class", el.conditions.has_class, ["", "true", "false"], (v) => {
        el.conditions.has_class = v;
      }),
      makeInput("class_contains", el.conditions.class_contains, (v) => { el.conditions.class_contains = v; }),
    ]));

    if (!el.on_click) el.on_click = [];
    root.appendChild(makeHoverSection("on_hover", el.on_hover, () => renderProperties()));
    root.appendChild(makeHoverSection("on_unhover", el.on_unhover, () => renderProperties()));
    root.appendChild(makeHoverSection("on_click", el.on_click, () => renderProperties()));

    root.appendChild(makeHotbarSection(el, () => renderProperties()));

    const actions = document.createElement("div");
    actions.className = "prop-actions";
    actions.appendChild(makeBtn("Duplicate", () => duplicateElement(el)));
    actions.appendChild(makeBtn("Delete", () => deleteElement(el), "btn-danger"));
    root.appendChild(actions);

    propsPanel.appendChild(root);
  }

  
  function makeSection(title, children) {
    const sec = document.createElement("div");
    sec.className = "prop-section";
    const h = document.createElement("h3");
    h.textContent = title;
    sec.appendChild(h);
    children.forEach((c) => {
      if (c) sec.appendChild(c);
    });
    return sec;
  }

  function makeInput(label, value, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const inp = document.createElement("input");
    inp.type = "text";
    inp.value = value || "";
    inp.addEventListener("input", () => onChange(inp.value));
    row.appendChild(lab);
    row.appendChild(inp);
    row.dataset.field = label;
    return row;
  }

  function makeTextarea(label, value, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const ta = document.createElement("textarea");
    ta.value = value || "";
    ta.addEventListener("input", () => onChange(ta.value));
    row.appendChild(lab);
    row.appendChild(ta);
    return row;
  }

  function makeNumber(label, value, step, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step || 0.01;
    inp.value = value;
    inp.dataset.field = label;
    inp.addEventListener("input", () => {
      const n = parseFloat(inp.value);
      if (!isNaN(n)) onChange(n);
    });
    row.appendChild(lab);
    row.appendChild(inp);
    return row;
  }

  function makeSelect(label, value, options, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const sel = document.createElement("select");
    options.forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o;
      opt.textContent = o || "(none)";
      if (o === value) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => onChange(sel.value));
    row.appendChild(lab);
    row.appendChild(sel);
    return row;
  }

  function makeCheckbox(label, value, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const wrap = document.createElement("label");
    wrap.style.display = "flex";
    wrap.style.alignItems = "center";
    wrap.style.gap = "6px";
    wrap.style.textTransform = "none";
    wrap.style.fontSize = "12px";
    wrap.style.color = "var(--text)";
    const inp = document.createElement("input");
    inp.type = "checkbox";
    inp.checked = !!value;
    inp.addEventListener("change", () => onChange(inp.checked));
    wrap.appendChild(inp);
    wrap.appendChild(document.createTextNode(label));
    row.appendChild(wrap);
    return row;
  }

  function makeImageSelect(label, value, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const sel = document.createElement("select");
    const opt0 = document.createElement("option");
    opt0.value = "";
    opt0.textContent = "(none)";
    sel.appendChild(opt0);
    state.images.forEach((img) => {
      const opt = document.createElement("option");
      opt.value = img.name;
      opt.textContent = img.name;
      if (img.name === value) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => onChange(sel.value));
    row.appendChild(lab);
    row.appendChild(sel);
    return row;
  }

  function makeGrid(children) {
    const g = document.createElement("div");
    g.className = "prop-grid";
    children.forEach((c) => g.appendChild(c));
    return g;
  }

  function makeGrid2(children) {
    const g = document.createElement("div");
    g.className = "prop-grid-2";
    children.forEach((c) => g.appendChild(c));
    return g;
  }

  function makeBtn(label, onClick, cls) {
    const b = document.createElement("button");
    b.className = "btn " + (cls || "");
    b.textContent = label;
    b.addEventListener("click", onClick);
    return b;
  }

  
  function makeCollapsibleSection(title, children) {
    const sec = document.createElement("div");
    sec.className = "prop-section collapsible";
    const h = document.createElement("h3");
    h.textContent = "▸ " + title;
    h.style.cursor = "pointer";
    h.style.userSelect = "none";
    sec.appendChild(h);

    const body = document.createElement("div");
    body.className = "prop-body";
    body.style.display = "none";
    body.style.flexDirection = "column";
    body.style.gap = "8px";
    children.forEach((c) => {
      if (c) body.appendChild(c);
    });
    sec.appendChild(body);

    h.addEventListener("click", () => {
      const open = body.style.display === "none";
      body.style.display = open ? "flex" : "none";
      h.textContent = (open ? "▾ " : "▸ ") + title;
    });
    return sec;
  }

  
  function makeOptionalNumber(label, value, step, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step || 0.01;
    inp.value = value === undefined || value === null || value === "" ? "" : value;
    inp.placeholder = "(default)";
    inp.addEventListener("input", () => {
      if (inp.value === "") {
        onChange(undefined);
      } else {
        const n = parseFloat(inp.value);
        if (!isNaN(n)) onChange(n);
      }
    });
    row.appendChild(lab);
    row.appendChild(inp);
    return row;
  }

  
  function makeOptionalSelect(label, value, options, onChange) {
    return makeSelect(label, value || "", options, (v) => onChange(v || undefined));
  }

  
  function makeTriCheckbox(label, value, onChange) {
    const row = document.createElement("div");
    row.className = "prop-row";
    const lab = document.createElement("label");
    lab.textContent = label;
    const sel = document.createElement("select");
    [
      { v: "", label: "(default)" },
      { v: "true", label: "true" },
      { v: "false", label: "false" },
    ].forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.v;
      opt.textContent = o.label;
      if ((value === true && o.v === "true") ||
          (value === false && o.v === "false") ||
          ((value === undefined || value === null) && o.v === "")) {
        opt.selected = true;
      }
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => {
      if (sel.value === "") onChange(undefined);
      else onChange(sel.value === "true");
    });
    row.appendChild(lab);
    row.appendChild(sel);
    return row;
  }

  
  const HOVER_TYPES = ["scale", "move", "rotate", "combined", "change_text", "sound", "preset_animation"];

  const PRESET_ANIMATIONS = [
    "shake", "nudge_left", "nudge_right", "nudge_up", "nudge_down",
    "pulse", "pop", "wiggle", "tilt", "bounce",
    "jelly", "flash_text", "flicker", "snap_in", "snap_out",
    "hover_float", "rubber_band", "error_shake", "confirm_pop",
  ];

  function defaultHoverEntry(type) {
    const base = {
      type: type,
      hologram: "",
      duration: 0,
      interpolation: "ease_in_out",
    };
    if (type === "scale") base.scale = 0.1;
    if (type === "move") {
      base.offset_x = 0; base.offset_y = 0; base.offset_z = 0;
      base.mode = "cumulative";
    }
    if (type === "rotate") { base.rotationX = 0; base.rotationY = 0; base.rotationZ = 0; }
    if (type === "combined") {
      base.scale = 0.1;
      base.offset_x = 0;
      base.offset_y = 0;
      base.offset_z = 0;
      base.rotationY = 0;
    }
    if (type === "change_text") base.newText = "";
    if (type === "sound") {
      delete base.hologram;
      delete base.interpolation;
      base.sound = "minecraft:ui.button.click";
      base.volume = 1.0;
      base.pitch = 1.0;
    }
    if (type === "preset_animation") {
      base.preset = "pulse";
      base.intensity = 1.0;
      base.duration = 0.3;
    }
    return base;
  }

  const SPAWN_STEP_TYPES = [
    "play_once", "loop", "loop_pingpong", "yoyo",
  ];

  
  function makeSpawnAnimSection(el, onUpdate) {
    const sec = document.createElement("div");
    sec.className = "prop-section collapsible";
    const h = document.createElement("h3");
    const hasSteps = Array.isArray(el.spawn_steps) && el.spawn_steps.length > 0;
    h.textContent = (hasSteps ? "▾ " : "▸ ") + "Spawn animation";
    h.style.cursor = "pointer";
    h.style.userSelect = "none";
    sec.appendChild(h);

    const body = document.createElement("div");
    body.className = "prop-body";
    body.style.display = hasSteps ? "flex" : "none";
    body.style.flexDirection = "column";
    body.style.gap = "8px";

    h.addEventListener("click", () => {
      const open = body.style.display === "none";
      body.style.display = open ? "flex" : "none";
      h.textContent = (open ? "▾ " : "▸ ") + "Spawn animation";
    });

    body.appendChild(makeOptionalSelect("trigger", el.spawn_trigger,
      ["", "immediate", "after_seconds", "after_text_animation_end"],
      (v) => { el.spawn_trigger = v; }));
    body.appendChild(makeOptionalNumber("delay_seconds", el.spawn_delay, 0.05,
      (v) => { el.spawn_delay = v; }));
    body.appendChild(makeInput("animation_to_end (wait for this hologram)",
      el.spawn_wait_hologram || "", (v) => { el.spawn_wait_hologram = v; }));

    if (!el.spawn_steps) el.spawn_steps = [];
    el.spawn_steps.forEach((step, idx) => {
      const card = document.createElement("div");
      card.className = "hover-card";

      const head = document.createElement("div");
      head.className = "hover-card-header";
      const title = document.createElement("strong");
      title.textContent = "Step " + (idx + 1) + " (" + (step.type || "play_once") + ")";
      const x = document.createElement("button");
      x.className = "x";
      x.textContent = "×";
      x.addEventListener("click", () => {
        el.spawn_steps.splice(idx, 1);
        onUpdate();
      });
      head.appendChild(title);
      head.appendChild(x);
      card.appendChild(head);

      card.appendChild(makeSelect("type", step.type || "play_once", SPAWN_STEP_TYPES, (v) => {
        step.type = v;
      }));
      card.appendChild(makeNumber("duration (ticks)", step.duration != null ? step.duration : 20, 1, (v) => {
        step.duration = Math.round(v);
      }));
      card.appendChild(makeGrid([
        makeOptionalNumber("from_x", step.from_x, 0.01, (v) => { step.from_x = v; }),
        makeOptionalNumber("from_y", step.from_y, 0.01, (v) => { step.from_y = v; }),
        makeOptionalNumber("from_z", step.from_z, 0.01, (v) => { step.from_z = v; }),
      ]));
      card.appendChild(makeGrid([
        makeOptionalNumber("to_x", step.to_x, 0.01, (v) => { step.to_x = v; }),
        makeOptionalNumber("to_y", step.to_y, 0.01, (v) => { step.to_y = v; }),
        makeOptionalNumber("to_z", step.to_z, 0.01, (v) => { step.to_z = v; }),
      ]));
      card.appendChild(makeGrid2([
        makeOptionalNumber("from_scale", step.from_scale, 0.01, (v) => { step.from_scale = v; }),
        makeOptionalNumber("to_scale", step.to_scale, 0.01, (v) => { step.to_scale = v; }),
      ]));

      body.appendChild(card);
    });

    const addBtn = document.createElement("button");
    addBtn.className = "btn";
    addBtn.style.fontSize = "11px";
    addBtn.textContent = "+ Add a step";
    addBtn.addEventListener("click", () => {
      el.spawn_steps.push({
        type: "play_once",
        duration: 20,
        from_scale: 0,
        to_scale: 1,
      });
      onUpdate();
    });
    body.appendChild(addBtn);

    sec.appendChild(body);
    return sec;
  }

  
  function makeHotbarSection(el, onUpdate) {
    const sec = document.createElement("div");
    sec.className = "prop-section collapsible";
    const h = document.createElement("h3");
    const enabled = !!(el.hotbar && el.hotbar.enabled);
    h.textContent = (enabled ? "▾ " : "▸ ") + "Hotbar / Scrollbar";
    h.style.cursor = "pointer";
    h.style.userSelect = "none";
    sec.appendChild(h);

    const body = document.createElement("div");
    body.className = "prop-body";
    body.style.display = enabled ? "flex" : "none";
    body.style.flexDirection = "column";
    body.style.gap = "8px";

    h.addEventListener("click", () => {
      const open = body.style.display === "none";
      body.style.display = open ? "flex" : "none";
      h.textContent = (open ? "▾ " : "▸ ") + "Hotbar / Scrollbar";
    });

    body.appendChild(makeCheckbox("Enable hotbar", enabled, (v) => {
      if (v) {
        if (!el.hotbar) {
          el.hotbar = {
            enabled: true,
            sequence_timeout_ms: undefined,
            cycle_steps: undefined,
            reset_accumulator_on_area_exit: undefined,
            on_step_forward: [],
            on_step_backward: [],
            on_cycle_forward: [],
            on_cycle_backward: [],
          };
        } else {
          el.hotbar.enabled = true;
        }
      } else {
        if (el.hotbar) el.hotbar.enabled = false;
      }
      onUpdate();
    }));

    if (enabled) {
      const hb = el.hotbar;
      body.appendChild(makeOptionalNumber("sequence_timeout_ms", hb.sequence_timeout_ms, 1, (v) => {
        hb.sequence_timeout_ms = isNum(v) ? Math.round(v) : undefined;
      }));
      body.appendChild(makeOptionalNumber("cycle_steps", hb.cycle_steps, 1, (v) => {
        hb.cycle_steps = isNum(v) ? Math.round(v) : undefined;
      }));
      body.appendChild(makeTriCheckbox("reset_accumulator_on_area_exit", hb.reset_accumulator_on_area_exit, (v) => {
        hb.reset_accumulator_on_area_exit = v;
      }));

      if (!hb.on_step_forward) hb.on_step_forward = [];
      if (!hb.on_step_backward) hb.on_step_backward = [];
      if (!hb.on_cycle_forward) hb.on_cycle_forward = [];
      if (!hb.on_cycle_backward) hb.on_cycle_backward = [];

      body.appendChild(makeHoverSection("on_step_forward", hb.on_step_forward, onUpdate));
      body.appendChild(makeHoverSection("on_step_backward", hb.on_step_backward, onUpdate));
      body.appendChild(makeHoverSection("on_cycle_forward", hb.on_cycle_forward, onUpdate));
      body.appendChild(makeHoverSection("on_cycle_backward", hb.on_cycle_backward, onUpdate));
    }

    sec.appendChild(body);
    return sec;
  }

  function makeHoverSection(title, list, onUpdate) {
    const sec = document.createElement("div");
    sec.className = "prop-section";
    const h = document.createElement("h3");
    h.textContent = title;
    sec.appendChild(h);

    const wrap = document.createElement("div");
    wrap.className = "hover-list";

    list.forEach((entry, idx) => {
      const card = document.createElement("div");
      card.className = "hover-card";

      const head = document.createElement("div");
      head.className = "hover-card-header";
      const t = document.createElement("strong");
      t.textContent = "Action " + (idx + 1) + " (" + (entry.type || "scale") + ")";
      const x = document.createElement("button");
      x.className = "x";
      x.textContent = "×";
      x.addEventListener("click", () => {
        list.splice(idx, 1);
        onUpdate();
      });
      head.appendChild(t);
      head.appendChild(x);
      card.appendChild(head);

      card.appendChild(makeSelect("type", entry.type || "scale", HOVER_TYPES, (v) => {
        entry.type = v;
        const def = defaultHoverEntry(v);
        Object.keys(def).forEach((k) => {
          if (entry[k] === undefined) entry[k] = def[k];
        });
        onUpdate();
      }));

      const type = entry.type || "scale";

      if (type !== "sound") {
        card.appendChild(makeInput("hologram (target)", entry.hologram || "", (v) => {
          entry.hologram = v;
        }));
      }

      if (type === "scale" || type === "combined") {
        card.appendChild(makeNumber("scale", entry.scale != null ? entry.scale : 0, 0.01, (v) => {
          entry.scale = v;
        }));
      }
      if (type === "move" || type === "combined") {
        card.appendChild(makeGrid([
          makeNumber("offset_x", entry.offset_x != null ? entry.offset_x : 0, 0.01, (v) => { entry.offset_x = v; }),
          makeNumber("offset_y", entry.offset_y != null ? entry.offset_y : 0, 0.01, (v) => { entry.offset_y = v; }),
          makeNumber("offset_z", entry.offset_z != null ? entry.offset_z : 0, 0.01, (v) => { entry.offset_z = v; }),
        ]));
        if (type === "move") {
          card.appendChild(makeSelect("mode", entry.mode || "cumulative",
            ["cumulative", "absolute", "precise"], (v) => {
            entry.mode = v;
          }));
          const holoListText = (entry.holograms || []).join("\n");
          card.appendChild(makeTextarea("holograms (multiple targets, 1/line — replaces 'hologram')",
            holoListText, (v) => {
              const arr = v.split("\n").map((s) => s.trim()).filter((s) => s.length > 0);
              entry.holograms = arr.length > 0 ? arr : undefined;
            }));
          card.appendChild(makeGrid([
            makeOptionalNumber("min_offset_x", entry.min_offset_x, 0.01, (v) => { entry.min_offset_x = v; }),
            makeOptionalNumber("min_offset_y", entry.min_offset_y, 0.01, (v) => { entry.min_offset_y = v; }),
            makeOptionalNumber("min_offset_z", entry.min_offset_z, 0.01, (v) => { entry.min_offset_z = v; }),
          ]));
          card.appendChild(makeGrid([
            makeOptionalNumber("max_offset_x", entry.max_offset_x, 0.01, (v) => { entry.max_offset_x = v; }),
            makeOptionalNumber("max_offset_y", entry.max_offset_y, 0.01, (v) => { entry.max_offset_y = v; }),
            makeOptionalNumber("max_offset_z", entry.max_offset_z, 0.01, (v) => { entry.max_offset_z = v; }),
          ]));
        }
      }
      if (type === "rotate" || type === "combined") {
        card.appendChild(makeGrid([
          makeNumber("rotationX", entry.rotationX != null ? entry.rotationX : 0, 1, (v) => { entry.rotationX = v; }),
          makeNumber("rotationY", entry.rotationY != null ? entry.rotationY : 0, 1, (v) => { entry.rotationY = v; }),
          makeNumber("rotationZ", entry.rotationZ != null ? entry.rotationZ : 0, 1, (v) => { entry.rotationZ = v; }),
        ]));
      }
      if (type === "change_text") {
        card.appendChild(makeInput(
          title === "on_unhover" ? "text (new text)" : "newText",
          (title === "on_unhover" ? entry.text : entry.newText) || "",
          (v) => {
            if (title === "on_unhover") entry.text = v;
            else entry.newText = v;
          }
        ));
      }
      if (type === "sound") {
        card.appendChild(makeInput("sound", entry.sound || "", (v) => { entry.sound = v; }));
        card.appendChild(makeGrid2([
          makeNumber("volume", entry.volume != null ? entry.volume : 1, 0.1, (v) => { entry.volume = v; }),
          makeNumber("pitch", entry.pitch != null ? entry.pitch : 1, 0.1, (v) => { entry.pitch = v; }),
        ]));
      }
      if (type === "preset_animation") {
        card.appendChild(makeSelect("preset", entry.preset || "pulse", PRESET_ANIMATIONS, (v) => {
          entry.preset = v;
        }));
        card.appendChild(makeGrid2([
          makeNumber("intensity", entry.intensity != null ? entry.intensity : 1, 0.1, (v) => { entry.intensity = v; }),
          makeNumber("cycles", entry.cycles != null ? entry.cycles : 1, 1, (v) => { entry.cycles = Math.round(v); }),
        ]));
        card.appendChild(makeSelect("axis", entry.axis || "",
          ["", "x", "y", "z"], (v) => { entry.axis = v || undefined; }));
      }

      if (type !== "sound") {
        card.appendChild(makeNumber("duration (s)", entry.duration != null ? entry.duration : 0, 0.05, (v) => {
          entry.duration = v;
        }));
        card.appendChild(makeSelect("interpolation", entry.interpolation || "ease_in_out",
          ["ease_in_out", "ease_in", "ease_out", "linear"], (v) => {
            entry.interpolation = v;
          }));
      }

      wrap.appendChild(card);
    });

    const addBtn = document.createElement("button");
    addBtn.className = "btn";
    addBtn.style.fontSize = "11px";
    addBtn.textContent = "+ Add an action";
    addBtn.addEventListener("click", () => {
      list.push(defaultHoverEntry("scale"));
      onUpdate();
    });

    sec.appendChild(wrap);
    sec.appendChild(addBtn);
    return sec;
  }

  function refreshPropsValues(el) {
    const inputs = propsPanel.querySelectorAll('input[type="number"]');
    inputs.forEach((inp) => {
      const f = inp.dataset.field;
      if (!f) return;
      if (el[f] !== undefined) inp.value = el[f];
    });
  }

  
  function addElement(type) {
    const el = createElement(type);
    state.elements.push(el);
    state.selectedId = el.id;
    renderCanvas();
    renderElementList();
    renderProperties();
  }

  function duplicateElement(el) {
    const copy = JSON.parse(JSON.stringify(el));
    copy.id = uid();
    copy.name = el.name + "_copy";
    if (copy.type === "clickable") {
      copy.min_x += 0.2;
      copy.max_x += 0.2;
    } else {
      copy.offset_x += 0.2;
    }
    state.elements.push(copy);
    state.selectedId = copy.id;
    renderCanvas();
    renderElementList();
    renderProperties();
  }

  function deleteElement(el) {
    const idx = state.elements.findIndex((e) => e.id === el.id);
    if (idx >= 0) {
      state.elements.splice(idx, 1);
      state.selectedId = null;
      renderCanvas();
      renderElementList();
      renderProperties();
    }
  }

  
  const MAX_IMAGE_SIZE = 256;

  function handleImageUpload(files) {
    const arr = Array.from(files);
    let processed = 0;
    let resizedCount = 0;
    arr.forEach((file) => {
      const reader = new FileReader();
      reader.onload = function (e) {
        const dataUrl = e.target.result;
        const img = new Image();
        img.onload = function () {
          let w = img.width;
          let h = img.height;
          const origW = w;
          const origH = h;
          if (w > MAX_IMAGE_SIZE || h > MAX_IMAGE_SIZE) {
            const ratio = Math.min(MAX_IMAGE_SIZE / w, MAX_IMAGE_SIZE / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
            resizedCount++;
          }

          const cv = document.createElement("canvas");
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, w, h);
          const pngDataUrl = cv.toDataURL("image/png");

          const baseName = slug(file.name.replace(/\.[^.]+$/, ""));
          let name = baseName;
          let i = 1;
          while (state.images.find((im) => im.name === name)) {
            name = baseName + "_" + i++;
          }
          state.images.push({
            name: name,
            dataUrl: pngDataUrl,
            width: w,
            height: h,
            origWidth: origW,
            origHeight: origH,
            provider: "itemsadder",
            scale_ratio: 32,
            y_position: 0,
            permission: "",
            symbol: "",
          });
          processed++;
          if (processed === arr.length) {
            renderImageLibrary();
            let msg = arr.length + " image(s) added";
            if (resizedCount > 0) {
              msg += " • " + resizedCount + " resized to " + MAX_IMAGE_SIZE + "px max";
            }
            showToast(msg, "success");
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderImageLibrary() {
    imageLibraryEl.innerHTML = "";
    if (state.images.length === 0) {
      imageLibraryEl.innerHTML = '<p class="help" style="grid-column: 1/-1;">No images imported.</p>';
      return;
    }
    state.images.forEach((img) => {
      const thumb = document.createElement("div");
      thumb.className = "image-thumb";
      thumb.title = "Click: add to menu  •  ⚙: ItemsAdder config  •  ×: delete";

      const i = document.createElement("img");
      i.src = img.dataUrl;
      thumb.appendChild(i);

      const name = document.createElement("div");
      name.className = "name";
      name.textContent = img.name;
      thumb.appendChild(name);

      const cfg = document.createElement("button");
      cfg.className = "cfg";
      cfg.textContent = "⚙";
      cfg.title = "Configure ItemsAdder parameters";
      cfg.addEventListener("click", (e) => {
        e.stopPropagation();
        openImageConfig(img);
      });
      thumb.appendChild(cfg);

      const del = document.createElement("button");
      del.className = "del";
      del.textContent = "×";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        if (confirm('Delete "' + img.name + '" ?')) {
          state.images = state.images.filter((im) => im.name !== img.name);
          renderImageLibrary();
        }
      });
      thumb.appendChild(del);

      thumb.addEventListener("click", () => {
        const el = createElement("image", { imageName: img.name, name: img.name });
        state.elements.push(el);
        state.selectedId = el.id;
        renderCanvas();
        renderElementList();
        renderProperties();
      });

      imageLibraryEl.appendChild(thumb);
    });
  }

  
  function openImageConfig(img) {
    const prev = document.getElementById("imageConfigModal");
    if (prev) prev.remove();

    const overlay = document.createElement("div");
    overlay.id = "imageConfigModal";
    overlay.className = "modal-overlay";

    const modal = document.createElement("div");
    modal.className = "modal";

    const title = document.createElement("h2");
    title.textContent = "ItemsAdder config — " + img.name;
    modal.appendChild(title);

    const resInfo = document.createElement("div");
    resInfo.style.fontSize = "11px";
    resInfo.style.color = "var(--text-dim)";
    let resText = "Resolution: " + img.width + "×" + img.height + " px";
    if (img.origWidth && (img.origWidth !== img.width || img.origHeight !== img.height)) {
      resText += "  (original: " + img.origWidth + "×" + img.origHeight + " — resized)";
    }
    resInfo.textContent = resText;
    modal.appendChild(resInfo);

    const body = document.createElement("div");
    body.className = "modal-body";

    body.appendChild(makeInput("Name (font_image key)", img.name, (v) => {
      const clean = slug(v);
      if (!clean || clean === img.name) return;
      if (state.images.find((im) => im.name === clean)) {
        showToast("Name already in use", "error");
        return;
      }
      state.elements.forEach((el) => {
        if (el.type === "image" && el.imageName === img.name) {
          el.imageName = clean;
        }
      });
      img.name = clean;
      title.textContent = "ItemsAdder config — " + clean;
    }));

    body.appendChild(makeSelect("Provider (texture pack)", img.provider || "itemsadder",
      ["itemsadder", "craftengine", "nexo"], (v) => {
        img.provider = v;
      }));
    body.appendChild(makeNumber("scale_ratio", img.scale_ratio != null ? img.scale_ratio : 255, 1, (v) => {
      img.scale_ratio = Math.round(v);
    }));
    body.appendChild(makeNumber("y_position", img.y_position != null ? img.y_position : 0, 1, (v) => {
      img.y_position = Math.round(v);
    }));
    body.appendChild(makeInput("permission (empty = none)", img.permission || "", (v) => {
      img.permission = v;
    }));
    body.appendChild(makeInput("symbol (empty = auto)", img.symbol || "", (v) => {
      img.symbol = v;
    }));

    const info = document.createElement("p");
    info.className = "help";
    info.style.marginTop = "8px";
    info.innerHTML =
      "Tips:<br>" +
      "• <b>scale_ratio</b>: higher = larger image in-game<br>" +
      "• <b>y_position</b>: vertical offset (negative = higher)<br>" +
      "• <b>permission</b>: leave empty to show for all players<br>" +
      "• <b>symbol</b>: unique Unicode character — leave empty for auto-generation";
    body.appendChild(info);

    modal.appendChild(body);

    const footer = document.createElement("div");
    footer.className = "modal-footer";
    const preview = document.createElement("img");
    preview.src = img.dataUrl;
    preview.className = "modal-preview";
    footer.appendChild(preview);
    const closeBtn = makeBtn("Close", () => {
      overlay.remove();
      renderImageLibrary();
      renderProperties();
    }, "btn-primary");
    footer.appendChild(closeBtn);
    modal.appendChild(footer);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        overlay.remove();
        renderImageLibrary();
        renderProperties();
      }
    });
  }

  
  function renderPreviewAt(container, fov, previewW, previewH) {
    container.innerHTML = "";
    container.style.width = previewW + "px";
    container.style.height = previewH + "px";
    container.style.position = "relative";
    container.style.background = "#0c0f17";
    container.style.border = "1px solid var(--border)";
    container.style.borderRadius = "4px";
    container.style.overflow = "hidden";
    container.style.flexShrink = "0";

    const axV = document.createElement("div");
    axV.style.cssText = "position:absolute;top:0;bottom:0;left:50%;width:1px;background:rgba(255,255,255,0.06);pointer-events:none;";
    container.appendChild(axV);
    const axH = document.createElement("div");
    axH.style.cssText = "position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(255,255,255,0.06);pointer-events:none;";
    container.appendChild(axH);

    state.elements.forEach((el) => {
      if (el.type === "clickable") {
        const tl = gameToPxIn(el.min_x, el.max_y, REF_Z, previewW, previewH, fov);
        const br = gameToPxIn(el.max_x, el.min_y, REF_Z, previewW, previewH, fov);
        const div = document.createElement("div");
        div.style.cssText =
          "position:absolute;border:1px dashed rgba(250,204,21,0.6);" +
          "background:rgba(250,204,21,0.05);box-sizing:border-box;pointer-events:none;";
        div.style.left = tl.px + "px";
        div.style.top = tl.py + "px";
        div.style.width = Math.max(0, br.px - tl.px) + "px";
        div.style.height = Math.max(0, br.py - tl.py) + "px";
        container.appendChild(div);
        return;
      }

      const pos = gameToPxIn(el.offset_x, el.offset_y, el.offset_z, previewW, previewH, fov);
      const div = document.createElement("div");
      div.style.position = "absolute";
      div.style.left = pos.px + "px";
      div.style.top = pos.py + "px";
      div.style.transform = "translate(-50%, -50%)";
      div.style.pointerEvents = "none";
      div.style.whiteSpace = "nowrap";
      div.style.display = "flex";
      div.style.alignItems = "center";
      div.style.justifyContent = "center";

      const absZ = Math.abs(el.offset_z || REF_Z);
      const zFactor = REF_Z / absZ;

      if (el.type === "image") {
        const img = state.images.find((i) => i.name === el.imageName);
        const imgAspect = img ? (img.width / img.height) : 1;
        const screenAspect = previewW / previewH;
        const effectiveScale = el.scale * zFactor * (state.sizeCalibration || 1);
        let w, h;
        if (imgAspect >= screenAspect) {
          w = previewW * effectiveScale;
          h = w / imgAspect;
        } else {
          h = previewH * effectiveScale;
          w = h * imgAspect;
        }
        w = Math.max(3, w);
        h = Math.max(3, h);
        div.style.width = w + "px";
        div.style.height = h + "px";
        if (img) {
          const tag = document.createElement("img");
          tag.src = img.dataUrl;
          tag.style.cssText = "max-width:100%;max-height:100%;object-fit:contain;image-rendering:pixelated;";
          div.appendChild(tag);
        } else {
          div.style.border = "1px dashed rgba(155,163,184,0.5)";
          div.style.color = "var(--text-dim)";
          div.style.fontSize = "9px";
          div.textContent = "?";
        }
      } else {
        const scaleRatio = previewH / state.canvasH;
        const visualScale = el.scale * 80 * zFactor * scaleRatio;
        div.style.fontSize = Math.max(6, visualScale * 0.7) + "px";
        div.style.color = "white";
        div.style.fontWeight = "700";
        div.style.textShadow = "1px 1px 0 rgba(0,0,0,0.6)";
        div.style.padding = "1px 2px";
        if (el.type === "placeholder") div.style.fontStyle = "italic";
        div.textContent = (el.text || "Texte").replace(/§./g, "");
      }

      if (!el.visible) div.style.opacity = "0.35";
      container.appendChild(div);
    });
  }

  
  function openMultiFovPreview() {
    const prev = document.getElementById("fovPreviewModal");
    if (prev) prev.remove();

    const overlay = document.createElement("div");
    overlay.id = "fovPreviewModal";
    overlay.className = "modal-overlay";

    const modal = document.createElement("div");
    modal.className = "modal";
    modal.style.maxWidth = "96vw";
    modal.style.width = "1250px";
    modal.style.maxHeight = "92vh";
    modal.style.overflowY = "auto";

    const title = document.createElement("h2");
    title.textContent = "Multi-FOV preview";
    modal.appendChild(title);

    const hint = document.createElement("p");
    hint.className = "help";
    hint.innerHTML =
      "Simultaneous preview of your menu at four different FOV values. " +
      "Make sure your important elements stay <b>visible and readable</b> at all FOV values used by your players. " +
      "Elements close to the center barely move; those near the edges vary a lot.";
    modal.appendChild(hint);

    const grid = document.createElement("div");
    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "1fr 1fr";
    grid.style.gap = "14px";
    grid.style.marginTop = "14px";

    const aspect = state.canvasW / state.canvasH;
    const previewW = 560;
    const previewH = Math.round(previewW / aspect);

    const fovsToShow = [60, 75, 90, 110];
    fovsToShow.forEach((fov) => {
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.gap = "6px";
      wrap.style.alignItems = "flex-start";

      const label = document.createElement("div");
      label.style.cssText = "font-size:11px;font-weight:600;color:var(--text);text-transform:uppercase;letter-spacing:0.05em;";
      const fovName = fov === 60 ? "Narrow" : fov === 75 ? "Normal" : fov === 90 ? "Wide" : "Very wide";
      label.textContent = "FOV " + fov + "°  •  " + fovName;
      wrap.appendChild(label);

      const pv = document.createElement("div");
      renderPreviewAt(pv, fov, previewW, previewH);
      wrap.appendChild(pv);

      grid.appendChild(wrap);
    });

    modal.appendChild(grid);

    const footer = document.createElement("div");
    footer.className = "modal-footer";
    const info = document.createElement("span");
    info.className = "help";
    info.style.marginRight = "auto";
    info.textContent = "Aspect: " + state.aspectKey + "  •  Canvas : " + state.canvasW + "×" + state.canvasH;
    footer.appendChild(info);

    const refreshBtn = makeBtn("Refresh", () => openMultiFovPreview());
    footer.appendChild(refreshBtn);
    const closeBtn = makeBtn("Close", () => overlay.remove(), "btn-primary");
    footer.appendChild(closeBtn);
    modal.appendChild(footer);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.remove();
    });

    const onKey = (e) => {
      if (e.key === "Escape") {
        overlay.remove();
        document.removeEventListener("keydown", onKey);
      }
    };
    document.addEventListener("keydown", onKey);
  }

  
  async function exportZip() {
    if (!window.JSZip) {
      showToast("JSZip not loaded", "error");
      return;
    }
    const zip = new JSZip();
    const menuName = (state.menuName || "menu").replace(/[^a-zA-Z0-9_]/g, "_");
    const ns = (state.namespace || "menu").replace(/[^a-zA-Z0-9_]/g, "_");

    
    const holoObj = {};
    if (state.group) holoObj.group = YAMLOut.quoted(state.group);
    if (state.alias) holoObj.alias = YAMLOut.quoted(state.alias);
    if (state.sound) holoObj.sound = YAMLOut.quoted(state.sound);

    const oa = {};
    if (state.openAnimPreset) oa.preset = YAMLOut.quoted(state.openAnimPreset);
    if (isNum(state.openAnimDuration)) oa.duration = YAMLOut.floatStr(state.openAnimDuration);
    if (isNum(state.openAnimStagger)) oa.stagger_delay = YAMLOut.floatStr(state.openAnimStagger);
    if (Object.keys(oa).length > 0) holoObj.open_animation = oa;

    state.elements
      .filter((e) => e.type !== "clickable")
      .forEach((el) => {
        holoObj[el.name] = serializeHologramEntry(el);
      });

    const holoYaml = YAMLOut.toYAML(holoObj) + "\n";
    zip.file("CursorCs/config/holograms/" + menuName + ".yml", holoYaml);

    
    const clickObj = {};
    state.elements
      .filter((e) => e.type === "clickable")
      .forEach((el) => {
        clickObj[el.name] = serializeClickableEntry(el);
      });

    const clickYaml = YAMLOut.toYAML(clickObj) + "\n";
    zip.file("CursorCs/config/clickable/" + menuName + ".yml", clickYaml);

    
    const iaImages = state.images.filter((i) => !i.provider || i.provider === "itemsadder");
    if (iaImages.length > 0) {
      const fontImages = {};
      iaImages.forEach((img) => {
        const entry = {};
        if (img.permission) {
          entry.permission = YAMLOut.raw(img.permission);
        }
        if (img.symbol) {
          entry.symbol = YAMLOut.quoted(img.symbol);
        }
        entry.path = YAMLOut.quoted(img.name);
        entry.scale_ratio = isNum(img.scale_ratio) ? img.scale_ratio : 255;
        entry.y_position = isNum(img.y_position) ? img.y_position : 0;
        entry.show_in_gui = true;
        fontImages[img.name] = entry;
      });
      const iaConfig = {
        info: { namespace: YAMLOut.quoted(ns) },
        font_images: fontImages,
      };
      const iaYaml = YAMLOut.toYAML(iaConfig) + "\n";
      zip.file(
        "ItemsAdder/contents/" + ns + "/configs/" + menuName + "/" + menuName + ".yml",
        iaYaml
      );

      for (const img of iaImages) {
        const blob = await dataUrlToBlob(img.dataUrl);
        zip.file(
          "ItemsAdder/contents/" + ns + "/resourcepack/assets/" + ns + "/textures/" + img.name + ".png",
          blob
        );
      }
    }

    
    const ceImages = state.images.filter((i) => i.provider === "craftengine");
    if (ceImages.length > 0) {
      for (const img of ceImages) {
        const blob = await dataUrlToBlob(img.dataUrl);
        zip.file("CraftEngine/resources/image/" + ns + "/" + img.name + ".png", blob);
      }
      zip.file(
        "CraftEngine/README.txt",
        "CraftEngine images\n" +
          "==================\n" +
          "Placeholder used in YAML: <image:" + ns + ":<nom>>\n\n" +
          "Configure them in CraftEngine according to your usual structure:\n" +
          "- Copy the PNGs into your CraftEngine pack\n" +
          "- Declare the images in the CraftEngine config file\n" +
          "- Reload the pack\n"
      );
    }

    
    const nexoImages = state.images.filter((i) => i.provider === "nexo");
    if (nexoImages.length > 0) {
      for (const img of nexoImages) {
        const blob = await dataUrlToBlob(img.dataUrl);
        zip.file("Nexo/pack/assets/" + ns + "/textures/" + img.name + ".png", blob);
      }
      zip.file(
        "Nexo/README.txt",
        "Nexo images\n" +
          "===========\n" +
          "Placeholder used in YAML: %nexo_<name>%\n\n" +
          "Configure them in Nexo according to your usual structure:\n" +
          "- Copy the PNGs into your Nexo pack\n" +
          "- Declare the glyphs in the Nexo config\n" +
          "- Reload the pack\n"
      );
    }

    zip.file(
      "README.txt",
      "Menu generated by CursorCs Menu Builder\n" +
        "==========================================\n" +
        "Menu: " + menuName + "\n" +
        "Namespace: " + ns + "\n" +
        "Elements: " + state.elements.length + "\n" +
        "Images: " + state.images.length + "\n\n" +
        "Installation:\n" +
        "1. Merge the 'CursorCs/' folder into plugins/CursorCs/\n" +
        (state.images.length > 0
          ? "2. Merge the 'ItemsAdder/' folder into plugins/ItemsAdder/\n" +
            "3. In game: /iazip then /iareload\n" +
            "4. Client side: F3+T to reload textures\n"
          : "") +
        "\nUseful CursorCs commands:\n" +
        "  /cursor start               - Enable cursor mode\n" +
        (state.group
          ? "  /cursor start " + state.group + "         - Open this menu directly\n"
          : "") +
        (state.alias
          ? "  /cursor start " + state.alias + "         - Open via alias\n"
          : "") +
        "  /cursor stop                - Disable cursor mode\n" +
        "  /cursor reload              - Reload everything\n" +
        "  /cursor reloadholograms     - Reload only holograms\n" +
        "  /cursor reloadclickable     - Reload only clickable areas\n" +
        "  /cursor editor              - In-game editor mode\n" +
        "  /cursor debug               - Mode debug\n" +
        "  /cursor area                - Capture zone coordinates\n" +
        "  /cursor select <name>       - Select a hologram\n" +
        "  /cursor fov <value|reset>   - FOV-based distance (30-170)\n"
    );

    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, menuName + "_export.zip");
    showToast("ZIP export generated", "success");
  }

  
  function imagePlaceholder(img) {
    if (!img) return "";
    const name = img.name;
    switch (img.provider) {
      case "craftengine":
        return "<image:" + (state.namespace || "menu") + ":" + name + ">";
      case "nexo":
        return "%nexo_" + name + "%";
      case "itemsadder":
      default:
        return "%img_" + name + "%";
    }
  }

  
  function serializeHologramEntry(el) {
    let textContent;
    if (el.type === "image") {
      const img = state.images.find((i) => i.name === el.imageName);
      textContent = imagePlaceholder(img);
    } else if (el.type === "placeholder") {
      textContent = el.text;
    } else if (el.contentType === "item") {
      textContent = "item:" + (el.text || "");
    } else if (el.contentType === "block") {
      textContent = "block:" + (el.text || "");
    } else if (el.contentType === "entity") {
      textContent = "entity:" + (el.text || "");
    } else {
      textContent = (el.color || "") + (el.text || "");
    }

    const entry = {};
    entry.text = YAMLOut.block(textContent);
    entry.offset_x = YAMLOut.floatStr(el.offset_x);
    entry.offset_y = YAMLOut.floatStr(el.offset_y);
    entry.offset_z = YAMLOut.floatStr(el.offset_z);
    entry.scale = YAMLOut.floatStr(el.scale);
    entry.rotation_x = YAMLOut.floatStr(el.rotation_x);
    entry.rotation_y = YAMLOut.floatStr(el.rotation_y);
    entry.rotation_z = YAMLOut.floatStr(el.rotation_z);
    entry.visible = el.visible !== false;
    entry.alignment = YAMLOut.raw(el.alignment || "CENTER");

    if (isNum(el.line_width)) entry.line_width = el.line_width;
    if (isNum(el.opacity)) entry.opacity = el.opacity;
    if (el.billboard) entry.billboard = YAMLOut.quoted(el.billboard);
    if (el.see_through === true || el.see_through === false) entry.see_through = el.see_through;
    if (el.shadow === true || el.shadow === false) entry.shadow = el.shadow;
    if (isNum(el.background_r)) entry.background_r = el.background_r;
    if (isNum(el.background_g)) entry.background_g = el.background_g;
    if (isNum(el.background_b)) entry.background_b = el.background_b;
    if (isNum(el.background_a)) entry.background_a = el.background_a;
    if (isNum(el.brightness_block)) entry.brightness_block = el.brightness_block;
    if (isNum(el.brightness_sky)) entry.brightness_sky = el.brightness_sky;

    const anim = {};
    if (el.animation_enabled === true || el.animation_enabled === false) anim.enabled = el.animation_enabled;
    if (el.animation_type) anim.type = YAMLOut.quoted(el.animation_type);
    if (isNum(el.animation_interval_ticks)) anim.interval_ticks = el.animation_interval_ticks;
    if (Array.isArray(el.animation_frames) && el.animation_frames.length > 0) {
      anim.frames = el.animation_frames.map((f) => YAMLOut.quoted(f));
    }
    if (Object.keys(anim).length > 0) entry.animation = anim;

    if (isNum(el.placeholder_refresh_interval_ticks)) {
      entry.placeholder_refresh_interval_ticks = el.placeholder_refresh_interval_ticks;
    }

    const hasSteps = Array.isArray(el.spawn_steps) && el.spawn_steps.length > 0;
    const hasSpawnMeta = el.spawn_trigger || isNum(el.spawn_delay) || el.spawn_wait_hologram;
    if (hasSteps || hasSpawnMeta) {
      const anims = {};
      if (el.spawn_trigger) anims.trigger = YAMLOut.quoted(el.spawn_trigger);
      if (isNum(el.spawn_delay)) anims.delay_seconds = YAMLOut.floatStr(el.spawn_delay);
      if (el.spawn_wait_hologram) anims.animation_to_end = YAMLOut.quoted(el.spawn_wait_hologram);
      if (hasSteps) {
        el.spawn_steps.forEach((step, idx) => {
          const s = {};
          s.type = YAMLOut.quoted(step.type || "play_once");
          if (isNum(step.duration)) s.duration = step.duration;
          if (isNum(step.from_x)) s.from_x = YAMLOut.floatStr(step.from_x);
          if (isNum(step.to_x)) s.to_x = YAMLOut.floatStr(step.to_x);
          if (isNum(step.from_y)) s.from_y = YAMLOut.floatStr(step.from_y);
          if (isNum(step.to_y)) s.to_y = YAMLOut.floatStr(step.to_y);
          if (isNum(step.from_z)) s.from_z = YAMLOut.floatStr(step.from_z);
          if (isNum(step.to_z)) s.to_z = YAMLOut.floatStr(step.to_z);
          if (isNum(step.from_scale)) s.from_scale = YAMLOut.floatStr(step.from_scale);
          if (isNum(step.to_scale)) s.to_scale = YAMLOut.floatStr(step.to_scale);
          anims[idx + 1] = s;
        });
      }
      entry.animations = anims;
    }

    return entry;
  }

  
  function serializeClickableEntry(el) {
    const entry = {
      min_x: YAMLOut.floatStr(el.min_x),
      max_x: YAMLOut.floatStr(el.max_x),
      min_y: YAMLOut.floatStr(el.min_y),
      max_y: YAMLOut.floatStr(el.max_y),
    };

    if (el.action) {
      entry.action = YAMLOut.quoted(el.action);

      if (el.action === "change_hologram") {
        if (el.hologram_to_change) entry.hologram_to_change = YAMLOut.quoted(el.hologram_to_change);
        if (el.new_text) entry.new_text = YAMLOut.quoted(el.new_text);
        if (el.change_to) entry.change_to = YAMLOut.quoted(el.change_to);
        if (el.message) entry.message = YAMLOut.quoted(el.message);
      } else if (el.action === "apply_holograms" || el.action === "apply_group") {
        if (el.change_to) entry.change_to = YAMLOut.quoted(el.change_to);
      } else if (el.action === "command") {
        if (el.command) entry.command = YAMLOut.quoted(el.command);
      } else if (el.action === "open_url") {
        if (el.url) entry.url = YAMLOut.quoted(el.url);
        if (el.link_text) entry.link_text = YAMLOut.quoted(el.link_text);
        if (el.hover_text) entry.hover_text = YAMLOut.quoted(el.hover_text);
      }
    }

    if (isNum(el.priority)) entry.priority = el.priority;

    if (el.conditions) {
      const cond = {};
      ["required_group", "required_class", "group_exists", "has_class", "class_contains"].forEach((k) => {
        const v = el.conditions[k];
        if (v !== undefined && v !== null && v !== "") {
          cond[k] = YAMLOut.quoted(v);
        }
      });
      if (Object.keys(cond).length > 0) entry.conditions = cond;
    }

    if (el.on_hover && el.on_hover.length) {
      entry.on_hover = el.on_hover.map(serializeHoverAction);
    }
    if (el.on_unhover && el.on_unhover.length) {
      entry.on_unhover = el.on_unhover.map(serializeHoverAction);
    }
    if (el.on_click && el.on_click.length) {
      entry.on_click = el.on_click.map(serializeHoverAction);
    }

    if (el.hotbar && el.hotbar.enabled) {
      const hb = {};
      hb.enabled = true;
      if (isNum(el.hotbar.sequence_timeout_ms)) hb.sequence_timeout_ms = el.hotbar.sequence_timeout_ms;
      if (isNum(el.hotbar.cycle_steps)) hb.cycle_steps = el.hotbar.cycle_steps;
      if (el.hotbar.reset_accumulator_on_area_exit === true ||
          el.hotbar.reset_accumulator_on_area_exit === false) {
        hb.reset_accumulator_on_area_exit = el.hotbar.reset_accumulator_on_area_exit;
      }
      ["on_step_forward", "on_step_backward", "on_cycle_forward", "on_cycle_backward"].forEach((k) => {
        if (el.hotbar[k] && el.hotbar[k].length) {
          hb[k] = el.hotbar[k].map(serializeHoverAction);
        }
      });
      entry.hotbar = hb;
    }
    return entry;
  }

  
  function serializeHoverAction(a) {
    const type = a.type || "scale";
    const out = {
      type: YAMLOut.quoted(type),
    };

    if (type !== "sound") {
      out.hologram = YAMLOut.quoted(a.hologram || "");
    }

    if (type === "scale" || type === "combined") {
      out.scale = YAMLOut.floatStr(a.scale != null ? a.scale : 0);
    }
    if (type === "move" || type === "combined") {
      if (isNum(a.offset_x)) out.offset_x = YAMLOut.floatStr(a.offset_x);
      if (isNum(a.offset_y)) out.offset_y = YAMLOut.floatStr(a.offset_y);
      if (isNum(a.offset_z)) out.offset_z = YAMLOut.floatStr(a.offset_z);
      if (type === "move") {
        if (a.mode) out.mode = YAMLOut.quoted(a.mode);
        if (Array.isArray(a.holograms) && a.holograms.length > 0) {
          out.holograms = a.holograms.map((h) => YAMLOut.quoted(h));
          delete out.hologram;
        }
        if (isNum(a.min_offset_x)) out.min_offset_x = YAMLOut.floatStr(a.min_offset_x);
        if (isNum(a.min_offset_y)) out.min_offset_y = YAMLOut.floatStr(a.min_offset_y);
        if (isNum(a.min_offset_z)) out.min_offset_z = YAMLOut.floatStr(a.min_offset_z);
        if (isNum(a.max_offset_x)) out.max_offset_x = YAMLOut.floatStr(a.max_offset_x);
        if (isNum(a.max_offset_y)) out.max_offset_y = YAMLOut.floatStr(a.max_offset_y);
        if (isNum(a.max_offset_z)) out.max_offset_z = YAMLOut.floatStr(a.max_offset_z);
      }
    }
    if (type === "rotate" || type === "combined") {
      if (isNum(a.rotationX)) out.rotationX = YAMLOut.floatStr(a.rotationX);
      if (isNum(a.rotationY)) out.rotationY = YAMLOut.floatStr(a.rotationY);
      if (isNum(a.rotationZ)) out.rotationZ = YAMLOut.floatStr(a.rotationZ);
    }
    if (type === "change_text") {
      if (a.newText) out.newText = YAMLOut.quoted(a.newText);
      if (a.text) out.text = YAMLOut.quoted(a.text);
    }
    if (type === "sound") {
      if (a.sound) out.sound = YAMLOut.quoted(a.sound);
      if (isNum(a.volume)) out.volume = YAMLOut.floatStr(a.volume);
      if (isNum(a.pitch)) out.pitch = YAMLOut.floatStr(a.pitch);
      return out;
    }
    if (type === "preset_animation") {
      if (a.preset) out.preset = YAMLOut.quoted(a.preset);
      if (isNum(a.intensity)) out.intensity = YAMLOut.floatStr(a.intensity);
      if (isNum(a.cycles)) out.cycles = a.cycles;
      if (a.axis) out.axis = YAMLOut.quoted(a.axis);
    }

    out.duration = YAMLOut.floatStr(a.duration != null ? a.duration : 0);
    out.interpolation = YAMLOut.quoted(a.interpolation || "ease_in_out");
    return out;
  }

  function isNum(v) {
    return typeof v === "number" && !isNaN(v);
  }

  function dataUrlToBlob(dataUrl) {
    return fetch(dataUrl).then((r) => r.blob());
  }

  
  function saveProject() {
    const data = {
      version: 3,
      menuName: state.menuName,
      namespace: state.namespace,
      group: state.group,
      alias: state.alias,
      sound: state.sound,
      openAnimPreset: state.openAnimPreset,
      openAnimDuration: state.openAnimDuration,
      openAnimStagger: state.openAnimStagger,
      elements: state.elements,
      images: state.images.map((i) => ({
        name: i.name,
        dataUrl: i.dataUrl,
        width: i.width,
        height: i.height,
        scale_ratio: i.scale_ratio,
        y_position: i.y_position,
        permission: i.permission,
        symbol: i.symbol,
      })),
    };
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    saveAs(blob, (state.menuName || "menu") + "_project.json");
    showToast("Project saved", "success");
  }

  function loadProject(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const data = JSON.parse(e.target.result);
        state.menuName = data.menuName || "menu";
        state.namespace = data.namespace || "menu";
        state.group = data.group || "";
        state.alias = data.alias || "";
        state.sound = data.sound || "";
        state.openAnimPreset = data.openAnimPreset || "";
        state.openAnimDuration = data.openAnimDuration;
        state.openAnimStagger = data.openAnimStagger;
        state.elements = data.elements || [];
        state.images = (data.images || []).map((i) => ({
          name: i.name,
          dataUrl: i.dataUrl,
          width: i.width,
          height: i.height,
          scale_ratio: i.scale_ratio != null ? i.scale_ratio : 255,
          y_position: i.y_position != null ? i.y_position : 0,
          permission: i.permission || "",
          symbol: i.symbol || "",
        }));
        let maxId = 0;
        state.elements.forEach((el) => {
          const m = /el_(\d+)/.exec(el.id || "");
          if (m) maxId = Math.max(maxId, parseInt(m[1]));
        });
        state.nextId = maxId + 1;
        state.selectedId = null;
        $("#menuName").value = state.menuName;
        $("#iaNamespace").value = state.namespace;
        $("#menuGroup").value = state.group;
        renderCanvas();
        renderElementList();
        renderImageLibrary();
        renderProperties();
        showToast("Project loaded", "success");
      } catch (err) {
        showToast("Loading error: " + err.message, "error");
      }
    };
    reader.readAsText(file);
  }

  function newProject() {
    if (state.elements.length > 0 && !confirm("Clear current project?")) return;
    state.elements = [];
    state.images = [];
    state.selectedId = null;
    state.nextId = 1;
    renderCanvas();
    renderElementList();
    renderImageLibrary();
    renderProperties();
  }

  
  
  function applyTransform() {
    canvasInner.style.width = state.canvasW + "px";
    canvasInner.style.height = state.canvasH + "px";
    canvasInner.style.transform =
      "translate(" + state.panX + "px, " + state.panY + "px) scale(" + state.zoom + ")";
    $("#zoomLabel").textContent = Math.round(state.zoom * 100) + "%";
  }

  function setZoom(z) {
    state.zoom = clamp(z, 0.1, 4);
    applyTransform();
  }

  
  function zoomAt(newZoom, pivotX, pivotY) {
    const z = clamp(newZoom, 0.1, 4);
    const cx = (pivotX - state.panX) / state.zoom;
    const cy = (pivotY - state.panY) / state.zoom;
    state.zoom = z;
    state.panX = pivotX - cx * z;
    state.panY = pivotY - cy * z;
    applyTransform();
  }

  
  function centerCanvas() {
    const rect = canvas.getBoundingClientRect();
    state.panX = (rect.width - state.canvasW * state.zoom) / 2;
    state.panY = (rect.height - state.canvasH * state.zoom) / 2;
    applyTransform();
  }

  
  function fitCanvas() {
    const rect = canvas.getBoundingClientRect();
    const marginFactor = 0.9;
    const zx = (rect.width * marginFactor) / state.canvasW;
    const zy = (rect.height * marginFactor) / state.canvasH;
    state.zoom = clamp(Math.min(zx, zy), 0.1, 4);
    centerCanvas();
  }

  
  function setAspectRatio(key) {
    if (!ASPECT_RATIOS[key]) return;
    state.aspectKey = key;
    updateCanvasDims();
    fitCanvas();
    renderCanvas();
  }

  
  function init() {
    document.querySelectorAll(".palette-item").forEach((b) => {
      b.addEventListener("click", () => addElement(b.dataset.add));
    });

    $("#menuName").addEventListener("input", (e) => {
      state.menuName = e.target.value;
    });
    $("#iaNamespace").addEventListener("input", (e) => {
      state.namespace = e.target.value;
    });
    $("#menuGroup").addEventListener("input", (e) => {
      state.group = e.target.value;
    });
    $("#btnNew").addEventListener("click", newProject);
    $("#btnSaveProject").addEventListener("click", saveProject);
    $("#btnLoadProject").addEventListener("click", () => $("#loadProjectInput").click());
    $("#loadProjectInput").addEventListener("change", (e) => {
      if (e.target.files[0]) loadProject(e.target.files[0]);
    });
    $("#btnExport").addEventListener("click", exportZip);

    $("#imageUpload").addEventListener("change", (e) => {
      handleImageUpload(e.target.files);
      e.target.value = "";
    });

    $("#zoomIn").addEventListener("click", () => {
      const rect = canvas.getBoundingClientRect();
      zoomAt(state.zoom * 1.15, rect.width / 2, rect.height / 2);
    });
    $("#zoomOut").addEventListener("click", () => {
      const rect = canvas.getBoundingClientRect();
      zoomAt(state.zoom / 1.15, rect.width / 2, rect.height / 2);
    });
    $("#zoomReset").addEventListener("click", () => fitCanvas());
    $("#aspectSelect").addEventListener("change", (e) => setAspectRatio(e.target.value));
    $("#fovInput").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v) && v >= 30 && v <= 170) {
        state.fov = v;
        renderCanvas();
      }
    });
    $("#camDistInput").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v) && v >= 1 && v <= 50) {
        state.cameraDistance = v;
        renderCanvas();
      }
    });
    $("#sizeCalInput").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v) && v >= 0.1 && v <= 20) {
        state.sizeCalibration = v;
        renderCanvas();
      }
    });
    $("#maxOffsetXInput").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v) && v > 0) {
        state.maxOffsetX = v;
        renderReachableZone();
      }
    });
    $("#maxOffsetYInput").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v) && v > 0) {
        state.maxOffsetY = v;
        renderReachableZone();
      }
    });
    $("#showReachableChk").addEventListener("change", (e) => {
      state.showReachable = e.target.checked;
      renderReachableZone();
    });
    $("#previewFov").addEventListener("click", () => openMultiFovPreview());

    
    let panning = false;
    let panStartX = 0;
    let panStartY = 0;
    let panOrigX = 0;
    let panOrigY = 0;
    let spaceDown = false;

    canvas.addEventListener("mousedown", (e) => {
      const isPanClick =
        e.button === 1 ||
        e.button === 2 ||
        (e.button === 0 && (e.shiftKey || spaceDown));
      if (isPanClick) {
        panning = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        panOrigX = state.panX;
        panOrigY = state.panY;
        canvas.style.cursor = "grabbing";
        e.preventDefault();
        e.stopPropagation();
      }
    });

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    window.addEventListener("mousemove", (e) => {
      if (!panning) return;
      state.panX = panOrigX + (e.clientX - panStartX);
      state.panY = panOrigY + (e.clientY - panStartY);
      applyTransform();
    });

    window.addEventListener("mouseup", (e) => {
      if (panning) {
        panning = false;
        canvas.style.cursor = spaceDown ? "grab" : "";
      }
    });

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        zoomAt(state.zoom * factor, mx, my);
      },
      { passive: false }
    );

    document.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !spaceDown &&
          document.activeElement.tagName !== "INPUT" &&
          document.activeElement.tagName !== "TEXTAREA") {
        spaceDown = true;
        canvas.style.cursor = "grab";
        e.preventDefault();
      }
    });
    document.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        spaceDown = false;
        if (!panning) canvas.style.cursor = "";
      }
    });
    $("#showGrid").addEventListener("change", (e) => {
      $("#canvasGrid").style.display = e.target.checked ? "" : "none";
    });
    $("#showCoords").addEventListener("change", (e) => {
      const a = document.querySelectorAll(".canvas-axis");
      a.forEach((n) => (n.style.display = e.target.checked ? "" : "none"));
    });
    $("#snapGrid").addEventListener("change", (e) => {
      state.snap = e.target.checked;
    });

    canvas.addEventListener("mousedown", (e) => {
      if (
        e.target === canvas ||
        e.target === canvasInner ||
        e.target === canvasElements ||
        e.target.classList.contains("canvas-grid")
      ) {
        deselect();
      }
    });

    document.addEventListener("keydown", (e) => {
      if ((e.key === "Delete" || e.key === "Backspace") && state.selectedId && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
        const el = state.elements.find((x) => x.id === state.selectedId);
        if (el) deleteElement(el);
      }
    });

    updateCanvasDims();
    $("#aspectSelect").value = state.aspectKey;
    $("#fovInput").value = state.fov;
    $("#camDistInput").value = state.cameraDistance;
    $("#sizeCalInput").value = state.sizeCalibration;
    $("#maxOffsetXInput").value = state.maxOffsetX;
    $("#maxOffsetYInput").value = state.maxOffsetY;
    $("#showReachableChk").checked = state.showReachable;
    renderCanvas();
    renderElementList();
    renderImageLibrary();
    renderProperties();
    requestAnimationFrame(() => fitCanvas());
  }

  document.addEventListener("DOMContentLoaded", init);
})();
