import {readdir, readFile} from 'node:fs/promises'
for (const file of await readdir('src', {recursive:true})) {
  if (!file.endsWith('.ts')) continue
  const source = await readFile('src/' + file, 'utf8')
  if (/[ \t]+$/m.test(source) || !source.endsWith('\n')) {
    console.error(file + ' has trailing whitespace or a missing final newline')
    process.exitCode = 1
  }
}
