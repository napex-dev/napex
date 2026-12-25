import report from '../data/supported-apex.json';

interface Support { runs: readonly unknown[]; missing: readonly unknown[]; built: boolean }
interface ClassSupport extends Support { name: string; runs: string[]; missing: string[] }

export const { untouched } = report;

const stateOf = ({ built, missing }: Support) => (!built ? 'missing' : missing.length ? 'partly' : 'runs');
const countOf = ({ built, runs, missing }: Support, member: string) => {
  const all = runs.length + missing.length, methods = all === 1 ? member : `${member}s`;
  if (!built) return 'Not built yet';
  if (missing.length) return `${runs.length} of ${all} ${methods}`;
  return all > 1 ? `All ${all} ${methods}` : all ? `1 ${member}` : 'Runs locally';
};
export const gradeOf = (each: Support, member: string) => ({ state: stateOf(each), count: countOf(each, member) });

export const namespaces = (report.namespaces as { name: string; classes: ClassSupport[] }[])
  .map(({ name, classes: all }) => {
    const classes = all.map((each) => ({ ...each, ...gradeOf(each, 'method') }));
    const built = classes.filter((each) => each.built).sort((a, b) => b.runs.length - a.runs.length);
    const runs = classes.reduce((sum, each) => sum + each.runs.length, 0);
    return { name, built, unbuilt: classes.filter((each) => !each.built), runs };
  })
  .sort((a, b) => b.runs - a.runs);

const sum = (key: 'runs' | 'built') => namespaces.reduce((total, each) => total + (key === 'runs' ? each.runs : each.built.length), 0);
export const supported = { methods: sum('runs'), classes: sum('built'), namespaces: namespaces.length };

const WELL_KNOWN = ['System.String', 'System.Database', 'Schema.DescribeSObjectResult', 'System.Test', 'System.JSON', 'System.Datetime', 'System.Limits', 'System.HttpRequest', 'Messaging.SingleEmailMessage', 'System.UserInfo', 'System.Crypto', 'Cache.Org', 'Dom.XmlNode', 'ApexPages.StandardController', 'Database.Batchable', 'Auth.JWT'];
export const wellKnown = WELL_KNOWN.map((id) => {
  const [namespace, name] = id.split('.');
  if (!namespaces.some((each) => each.name === namespace && each.built.some((one) => one.name === name))) throw new Error(`src/lib/supported.ts names ${id}, which src/data/supported-apex.json does not hold`);
  return { id, label: namespace === 'System' ? name! : id };
});
