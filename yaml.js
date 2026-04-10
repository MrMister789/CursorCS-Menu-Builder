(function (global) {
  function toYAML(obj, indent) {
    indent = indent || 0;
    var pad = repeat(" ", indent);
    var lines = [];

    if (Array.isArray(obj)) {
      if (obj.length === 0) return pad + "[]";
      obj.forEach(function (item) {
        if (isObject(item) && !isRawMarker(item) && !isQuotedMarker(item) && !isBlockMarker(item)) {
          var sub = toYAML(item, indent + 2);
          var subLines = sub.split("\n");
          subLines[0] = pad + "- " + subLines[0].slice(indent + 2);
          for (var i = 1; i < subLines.length; i++) {
            subLines[i] = subLines[i];
          }
          lines.push(subLines.join("\n"));
        } else {
          lines.push(pad + "- " + formatScalar(item));
        }
      });
      return lines.join("\n");
    }

    if (isObject(obj)) {
      var keys = Object.keys(obj);
      if (keys.length === 0) return pad + "{}";
      keys.forEach(function (key) {
        var value = obj[key];
        if (value === undefined || value === null) {
          return;
        }
        if (isBlockMarker(value)) {
          lines.push(pad + key + ": |");
          var content = String(value.__block__);
          var contentLines = content.split("\n");
          contentLines.forEach(function (cl) {
            lines.push(repeat(" ", indent + 2) + cl);
          });
        } else if (Array.isArray(value)) {
          if (value.length === 0) {
            lines.push(pad + key + ": []");
          } else {
            lines.push(pad + key + ":");
            lines.push(toYAML(value, indent + 2));
          }
        } else if (isObject(value) && !isRawMarker(value) && !isQuotedMarker(value)) {
          lines.push(pad + key + ":");
          lines.push(toYAML(value, indent + 2));
        } else {
          lines.push(pad + key + ": " + formatScalar(value));
        }
      });
      return lines.join("\n");
    }

    return pad + formatScalar(obj);
  }

  function formatScalar(value) {
    if (value === null || value === undefined) return "null";
    if (isRawMarker(value)) return String(value.__raw__);
    if (isQuotedMarker(value)) return JSON.stringify(String(value.__quoted__));
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "number") {
      if (Number.isInteger(value)) return String(value);
      return String(value);
    }
    var s = String(value);
    if (
      /^[\s\-?:,\[\]\{\}#&*!|>'"%@`]/.test(s) ||
      /[:#]/.test(s) ||
      /^(true|false|null|yes|no|on|off|~)$/i.test(s) ||
      /^-?\d+(\.\d+)?$/.test(s) ||
      s.indexOf("\n") !== -1
    ) {
      return JSON.stringify(s);
    }
    return s;
  }

  function isObject(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }

  function isBlockMarker(v) {
    return isObject(v) && Object.prototype.hasOwnProperty.call(v, "__block__");
  }

  function isRawMarker(v) {
    return isObject(v) && Object.prototype.hasOwnProperty.call(v, "__raw__");
  }

  function isQuotedMarker(v) {
    return isObject(v) && Object.prototype.hasOwnProperty.call(v, "__quoted__");
  }

  function repeat(str, n) {
    var out = "";
    for (var i = 0; i < n; i++) out += str;
    return out;
  }

  global.YAMLOut = {
    toYAML: function (obj) {
      return toYAML(obj, 0);
    },
    block: function (text) {
      return { __block__: text };
    },
    raw: function (text) {
      return { __raw__: text };
    },
    quoted: function (text) {
      return { __quoted__: text };
    },
    floatStr: function (n) {
      if (typeof n !== "number" || isNaN(n)) return { __raw__: "0.0" };
      if (Number.isInteger(n)) return { __raw__: n.toFixed(1) };
      return { __raw__: String(n) };
    },
  };
})(window);
