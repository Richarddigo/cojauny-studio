import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFileSync(resolve(root, file), "utf8");
const readJson = (file) => JSON.parse(read(file));
const workflowLines = (file) => read(file).split(/\r?\n/)
  .map((line) => line.replace(/\s+#.*$/, ""))
  .filter((line) => line.trim() && !line.trimStart().startsWith("#"));
const indentation = (line) => line.length - line.trimStart().length;

function nestedLines(lines, index) {
  const following = lines.slice(index + 1);
  const end = following.findIndex((line) => indentation(line) <= indentation(lines[index]));
  return end < 0 ? following : following.slice(0, end);
}

function checkReadme(readme, scripts) {
  const links = readme.matchAll(/\[[^\]\n]+\]\(\s*(?:<([^>\n]+)>|([^\s)]+))(?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)/g);
  for (const [, bracketed, plain] of links) {
    const target = bracketed ?? plain;
    if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(target)) continue;
    const path = resolve(root, decodeURIComponent(target.split(/[?#]/, 1)[0]));
    const repositoryPath = relative(root, path);
    assert(
      !isAbsolute(repositoryPath) && repositoryPath !== ".." && !repositoryPath.startsWith(`..${sep}`),
      `README.md links outside the repository: ${target}`,
    );
    assert(existsSync(path), `README.md links to missing local path: ${target}`);
  }

  for (const [, doubleQuoted, singleQuoted, plain] of readme.matchAll(/\bnpm run +(?:"([^"\n]+)"|'([^'\n]+)'|([\w:-]+))/g)) {
    const name = doubleQuoted ?? singleQuoted ?? plain;
    assert(Object.hasOwn(scripts, name), `README.md refers to unknown npm script: ${name}`);
  }
}

function checkWorkflows() {
  const folder = ".github/workflows";
  for (const name of readdirSync(resolve(root, folder)).filter((file) => /\.ya?ml$/.test(file))) {
    const file = `${folder}/${name}`;
    const lines = workflowLines(file);
    const declarations = lines.filter((line) => /^(?:on|'on'|"on"):/.test(line));
    const message = `${file} must declare workflow_dispatch as its only trigger`;
    assert.equal(declarations.length, 1, message);

    const declaration = declarations[0];
    const value = declaration.slice(declaration.indexOf(":") + 1).trim();
    if (value) {
      assert.match(value, /^(?:["']?workflow_dispatch["']?|\[\s*["']?workflow_dispatch["']?\s*\])$/, message);
      continue;
    }

    const triggers = nestedLines(lines, lines.indexOf(declaration));
    const keys = triggers.filter((line) => indentation(line) === indentation(triggers[0])).map((line) => line.trimStart());
    assert(keys.length === 1 && /^(?:workflow_dispatch|'workflow_dispatch'|"workflow_dispatch"):\s*(?:\{\})?$/.test(keys[0]), message);
  }
}

function checkNodeRange(readme, lock) {
  // These locked tools set the minimum for the documented Node 22 toolchain.
  const floors = [
    ["@axe-core/playwright", /^>=(22\.\d+\.\d+)$/],
    ["@tailwindcss/oxide-wasm32-wasi", /(?:^| \|\| )\^(22\.\d+\.\d+)(?:$| \|\| )/],
    ["@typescript-eslint/visitor-keys/node_modules/eslint-visitor-keys", /(?:^| \|\| )\^(22\.\d+\.\d+)(?:$| \|\| )/],
  ].map(([name, pattern]) => {
    const range = lock.packages[`node_modules/${name}`]?.engines?.node;
    const floor = range?.match(pattern)?.[1];
    assert(floor, `Could not establish the locked Node 22 floor for ${name}: ${range ?? "missing"}`);
    return floor;
  });
  const minimum = floors.sort((a, b) => b.localeCompare(a, "en", { numeric: true }))[0];

  const lines = workflowLines(".github/workflows/ci.yml");
  const steps = lines.flatMap((line, index) => /^ +- uses: actions\/setup-node@\S+\s*$/.test(line) ? [index] : []);
  assert(steps.length > 0, "CI must have an actions/setup-node step");
  for (const index of steps) {
    const versions = nestedLines(lines, index).flatMap((line) => {
      const version = line.match(/^\s+node-version: +(["']?)(\S+?)\1\s*$/);
      return version ? [version[2]] : [];
    });
    assert.deepEqual(versions, [`^${minimum}`], `CI must select Node ^${minimum} from the locked toolchain`);
  }
  assert(
    readme.includes(`Use Node.js ${minimum} or later within the 22.x release line`),
    `README.md must identify Node ${minimum} as the minimum within Node 22.x`,
  );
}

try {
  const readme = read("README.md");
  checkReadme(readme, readJson("package.json").scripts);
  checkWorkflows();
  checkNodeRange(readme, readJson("package-lock.json"));
  console.log("Studio documentation checks passed.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
