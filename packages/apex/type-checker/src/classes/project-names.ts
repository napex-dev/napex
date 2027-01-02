// The names a project holds beyond its loaded classes: the port the check of annotation properties asks.

export interface ProjectNames {
  readonly namespace?: string;
  hasPackageClass(name: string): boolean;
  hasTrigger(name: string): boolean;
  hasLightningComponent(namespace: string | undefined, name: string): boolean;
}
