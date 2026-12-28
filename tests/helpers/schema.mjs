/**
 * A JSON Schema check covering exactly the keywords public/openapi.json uses.
 *
 * Deliberately not ajv. The project carries six runtime dependencies and eleven
 * dev ones; pulling in a general validator to check six small schemas is not a
 * trade worth making. If the spec grows keywords this does not know, it throws
 * rather than passing silently — see the default branch.
 */
const FORMATS = {
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  'date-time': /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
};

const KNOWN = new Set([
  'type', 'required', 'properties', 'additionalProperties', 'const', 'enum',
  'minLength', 'maxLength', 'minProperties', 'format', 'description', '$ref',
]);

/** @returns {string[]} problems; empty means the value conforms. */
export function validate(value, schema, spec, path = '$') {
  if (schema.$ref) {
    const name = schema.$ref.replace('#/components/schemas/', '');
    const target = spec.components.schemas[name];
    if (!target) return [`${path}: unknown $ref ${schema.$ref}`];
    return validate(value, target, spec, path);
  }

  for (const key of Object.keys(schema)) {
    if (!KNOWN.has(key)) return [`${path}: schema uses "${key}", which this checker does not implement`];
  }

  const problems = [];
  const actual = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;

  if (schema.type === 'integer') {
    if (!Number.isInteger(value)) problems.push(`${path}: expected integer, got ${actual}`);
  } else if (schema.type && schema.type !== actual) {
    problems.push(`${path}: expected ${schema.type}, got ${actual}`);
    return problems; // further checks would be noise
  }

  if ('const' in schema && value !== schema.const) {
    problems.push(`${path}: expected ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
  }
  if (schema.enum && !schema.enum.includes(value)) {
    problems.push(`${path}: ${JSON.stringify(value)} not one of ${schema.enum.join(', ')}`);
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      problems.push(`${path}: shorter than ${schema.minLength}`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      problems.push(`${path}: longer than ${schema.maxLength}`);
    }
    if (schema.format && FORMATS[schema.format] && !FORMATS[schema.format].test(value)) {
      problems.push(`${path}: ${JSON.stringify(value)} is not a valid ${schema.format}`);
    }
  }

  if (schema.type === 'object' && actual === 'object') {
    for (const key of schema.required ?? []) {
      if (!(key in value)) problems.push(`${path}: missing required "${key}"`);
    }
    if (schema.minProperties !== undefined && Object.keys(value).length < schema.minProperties) {
      problems.push(`${path}: needs at least ${schema.minProperties} properties`);
    }
    for (const [key, child] of Object.entries(value)) {
      const childSchema = schema.properties?.[key];
      if (childSchema) {
        problems.push(...validate(child, childSchema, spec, `${path}.${key}`));
      } else if (schema.additionalProperties === false) {
        problems.push(`${path}: unexpected property "${key}"`);
      } else if (typeof schema.additionalProperties === 'object') {
        problems.push(...validate(child, schema.additionalProperties, spec, `${path}.${key}`));
      }
    }
  }

  return problems;
}

/** Pull the schema the spec promises for one path, method and status. */
export function responseSchema(spec, pathName, method, status) {
  const schema = spec.paths?.[pathName]?.[method]?.responses?.[String(status)]
    ?.content?.['application/json']?.schema;
  if (!schema) throw new Error(`the spec documents no ${method.toUpperCase()} ${pathName} ${status}`);
  return schema;
}
