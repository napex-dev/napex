// What a single email is refused with, one per problem.

export interface EmailError {
  code: string;
  message: string;
  fields: string[];
  targetObjectId: string | null;
  detail?: string[];
}
