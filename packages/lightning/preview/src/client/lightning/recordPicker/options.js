// The record picker's options and pill, as lightning-grouped-combobox takes them.

function parts(text, term) {
    const found = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
    if (found < 0) return text;
    return [
        { text: text.slice(0, found) },
        { text: text.slice(found, found + term.length), highlight: true },
        { text: text.slice(found + term.length) },
    ].filter((part) => part.text);
}

export const iconOf = (object, tabIcon) => tabIcon ?? (object && !object.includes('__') ? `standard:${object.toLowerCase()}` : 'standard:record');

export function optionsOf(records, term, object, tabIcon) {
    if (!records.length) return [{ type: 'option-inline', text: 'No matching records', value: '' }];
    return records.map((record) => ({
        type: 'option-card',
        text: parts(record.primary, term),
        ...(record.additional && { subText: parts(record.additional, term) }),
        iconName: iconOf(object, tabIcon),
        iconSize: 'small',
        value: record.id,
    }));
}
