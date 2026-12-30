// Reads the `pet` rows straight out of the mysqldump, so menagerie.sql stays the
// only place the data lives. Handles NULL, '' and backslash escapes in strings.

const ESCAPES = { n: '\n', t: '\t', r: '\r', 0: '\0' };

export function parsePets(sql) {
  const table = /CREATE TABLE\s+`?pet`?\s*\(([\s\S]*?)\n\)/i.exec(sql);
  if (!table) throw new Error('No CREATE TABLE `pet` statement found.');
  const columns = [...table[1].matchAll(/^\s*`(\w+)`/gm)].map((m) => m[1]);

  const pets = [];
  const inserts = /INSERT INTO\s+`?pet`?\s+VALUES\s*/gi;
  while (inserts.exec(sql)) {
    let i = inserts.lastIndex;
    let row = null;
    let value = '';
    let quoted = false;
    const push = () => {
      const text = value.trim();
      row.push(quoted ? value : /^null$/i.test(text) ? null : text);
      value = '';
      quoted = false;
    };
    for (; i < sql.length; i++) {
      const c = sql[i];
      if (c === "'") {
        quoted = true;
        value = '';
        for (i++; i < sql.length; i++) {
          if (sql[i] === '\\') { i++; value += ESCAPES[sql[i]] ?? sql[i]; }
          else if (sql[i] === "'" && sql[i + 1] === "'") { value += "'"; i++; }
          else if (sql[i] === "'") break;
          else value += sql[i];
        }
      } else if (!row) {
        if (c === '(') row = [];
        else if (c === ';') break;
      } else if (c === ',') push();
      else if (c === ')') {
        push();
        pets.push(Object.fromEntries(columns.map((name, n) => [name, row[n] ?? null])));
        row = null;
      } else if (!quoted) value += c;
    }
    inserts.lastIndex = i;
  }
  return pets;
}

// Dates stay as 'YYYY-MM-DD' strings: they compare correctly and never shift time zone.
const parts = (iso) => iso.split('-').map(Number);

export const monthIndex = (iso) => { const [y, m] = parts(iso); return y * 12 + m - 1; };

export function monthEnd(index) {
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  const d = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Whole months between two dates, the same as MySQL's TIMESTAMPDIFF(MONTH, a, b). */
export function monthsBetween(a, b) {
  const [, , da] = parts(a);
  const [, , db] = parts(b);
  return monthIndex(b) - monthIndex(a) - (db < da ? 1 : 0);
}
