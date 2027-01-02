// Connects the port of the names a project holds: its triggers and Lightning web components, and what its packages hold.

import type { ProjectNames } from '@napex/apex-type-checker';
import { readLightningComponents, readSignatures, signedClasses, type OpenedProject } from '../open/index.ts';

export function projectNames(project: OpenedProject): ProjectNames {
  const packages = (project.config.packages ?? []).map((p) => readSignatures(p.signatures, project.base));
  const packageClasses = new Set(packages.flatMap((p) => [...signedClasses(p)]));
  const triggers = new Set(project.triggers.map((t) => (t.namespace ? `${t.namespace}.${t.name}` : t.name).toLowerCase()));
  const own = project.namespace?.toLowerCase();
  const components = readLightningComponents(project.sources.filter((s) => !s.namespace || s.namespace.toLowerCase() === own).map((s) => s.tree));
  const otherNamespaces = new Set([...packages, ...project.sources].flatMap(({ namespace }) => (namespace ? [namespace.toLowerCase()] : [])));
  const mayBeOfPackage = (name: string) => packages.some((p) => name.startsWith(`${p.namespace.toLowerCase()}.`));
  return {
    ...(project.namespace && { namespace: project.namespace }),
    hasPackageClass: (name) => packageClasses.has(name.toLowerCase()),
    hasTrigger: (name) => triggers.has(name.toLowerCase()) || mayBeOfPackage(name.toLowerCase()),
    hasLightningComponent: (namespace, name) => (!namespace || namespace.toLowerCase() === own ? components.has(name.toLowerCase()) : otherNamespaces.has(namespace.toLowerCase())),
  };
}
