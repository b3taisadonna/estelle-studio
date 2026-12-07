export type Lang = 'kotlin' | 'java' | 'xml' | 'gradle' | 'json' | 'properties' | 'markdown' | 'text';

const KOTLIN_KEYWORDS = new Set([
  'abstract', 'actual', 'annotation', 'as', 'break', 'by', 'catch', 'class', 'companion', 'const', 'constructor',
  'continue', 'crossinline', 'data', 'delegate', 'do', 'dynamic', 'else', 'enum', 'expect', 'external', 'false',
  'field', 'file', 'final', 'finally', 'for', 'fun', 'get', 'if', 'import', 'in', 'infix', 'init', 'inline', 'inner',
  'interface', 'internal', 'is', 'lateinit', 'lazy', 'noinline', 'null', 'object', 'open', 'operator', 'out',
  'override', 'package', 'param', 'private', 'property', 'protected', 'public', 'receiver', 'reified', 'return',
  'sealed', 'set', 'setparam', 'super', 'suspend', 'tailrec', 'this', 'throw', 'true', 'try', 'typealias', 'val',
  'var', 'vararg', 'when', 'where', 'while', 'with', 'it',
]);

const JAVA_KEYWORDS = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const', 'continue',
  'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'goto', 'if',
  'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native', 'new', 'package', 'private',
  'protected', 'public', 'return', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized', 'this',
  'throw', 'throws', 'transient', 'try', 'void', 'volatile', 'while', 'true', 'false', 'null', 'var', 'record',
]);

const GRADLE_KEYWORDS = new Set([
  'android', 'plugins', 'apply', 'id', 'dependencies', 'repositories', 'mavenCentral', 'google', 'buildscript',
  'allprojects', 'implementation', 'api', 'testImplementation', 'androidTestImplementation', 'kapt', 'ksp',
  'compileSdk', 'minSdk', 'targetSdk', 'versionCode', 'versionName', 'applicationId', 'namespace',
  'buildFeatures', 'compose', 'composeOptions', 'kotlinCompilerExtensionVersion', 'defaultConfig', 'signingConfigs',
  'buildTypes', 'release', 'debug', 'isMinifyEnabled', 'proguardFiles', 'productFlavors', 'flavorDimensions',
  'compileOptions', 'kotlinOptions', 'viewBinding', 'dataBinding', 'testOptions', 'implementation', 'include',
  'rootProject', 'project', 'set', 'if', 'else', 'def', 'true', 'false', 'null', 'minifyEnabled',
]);

export function langOf(path: string): Lang {
  const lower = path.toLowerCase();
  if (lower.endsWith('.gradle') || lower.endsWith('.gradle.kts')) return 'gradle';
  const dot = lower.lastIndexOf('.');
  const ext = dot >= 0 ? lower.slice(dot + 1) : '';
  switch (ext) {
    case 'kt':
    case 'kts':
      return 'kotlin';
    case 'java':
      return 'java';
    case 'xml':
    case 'html':
      return 'xml';
    case 'json':
      return 'json';
    case 'properties':
    case 'pro':
    case 'txt':
    case 'gitignore':
      return 'properties';
    case 'md':
      return 'markdown';
    default:
      return 'text';
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function scan(source: string, pattern: RegExp, classify: (match: RegExpExecArray) => string | null): string {
  const re = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
  let out = '';
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    if (match.index > last) out += escapeHtml(source.slice(last, match.index));
    const cls = classify(match);
    out += cls ? `<span class="tk-${cls}">${escapeHtml(match[0])}</span>` : escapeHtml(match[0]);
    last = match.index + match[0].length;
    if (match[0].length === 0) re.lastIndex += 1;
  }
  out += escapeHtml(source.slice(last));
  return out;
}

function codeLike(source: string, keywords: Set<string>): string {
  return scan(
    source,
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"""[\s\S]*?"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@\w+|\b\d[\w.]*\b|\b[A-Za-z_$][\w$]*\b/g,
    (m) => {
      const token = m[0];
      if (token.startsWith('/*') || token.startsWith('//')) return 'comment';
      if (token.startsWith('"""')) return 'string';
      if (token.startsWith('"') || token.startsWith("'")) return 'string';
      if (token.startsWith('@')) return 'annot';
      if (/^\d/.test(token)) return 'num';
      if (keywords.has(token)) return 'kw';
      if (/^[A-Z]/.test(token)) return 'type';
      if (source[m.index + token.length] === '(') return 'fn';
      return null;
    },
  );
}

export function highlight(source: string, lang: Lang): string {
  if (lang === 'text') return escapeHtml(source);
  if (lang === 'kotlin') return codeLike(source, KOTLIN_KEYWORDS);
  if (lang === 'java') return codeLike(source, JAVA_KEYWORDS);
  if (lang === 'gradle') return codeLike(source, GRADLE_KEYWORDS);

  if (lang === 'xml') {
    return scan(
      source,
      /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[\w:.-]+|\/?>|"[^"]*"|[\w:.-]+(?==)/g,
      (m) => {
        const token = m[0];
        if (token.startsWith('<!--') || token.startsWith('<![CDATA[')) return 'comment';
        if (token.startsWith('</') || token.startsWith('<')) return 'tag';
        if (token === '>' || token === '/>') return 'tag';
        if (token.startsWith('"')) return 'string';
        return 'attr';
      },
    );
  }

  if (lang === 'json') {
    return scan(source, /"(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d[\d.eE+-]*/g, (m) => {
      const token = m[0];
      if (token.startsWith('"')) return source[m.index + token.length] === ':' ? 'attr' : 'string';
      if (/^(true|false|null)$/.test(token)) return 'kw';
      return 'num';
    });
  }

  if (lang === 'properties') {
    return scan(source, /^[#!].*$|^[^=\s:]+(?=\s*[=:])/gm, (m) => (m[0].startsWith('#') || m[0].startsWith('!') ? 'comment' : 'attr'));
  }

  if (lang === 'markdown') {
    return scan(source, /^#{1,6} .*$|`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/gm, (m) => {
      if (m[0].startsWith('#')) return 'kw';
      if (m[0].startsWith('`')) return 'string';
      if (m[0].startsWith('**')) return 'type';
      return 'attr';
    });
  }

  return escapeHtml(source);
}
