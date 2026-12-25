// A managed package's global API as subscriber code sees it (signatures, no bodies), stored as JSON per package and turned into a stub.

export interface PackageSignatures {
  namespace: string;
  classes: ClassSignature[];
}

export interface ClassSignature {
  name: string;
  superclass?: string;
  interfaces?: string[];
  constructors: { params: Param[] }[];
  methods: MethodSignature[];
  properties: PropertySignature[];
  inner: ClassSignature[];
}

interface Param {
  name: string;
  type: string;
}

export interface MethodSignature {
  name: string;
  static: boolean;
  params: Param[];
  returns: string;
}

interface PropertySignature {
  name: string;
  type: string;
  static: boolean;
}
