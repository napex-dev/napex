// The names of the variables a dynamic query binds.

export const bindNames = (soql: string): string[] => [...soql.replace(/'(?:[^'\\]|\\.)*'/g, "''").matchAll(/:([A-Za-z_]\w*)/g)].map((m) => m[1]!);
