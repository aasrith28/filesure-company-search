import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const inputPath = path.join(rootDir, 'data', 'companies.csv');
const outputPath = path.join(rootDir, 'src', 'data', 'companies.json');

const EXPECTED_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
];

/**
 * Minimal RFC 4180 CSV line parser that supports quoted fields and escaped quotes.
 */
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }

  if (inQuotes) {
    throw new Error(`Unterminated quoted field in line: ${line}`);
  }

  fields.push(current);
  return fields;
}

const raw = fs.readFileSync(inputPath, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/).filter((line) => line.length > 0);

if (lines.length === 0) {
  throw new Error('CSV file is empty.');
}

const headers = parseCsvLine(lines[0]);
const headersMatch =
  headers.length === EXPECTED_HEADERS.length &&
  headers.every((h, idx) => h === EXPECTED_HEADERS[idx]);

if (!headersMatch) {
  throw new Error(
    `Unexpected CSV headers. Expected ${EXPECTED_HEADERS.join(', ')} but got ${headers.join(', ')}`,
  );
}

const records = lines.slice(1).map((line, index) => {
  const values = parseCsvLine(line);
  if (values.length !== EXPECTED_HEADERS.length) {
    throw new Error(
      `Row ${index + 2} has ${values.length} columns, expected ${EXPECTED_HEADERS.length}: ${line}`,
    );
  }

  const [companyNumber, name, oldName, state, incorporated, status, capitalRaw] = values;

  if (!/^\d+$/.test(capitalRaw)) {
    throw new Error(
      `Row ${index + 2} has invalid paid_up_capital_inr value: "${capitalRaw}"`,
    );
  }

  // Preserve every string verbatim; represent absent optional old_name as null.
  return {
    company_number: companyNumber,
    name,
    old_name: oldName === '' ? null : oldName,
    state,
    incorporated,
    status,
    paid_up_capital_inr: Number(capitalRaw),
  };
});

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');

console.log(`Converted ${records.length} records from data/companies.csv to src/data/companies.json`);
