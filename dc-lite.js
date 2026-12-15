/* dc-lite: a tiny stand-in for the design canvas runtime, so the prototype runs as a plain website. */
(function () {
  'use strict';
  var HOLE = /\{\{\s*([\w$.]+)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([\w$.]+)\s*\}\}\s*$/;
  var BOOL_PROPS = { checked: 'checked', disabled: 'disabled', selected: 'selected', muted: 'muted', autoplay: 'autoplay', loop: 'loop', playsinline: 'playsInline', readonly: 'readOnly' };

  function lookup(scope, path) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.');
    var v = scope[parts[0]];
    for (var i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = lookup(scope, p); return v == null ? '' : String(v); });
  }

  function DCLogic(props) { this.props = props || {}; }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state || {}, this.props) : patch;
    this.state = Object.assign({}, this.state || {}, p);
    if (this.__render) this.__render();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(); };
  window.DCLogic = DCLogic;

  function renderChildren(parent, out, scope, refs) {
    for (var c = parent.firstChild; c; c = c.nextSibling) renderNode(c, out, scope, refs);
  }

  function renderNode(node, out, scope, refs) {
    if (node.nodeType === 3) {
      var t = node.nodeValue;
      out.appendChild(document.createTextNode(t.indexOf('{{') >= 0 ? interp(t, scope) : t));
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'sc-if') {
      var cond = node.getAttribute('value') || '';
      var m = cond.match(WHOLE);
      var ok = m ? lookup(scope, m[1]) : cond;
      if (ok) renderChildren(node, out, scope, refs);
      return;
    }
    if (tag === 'sc-for') {
      var lm = (node.getAttribute('list') || '').match(WHOLE);
      var list = lm ? lookup(scope, lm[1]) : null;
      var as = node.getAttribute('as') || 'item';
      (list || []).forEach(function (item, i) {
        var s = Object.create(scope); s[as] = item; s.$index = i;
        renderChildren(node, out, s, refs);
      });
      return;
    }
    var el = node.cloneNode(false);
    var attrs = Array.prototype.slice.call(node.attributes);
    var deferred = [];
    attrs.forEach(function (a) {
      var name = a.name, lname = name.toLowerCase(), val = a.value;
      if (lname.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
      var wm = val.match(WHOLE);
      var isEvent = lname.length > 2 && lname.indexOf('on') === 0;
      if (lname === 'ref') {
        el.removeAttribute(name);
        var rf = wm ? lookup(scope, wm[1]) : null;
        if (typeof rf === 'function') refs.push([rf, el]);
        return;
      }
      if (isEvent) {
        el.removeAttribute(name);
        var fn = wm ? lookup(scope, wm[1]) : null;
        if (typeof fn !== 'function') return;
        var ev = lname.slice(2);
        if (ev === 'change') {
          var type = (node.getAttribute('type') || '').toLowerCase();
          var textual = node.localName === 'textarea' || (node.localName === 'input' && type !== 'checkbox' && type !== 'radio');
          if (textual) ev = 'input';
        }
        el.addEventListener(ev, fn);
        return;
      }
      if (BOOL_PROPS[lname] && (wm || val === '')) {
        var bv = wm ? !!lookup(scope, wm[1]) : true;
        el.removeAttribute(name);
        if (bv) el.setAttribute(lname, '');
        deferred.push(function () { try { el[BOOL_PROPS[lname]] = bv; } catch (e) {} });
        return;
      }
      if (lname === 'value' && (node.localName === 'input' || node.localName === 'textarea' || node.localName === 'select')) {
        var vv = wm ? lookup(scope, wm[1]) : interp(val, scope);
        el.removeAttribute(name);
        deferred.push(function () { el.value = vv == null ? '' : String(vv); });
        return;
      }
      if (val.indexOf('{{') < 0) return;
      if (wm) {
        var v = lookup(scope, wm[1]);
        if (v == null || v === false) el.removeAttribute(name);
        else el.setAttribute(name, v === true ? '' : String(v));
      } else {
        el.setAttribute(name, interp(val, scope));
      }
    });
    var holder = el.localName === 'template' ? el.content : el;
    renderChildren(node.localName === 'template' ? node.content : node, holder, scope, refs);
    deferred.forEach(function (f) { f(); });
    out.appendChild(el);
  }

  function pathOf(root, el) {
    var path = [];
    while (el && el !== root) { var p = el.parentNode; if (!p) return null; path.unshift(Array.prototype.indexOf.call(p.childNodes, el)); el = p; }
    return el === root ? path : null;
  }
  function atPath(root, path) {
    var el = root;
    for (var i = 0; i < path.length && el; i++) el = el.childNodes[path[i]];
    return el;
  }

  var current = null;
  function show(name) {
    var screens = window.DC_SCREENS || {};
    if (!screens[name]) name = window.DC_START;
    var tpl = document.getElementById('tpl-' + name);
    var root = document.getElementById('dc-root');
    if (current && current.componentWillUnmount) { try { current.componentWillUnmount(); } catch (e) {} }
    root.setAttribute('data-screen', name);
    document.title = tpl.getAttribute('data-title') || document.title;
    var Component = screens[name];
    var inst = new Component({});
    if (!inst.renderVals) inst.renderVals = function () { return {}; };
    current = inst;
    var mounted = false;
    function render() {
      if (current !== inst) return;
      var active = document.activeElement, focusPath = null, sel = null, scrolls = [];
      if (mounted && active && root.contains(active)) {
        focusPath = pathOf(root, active);
        try { sel = [active.selectionStart, active.selectionEnd]; } catch (e) {}
      }
      if (mounted) Array.prototype.forEach.call(root.querySelectorAll('*'), function (n) { if (n.scrollTop || n.scrollLeft) scrolls.push([pathOf(root, n), n.scrollTop, n.scrollLeft]); });
      var vals = inst.renderVals() || {};
      var frag = document.createDocumentFragment(), refs = [];
      renderChildren(tpl.content, frag, vals, refs);
      root.replaceChildren(frag);
      scrolls.forEach(function (s) { var n = s[0] && atPath(root, s[0]); if (n) { n.scrollTop = s[1]; n.scrollLeft = s[2]; } });
      if (focusPath) {
        var f = atPath(root, focusPath);
        if (f && f.focus) { f.focus({ preventScroll: true }); if (sel && sel[0] != null) { try { f.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
      }
      refs.forEach(function (r) { try { r[0](r[1]); } catch (e) {} });
      if (!mounted) { mounted = true; if (inst.componentDidMount) inst.componentDidMount(); }
      else if (inst.componentDidUpdate) inst.componentDidUpdate();
    }
    inst.__render = render;
    render();
  }
  function route() {
    var m = (location.hash || '').match(/^#\/?([A-Za-z0-9_-]*)/);
    show((m && m[1]) || window.DC_START);
  }
  function mount() {
    window.addEventListener('hashchange', route);
    route();
    fit();
  }

  function fit() {
    var frame = document.getElementById('dc-frame');
    if (!frame) return;
    var screen = frame.parentNode, box = screen.parentNode;
    var w = 390, h = 844;
    var cs = window.getComputedStyle(box);
    var pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var margin = pad ? 48 : 0;
    var s = Math.min((window.innerWidth - pad - margin) / w, (window.innerHeight - padV - margin) / h, 1);
    frame.style.transform = 'scale(' + s + ')';
    screen.style.width = (w * s) + 'px';
    screen.style.height = (h * s) + 'px';
  }

  window.addEventListener('resize', fit);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
