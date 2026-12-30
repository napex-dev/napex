// Checker: declarations — the methods the platform's interfaces ask of a class, as the org words them (case compile/292).

import type * as A from '@napex/apex-parser';

interface PlatformInterface {
  name: string;
  methods: readonly string[];
}

const INTERFACES: [string, ...string[]][] = [
  ['Database.Stateful'],
  ['Database.AllowsCallouts'],
  ['Database.RaisesPlatformEvents'],
  ['System.Schedulable', 'void execute(System.SchedulableContext)'],
  ['System.Queueable', 'void execute(System.QueueableContext)'],
  ['System.QueueableContext', 'Id getJobId()'],
  ['System.Comparable', 'Integer compareTo(Object)'],
  ['System.Comparator', 'Integer compare(T, T)'],
  ['System.Iterable', 'System.Iterator<T> iterator()'],
  ['System.Iterator', 'Boolean hasNext()', 'T next()'],
  ['System.Callable', 'Object call(String, Map<String,Object>)'],
  ['System.HttpCalloutMock', 'System.HttpResponse respond(System.HttpRequest)'],
  ['System.SandboxPostCopy', 'void runApexClass(System.SandboxContext)'],
  ['System.StubProvider', 'Object handleMethodCall(Object, String, System.Type, List<System.Type>, List<String>, List<Object>)'],
  ['System.InstallHandler', 'void onInstall(System.InstallContext)'],
  ['System.UninstallHandler', 'void onUninstall(System.UninstallContext)'],
  ['System.Finalizer', 'void execute(System.FinalizerContext)'],
  ['System.WebServiceMock', 'void doInvoke(Object, Object, Map<String,Object>, String, String, String, String, String, String)'],
  ['Messaging.InboundEmailHandler', 'Messaging.InboundEmailResult handleInboundEmail(Messaging.InboundEmail, Messaging.InboundEnvelope)'],
  ['Database.Batchable', 'System.Iterable<T> start(Database.BatchableContext)', 'void execute(Database.BatchableContext, List<T>)', 'void finish(Database.BatchableContext)'],
  ['Auth.RegistrationHandler', 'User createUser(Id, Auth.UserData)', 'void updateUser(Id, Id, Auth.UserData)'],
  ['Process.Plugin', 'Process.PluginResult invoke(Process.PluginRequest)', 'Process.PluginDescribeResult describe()'],
  ['Site.UrlRewriter', 'System.PageReference mapRequestUrl(System.PageReference)', 'List<System.PageReference> generateUrlFor(List<System.PageReference>)'],
];

const PLATFORM_INTERFACES: Record<string, PlatformInterface> = Object.fromEntries(INTERFACES.map(([name, ...methods]) => [name.toLowerCase(), { name, methods }]));

export const takesTypeArgument = (of: PlatformInterface): boolean => of.methods.some((m) => /\bT\b/.test(m));

export function platformInterface(ref: Pick<A.TypeRef, 'name'>): PlatformInterface | undefined {
  const written = ref.name.toLowerCase();
  return PLATFORM_INTERFACES[written] ?? PLATFORM_INTERFACES[`system.${written}`];
}

function typeRefOf(text: string, loc: A.Loc): A.TypeRef {
  const [, name, inside] = /^([^<]+)(?:<(.*)>)?$/.exec(text.trim())!;
  return { name: name!, args: inside ? splitArguments(inside).map((a) => typeRefOf(a, loc)) : [], loc };
}

function splitArguments(text: string): string[] {
  let depth = 0;
  const out = [''];
  for (const c of text) {
    depth += c === '<' ? 1 : c === '>' ? -1 : 0;
    if (c === ',' && !depth) out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}

export function platformMethods(of: PlatformInterface, ref: A.TypeRef): { returns: A.TypeRef; name: string; params: A.TypeRef[]; signature: string }[] {
  const given = ref.args[0];
  const written = (t: A.TypeRef): string => (t.args.length ? `${t.name}<${t.args.map(written).join(',')}>` : t.name);
  const own = `${of.name}${ref.args.length ? `<${ref.args.map(written).join(',')}>` : ''}`;
  return of.methods.map((method) => {
    const [, returns, name, params] = /^(\S+) (\w+)\((.*)\)$/.exec(given ? method.replace(/\bT\b/g, written(given)) : method)!;
    const types = params ? splitArguments(params).map((p) => p.trim()) : [];
    return { returns: typeRefOf(returns!, ref.loc), name: name!, params: types.map((p) => typeRefOf(p, ref.loc)), signature: `${returns} ${own}.${name}(${types.join(', ')})` };
  });
}
