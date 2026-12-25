// System.DomainParser, Domain and DomainType: which of the org's own host names a string is (cases domain/*).
import { ApexException, NotImplementedError, defineNativeClasses, string, stringOrNull, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { identityMethods } from '@napex/apex-values';
import { orgDomainUrl } from './url.ts';

const DOMAIN_TYPES = [
  'ORG_MY_DOMAIN',
  'LIGHTNING_DOMAIN',
  'LIGHTNING_CONTAINER_COMPONENT_DOMAIN',
  'VISUALFORCE_DOMAIN',
  'CONTENT_DOMAIN',
  'EXPERIENCE_CLOUD_SITES_BUILDER_DOMAIN',
  'EXPERIENCE_CLOUD_SITES_PREVIEW_DOMAIN',
  'EXPERIENCE_CLOUD_SITES_LIVE_PREVIEW_DOMAIN',
  'SALESFORCE_SITES_DOMAIN',
  'EXPERIENCE_CLOUD_SITES_DOMAIN',
  'CUSTOMER_360_DOMAIN',
  'CUSTOMER_360_ADMIN_DOMAIN',
  'CMS_DOMAIN',
  'SETUP_DOMAIN',
];

const SUFFIXES: [string, string][] = [
  ['.builder.salesforce-experience.com', 'EXPERIENCE_CLOUD_SITES_BUILDER_DOMAIN'],
  ['.my.salesforce-setup.com', 'SETUP_DOMAIN'],
  ['.my.salesforce-sites.com', 'SALESFORCE_SITES_DOMAIN'],
  ['.my.salesforce.com', 'ORG_MY_DOMAIN'],
  ['.lightning.force.com', 'LIGHTNING_DOMAIN'],
  ['.file.force.com', 'CONTENT_DOMAIN'],
  ['.vf.force.com', 'VISUALFORCE_DOMAIN'],
  ['.my.site.com', 'EXPERIENCE_CLOUD_SITES_DOMAIN'],
];
const OTHER_ORG_SUFFIXES = ['.content.force.com', '.visualforce.com'];
const UNRECORDED_FAMILIES = ['.force.com', '.site.com', '.salesforce-setup.com', '.salesforce-sites.com', '.salesforce-experience.com'];

interface DomainState {
  type: string;
  myDomainName: string;
  sandboxName: string | null;
}

const invalid = (message: string) => new ApexException('System.InvalidParameterValueException', message);
const NOT_HOSTED = () => invalid('Hostname must be a valid Salesforce hosted domain');
const NOT_THIS_ORG = () => invalid('Hostname must belong to this org');

function hostOf(input: string): string {
  let s = input.trim();
  const scheme = /^([A-Za-z][A-Za-z0-9+.-]*):\/\//.exec(s);
  if (scheme) {
    if (!/^https?$/i.test(scheme[1]!)) throw NOT_HOSTED();
    s = s.slice(scheme[0].length);
  } else if (s.startsWith('/')) throw NOT_HOSTED();
  s = s.split(/[/?#]/, 1)[0]!;
  s = s.slice(s.lastIndexOf('@') + 1).replace(/:\d*$/, '');
  return s.toLowerCase();
}

function parse(ctx: NativeContext, input: string): DomainState {
  const host = hostOf(input);
  const hit = SUFFIXES.find(([suffix]) => host.endsWith(suffix));
  if (!hit) {
    if (OTHER_ORG_SUFFIXES.some((s) => host.endsWith(s))) throw NOT_THIS_ORG();
    if (UNRECORDED_FAMILIES.some((s) => host.endsWith(s))) throw new NotImplementedError(`DomainParser.parse of ${host.slice(host.indexOf('.'))}`);
    throw NOT_HOSTED();
  }
  let remainder = host.slice(0, host.length - hit[0].length);
  if (hit[1] === 'VISUALFORCE_DOMAIN') remainder = remainder.replace(/--[^.]+$/, '');
  if (remainder === '' || remainder.split('.').length > 2) throw NOT_HOSTED();
  orgDomainUrl(ctx);
  const orgHost = ctx.orgDomain()!;
  const orgRemainder = orgHost.slice(0, orgHost.length - '.my.salesforce.com'.length);
  const orgName = orgRemainder.split('.')[0]!;
  if (remainder !== orgRemainder && remainder !== orgName) throw NOT_THIS_ORG();
  return { type: hit[1], myDomainName: orgName, sandboxName: null };
}

const stateOf = (v: Value): DomainState => (v as { v: ApexObject }).v.native as DomainState;

function myDomain(ctx: NativeContext): { name: string; partition: string } {
  orgDomainUrl(ctx);
  const [, name, partition = ''] = /^([a-z0-9-]+)(\.scratch)?\.my\.salesforce\.com$/i.exec(ctx.orgDomain()!) ?? [];
  if (!name || name.includes('--')) throw new NotImplementedError(`DomainCreator in an org whose domain is ${ctx.orgDomain()}`, ctx.loc);
  return { name, partition };
}

function hostname(ctx: NativeContext, suffix: string, pkg?: string): Value {
  const { name, partition } = myDomain(ctx);
  return string(`${name}${pkg === undefined ? '' : `--${pkg}`}${partition}.${suffix}`);
}

export const domainClasses = defineNativeClasses({
  name: 'apex-classes/domain',
  register(r) {
    r.defineClass('DomainType', { namespace: 'System', enumValues: DOMAIN_TYPES });
    r.defineClass('Domain', {
      namespace: 'System',
      instance: {
        getDomainType: { params: [], returns: 'DomainType', impl: (ctx, self) => ctx.enumValue('DomainType', stateOf(self).type) },
        getMyDomainName: { params: [], returns: 'String', impl: (_c, self) => string(stateOf(self).myDomainName) },
        getSandboxName: { params: [], returns: 'String', impl: (_c, self) => stringOrNull(stateOf(self).sandboxName) },
        ...identityMethods,
      },
    });
    r.defineClass('DomainCreator', {
      namespace: 'System',
      statics: {
        getOrgMyDomainHostname: { params: [], returns: 'String', impl: (ctx) => hostname(ctx, 'my.salesforce.com') },
        getLightningHostname: { params: [], returns: 'String', impl: (ctx) => hostname(ctx, 'lightning.force.com') },
        getVisualforceHostname: {
          params: ['String'],
          returns: 'String',
          impl: (ctx, [pkg]) => {
            if (pkg?.t !== 'String' || !/^[a-z0-9]+$/i.test(pkg.v)) throw new NotImplementedError('DomainCreator.getVisualforceHostname() of a package name that is not letters and digits', ctx.loc);
            return hostname(ctx, 'vf.force.com', pkg.v.toLowerCase());
          },
        },
      },
    });
    r.defineClass('DomainParser', {
      namespace: 'System',
      statics: {
        parse: [
          {
            params: ['String'],
            returns: 'Domain',
            impl: (ctx, a) => {
              if (a[0] === null || a[0] === undefined) throw invalid('Specify a hostname');
              return ctx.newObject({ name: 'Domain', args: [] }, parse(ctx, (a[0] as { v: string }).v));
            },
          },
          {
            params: ['Url'],
            returns: 'Domain',
            impl: (ctx, a) => {
              if (a[0] === null || a[0] === undefined) throw new ApexException('System.NullPointerException', 'Script-thrown exception');
              return ctx.newObject({ name: 'Domain', args: [] }, parse(ctx, ctx.toString(a[0])));
            },
          },
        ],
      },
    });
  },
});
