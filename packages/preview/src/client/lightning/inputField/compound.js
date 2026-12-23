// A compound address or name: its constituents in object info, and their values as the published components name them.

export const partsOf = (objectInfo, name) => Object.values(objectInfo.fields).filter((f) => f.compoundFieldName === name && f.apiName !== name);

/** `{FieldName: value}` of the constituents the record holds. */
export const valuesOf = (parts, record) => Object.fromEntries(parts.map((f) => [f.apiName, record.fields[f.apiName]?.value ?? null]));

/** The attribute of lightning-input-address or lightning-input-name a constituent goes to. */
const ATTRIBUTES = {
    Street: 'street',
    City: 'city',
    State: 'province',
    PostalCode: 'postalCode',
    Country: 'country',
    Salutation: 'salutation',
    FirstName: 'firstName',
    MiddleName: 'middleName',
    LastName: 'lastName',
    Suffix: 'suffix',
    InformalName: 'informalName'
};

export function attributesOf(parts, value) {
    const out = {};
    for (const f of parts) {
        const attribute = ATTRIBUTES[f.compoundComponentName];
        if (attribute) out[attribute] = value?.[f.apiName] ?? '';
    }
    return out;
}

/** The change event's detail back as `{FieldName: value}`. */
export function changedOf(parts, value, detail) {
    const out = { ...value };
    for (const f of parts) {
        const attribute = ATTRIBUTES[f.compoundComponentName];
        if (attribute && detail[attribute] !== undefined) out[f.apiName] = detail[attribute];
    }
    return out;
}

/** The fields lightning-input-name is to show. */
export const nameFieldsOf = (parts) => parts.map((f) => ATTRIBUTES[f.compoundComponentName]).filter(Boolean);
