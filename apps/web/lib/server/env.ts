import fs from "node:fs";
import path from "node:path";

interface CachedEnvFile {
  mtimeMs: number;
  values: Record<string, string>;
}

const fileCache = new Map<string, CachedEnvFile>();

function parseDotEnv(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const withoutExport = trimmed.startsWith("export ") ? trimmed.slice(7).trim() : trimmed;
    const eqIndex = withoutExport.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = withoutExport.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    let value = withoutExport.slice(eqIndex + 1).trim();
    if (!value) {
      result[key] = "";
      continue;
    }

    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.length >= 2) {
      const closing = value.indexOf(quote, 1);
      if (closing !== -1) {
        let inner = value.slice(1, closing);
        if (quote === '"') {
          inner = inner
            .replace(/\\n/g, "\n")
            .replace(/\\r/g, "\r")
            .replace(/\\t/g, "\t")
            .replace(/\\"/g, '"')
            .replace(/\\\\/g, "\\");
        }
        result[key] = inner;
        continue;
      }
    }

    const commentIndex = value.search(/\s+#/);
    if (commentIndex >= 0) {
      value = value.slice(0, commentIndex).trim();
    }
    result[key] = value;
  }

  return result;
}

function candidateEnvPaths(): string[] {
  const cwd = process.cwd();
  const baseName = path.basename(cwd);
  const repoRoot = baseName === "web" ? path.resolve(cwd, "..", "..") : cwd;
  const orderedDirs = repoRoot === cwd ? [cwd] : [repoRoot, cwd];

  const paths: string[] = [];
  for (const dir of orderedDirs) {
    paths.push(path.join(dir, ".env"));
    paths.push(path.join(dir, ".env.local"));
  }
  return paths;
}

function readEnvFileCached(filePath: string): Record<string, string> {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return {};
    const cached = fileCache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      return cached.values;
    }
    const values = parseDotEnv(fs.readFileSync(filePath, "utf8"));
    fileCache.set(filePath, { mtimeMs: stat.mtimeMs, values });
    return values;
  } catch {
    fileCache.delete(filePath);
    return {};
  }
}

export function getServerEnv(name: string): string | undefined {
  let fileResolved: string | undefined;
  for (const filePath of candidateEnvPaths()) {
    const parsed = readEnvFileCached(filePath);
    if (Object.hasOwn(parsed, name) && parsed[name].trim() !== "") {
      fileResolved = parsed[name];
    }
  }
  if (fileResolved !== undefined) {
    return fileResolved;
  }

  const direct = process.env[name];
  if (typeof direct === "string" && direct.trim() !== "") {
    return direct;
  }
  return undefined;
}
