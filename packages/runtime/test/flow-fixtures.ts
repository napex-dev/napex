// What the flow tests build their flows and objects from.

/** A custom String field of a made-up object's describe; `extra` overrides its flags. */
export const customField = (name: string, extra = {}) => ({ name, type: 'string', createable: true, updateable: true, nillable: true, custom: true, ...extra });

/** A String variable of a flow. */
export const variable = (name: string, input: boolean, output: boolean) =>
  `<variables><name>${name}</name><dataType>String</dataType><isCollection>false</isCollection><isInput>${input}</isInput><isOutput>${output}</isOutput></variables>`;

/** The XML of an active autolaunched flow around `body`. */
export const flowXml = (body: string) => `<?xml version="1.0" encoding="UTF-8"?>
<Flow xmlns="http://soap.sforce.com/2006/04/metadata">
  <apiVersion>62.0</apiVersion>
  <processType>AutoLaunchedFlow</processType>
  <status>Active</status>
  ${body}
</Flow>`;
