// On Windows, `next build` writes its prefetch files as folders (__next.a/b/__PAGE__.txt),
// but the browser asks for dotted names (__next.a.b.__PAGE__.txt). This renames them.
// On macOS and Linux the names are already right, so nothing happens.
import { readdirSync, renameSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(dir, entry.name);
    if (!entry.name.startsWith("__next.")) {
      walk(path);
      continue;
    }
    for (const file of readdirSync(path, { withFileTypes: true, recursive: true })) {
      if (!file.isFile()) continue;
      const from = join(file.parentPath, file.name);
      renameSync(from, join(dir, relative(dir, from).split(sep).join(".")));
    }
    rmSync(path, { recursive: true });
  }
}

walk("out");
