// What Napex's lightning-input-field decides from object info and a record: its control, its value, and the error a save gives it.

import { describe, expect, it } from 'vitest';

// The component's parts are the browser's plain JavaScript, loaded as they are.
const load = (name: string) => import(/* @vite-ignore */ `../src/client/lightning/inputField/${name}.js`);

const field = (dataType: string, extra: object = {}) => ({ apiName: 'Weight__c', dataType, createable: true, updateable: true, required: false, scale: 0, ...extra });

describe('the control of a field', () => {
  it('follows the data type, and a type without a published input is unsupported', async () => {
    const { controlOf } = await load('control');
    const kinds = ['String', 'Boolean', 'Int', 'Currency', 'Percent', 'Date', 'DateTime', 'Time', 'Picklist', 'MultiPicklist', 'Email', 'Phone', 'Url', 'Reference'].map((t) => controlOf(field(t)));
    expect(kinds).toEqual(['text', 'checkbox', 'number', 'currency', 'percent', 'date', 'datetime', 'time', 'picklist', 'multipicklist', 'email', 'tel', 'url', 'lookup']);
    expect(controlOf(field('TextArea', { extraTypeInfo: 'PlainTextArea' }))).toBe('textarea');
    expect(controlOf(field('TextArea', { extraTypeInfo: 'RichTextArea' }))).toBe('richtext');
    expect(controlOf(field('Address', { compound: true }))).toBe('address');
    expect(controlOf(field('String', { compound: true, extraTypeInfo: 'PersonName' }))).toBe('name');
    expect(controlOf(field('Location'))).toBe('unsupported');
    expect(controlOf(field('Reference', { apiName: 'RecordTypeId' }))).toBe('unsupported');
  });

  it('picks a lookup from its object, offers a choice of a few, and gives up on many', async () => {
    const { targetsOf } = await load('control');
    const to = (...names: string[]) => field('Reference', { referenceToInfos: names.map((apiName) => ({ apiName })) });
    expect(targetsOf(to('Barn__c'))).toEqual(['Barn__c']);
    expect(targetsOf(to('Contact', 'Lead'))).toEqual(['Contact', 'Lead']);
    expect(targetsOf(to('Account', 'Barn__c', 'Bale__c', 'Contact'))).toEqual([]);
    expect(targetsOf(to())).toEqual([]);
  });

  it('steps a number by its scale', async () => {
    const { stepOf } = await load('control');
    expect([stepOf(0), stepOf(2), stepOf(undefined)]).toEqual(['1', '0.01', '1']);
  });

  it('is editable by what the user may do on a new or a stored record', async () => {
    const { editableOf, requiredOf } = await load('control');
    const readOnly = field('Int', { updateable: false });
    expect([editableOf([readOnly], false), editableOf([readOnly], true)]).toEqual([false, true]);
    expect(requiredOf([field('String', { required: true })])).toBe(true);
    // A checkbox always has a value, so the form never asks for one.
    expect(requiredOf([field('Boolean', { required: true })])).toBe(false);
  });
});

describe('the value of a field', () => {
  it('takes the record value until the user or the component says otherwise', async () => {
    const { blank, loaded, typed, reset, clean, isDirty } = await load('state');
    const state = blank();
    loaded(state, 'first');
    expect([state.current, isDirty(state)]).toEqual(['first', false]);
    typed(state, 'typed');
    // A wire that fires again keeps what was typed.
    loaded(state, 'again');
    expect([state.current, isDirty(state)]).toEqual(['typed', true]);
    reset(state);
    expect([state.current, isDirty(state)]).toEqual(['again', false]);
    typed(state, 'saved');
    clean(state);
    expect(isDirty(state)).toBe(false);
    loaded(state, 'saved by the org');
    expect(state.current).toBe('saved by the org');
  });

  it('starts from a value set before the record came, and resets to it', async () => {
    const { blank, given, loaded, typed, reset } = await load('state');
    const state = blank();
    given(state, 'preset');
    loaded(state, null);
    expect(state.current).toBe('preset');
    typed(state, 'other');
    reset(state);
    expect(state.current).toBe('preset');
  });

  it('counts an empty text and no value as the same', async () => {
    const { blank, loaded, typed, isDirty } = await load('state');
    const state = blank();
    loaded(state, null);
    typed(state, '');
    expect(isDirty(state)).toBe(false);
  });
});

describe('the error of a save', () => {
  it('is that of the field or of a part of it', async () => {
    const { messageFor } = await load('errors');
    const error = { body: { output: { errors: [], fieldErrors: { MailingCity: [{ message: 'No such city' }] } } } };
    expect(messageFor(error, ['MailingStreet', 'MailingCity'])).toBe('No such city');
    expect(messageFor(error, ['Name'])).toBe('');
    expect(messageFor({}, ['Name'])).toBe('');
  });
});
