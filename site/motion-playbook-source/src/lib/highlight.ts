/** A tiny, dependency-free syntax highlighter for TS/TSX/CSS/GLSL/JSON/Markdown. Output is escaped HTML. */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const KW =
  "abstract|as|async|await|break|case|catch|class|const|continue|default|delete|do|else|enum|export|extends|false|finally|for|from|function|if|implements|import|in|instanceof|interface|let|new|null|of|private|public|readonly|return|satisfies|static|super|switch|this|throw|true|try|type|typeof|undefined|var|void|while|yield|" +
  "uniform|varying|attribute|precision|highp|mediump|lowp|vec2|vec3|vec4|mat2|mat3|mat4|float|int|bool|sampler2D|out|inout|discard";

const RULES: [string, RegExp][] = [
  ["c", /\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->/y],
  ["s", /`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y],
  ["n", /\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|#[0-9a-fA-F]{3,8}\b/y],
  ["k", new RegExp(`\\b(?:${KW})\\b`, "y")],
  ["t", /\b[A-Z][A-Za-z0-9_]*\b/y],
  ["f", /\b[a-zA-Z_$][\w$]*(?=\()/y],
];

export function highlight(code: string, lang: string): string {
  if (lang === "md" || lang === "sh") return esc(code);
  let out = "";
  let i = 0;
  while (i < code.length) {
    let hit = false;
    for (const [cls, re] of RULES) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m.index === i && m[0].length) {
        out += `<span class="tk-${cls}">${esc(m[0])}</span>`;
        i += m[0].length;
        hit = true;
        break;
      }
    }
    if (!hit) {
      // consume a run of "plain" characters up to the next possible token start
      const m = /^[\s\S][\w$]*/.exec(code.slice(i));
      const chunk = m ? m[0] : code[i];
      out += esc(chunk);
      i += chunk.length;
    }
  }
  return out;
}
