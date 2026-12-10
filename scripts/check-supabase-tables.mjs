import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"

const root = process.argv[2] ?? process.cwd()
const walk = (dir, ext, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, ext, out)
    else if (ext.some(e => name.endsWith(e))) out.push(p)
  }
  return out
}

const sqlFiles = [...walk(join(root, "supabase"), [".sql"]), ...readdirSync(root).filter(f => f.endsWith(".sql")).map(f => join(root, f))]
const tables = new Set()
for (const f of sqlFiles) {
  const sql = readFileSync(f, "utf8")
  for (const m of sql.matchAll(/create\s+(?:or\s+replace\s+)?(?:table|view|materialized\s+view)\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z_][a-z0-9_]*)"?/gi)) tables.add(m[1].toLowerCase())
  for (const m of sql.matchAll(/alter\s+table\s+(?:if\s+exists\s+)?(?:public\.)?"?([a-z_][a-z0-9_]*)"?\s+rename\s+to\s+"?([a-z_][a-z0-9_]*)"?/gi)) tables.add(m[2].toLowerCase())
}

const problems = []
for (const f of walk(join(root, "src"), [".ts", ".tsx"])) {
  const code = readFileSync(f, "utf8")
  for (const m of code.matchAll(/\.from\(\s*["'`]([a-zA-Z_][a-zA-Z0-9_]*)["'`]\s*\)/g)) {
    const before = code.slice(Math.max(0, m.index - 60), m.index)
    if (/storage\s*$/.test(before.replace(/\s+/g, ""))) continue // supabase.storage.from("bucket")
    const lineStart = code.lastIndexOf("\n", m.index) + 1
    if (code.slice(lineStart, m.index).trimStart().startsWith("//")) continue // comentário de linha
    const lastOpen = code.lastIndexOf("/*", m.index)
    if (lastOpen !== -1 && code.lastIndexOf("*/", m.index) < lastOpen) continue // dentro de /* */
    if (!tables.has(m[1].toLowerCase())) {
      const line = code.slice(0, m.index).split("\n").length
      problems.push(`${relative(root, f)}:${line}  tabela "${m[1]}" não existe em supabase/`)
    }
  }
}

if (problems.length) {
  console.error(`✖ ${problems.length} uso(s) de tabela que não aparece em nenhum CREATE TABLE de supabase/:\n`)
  for (const p of problems) console.error("  " + p)
  console.error("\nCorrija o nome no código ou crie a migration em supabase/migrations/.")
  process.exit(1)
}
console.log(`✔ Todas as tabelas usadas em src/ existem em supabase/ (${tables.size} tabelas conhecidas).`)
