// Which published component a field is entered with, and what object info says of editing and requiring it.

const BY_TYPE = {
    String: 'text',
    EncryptedString: 'text',
    Boolean: 'checkbox',
    Int: 'number',
    Long: 'number',
    Double: 'number',
    Currency: 'currency',
    Percent: 'percent',
    Date: 'date',
    DateTime: 'datetime',
    Time: 'time',
    Email: 'email',
    Phone: 'tel',
    Url: 'url',
    Picklist: 'picklist',
    MultiPicklist: 'multipicklist',
    Reference: 'lookup'
};

export function controlOf(field) {
    if (field.compound && field.dataType === 'Address') return 'address';
    if (field.compound && field.extraTypeInfo === 'PersonName') return 'name';
    // A record type is chosen before the form, not with a lookup.
    if (field.apiName === 'RecordTypeId') return 'unsupported';
    if (field.dataType === 'TextArea') {
        return field.extraTypeInfo === 'RichTextArea' ? 'richtext' : 'textarea';
    }
    if (field.dataType === 'String' && field.htmlFormatted) return 'richtext';
    return BY_TYPE[field.dataType] ?? 'unsupported';
}

/** A lookup of more objects than this has no choice of object here. */
const CHOICE_LIMIT = 3;

/** The objects a lookup is picked from. */
export function targetsOf(field) {
    const names = (field.referenceToInfos ?? []).map((target) => target.apiName);
    return names.length <= CHOICE_LIMIT ? names : [];
}

export const stepOf =(scale) => (scale > 0 ? (1 / 10 ** scale).toFixed(scale) : '1');

/** Whether the user may set any of the fields: one, or the constituents of a compound field. */
export const editableOf = (fields, createMode) => fields.some((f) => (createMode ? f.createable : f.updateable));

export const requiredOf = (fields) => fields.some((f) => f.required && f.dataType !== 'Boolean');
