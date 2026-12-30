// Collection Filter and Sort (#197) and Transform (#198).
import { ask, assign, cond, item, rec, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const people = "'vRows' => new List<Account>{new Account(Name = 'b', NumberOfEmployees = 2, Industry = 'Banking'), new Account(Name = 'A', NumberOfEmployees = null), new Account(Name = 'c', NumberOfEmployees = 10, Industry = 'Energy'), new Account(Name = 'a', NumberOfEmployees = 2)}";
const processed = { four: go(people, 'vOut,vRows'), empty: go("'vRows' => new List<Account>()", 'vOut,vRows'), nothing: go('', 'vOut,vRows') };
const processor = (x: object, result = 'P'): object[] => [rec('vRows', 'Account', { isCollection: true }), rec('vCur', 'Account'), rec('vOut', 'Account', { isCollection: true }), start('P'), { collectionProcessors: [{ name: 'P', collectionReference: 'vRows', connector: 'A', ...x }] }, assign('A', [item('vOut', ref(result))])];
const filterBy = (x: object) => processor({ collectionProcessorType: 'FilterCollectionProcessor', elementSubtype: 'FilterCollectionProcessor', assignNextValueToReference: 'vCur', ...x });
for (const [n, op, field, value] of [['eq', 'EqualTo', 'Name', 'a'], ['ne', 'NotEqualTo', 'Name', 'a'], ['gt', 'GreaterThan', 'NumberOfEmployees', 2], ['le', 'LessThanOrEqualTo', 'NumberOfEmployees', 2], ['starts', 'StartsWith', 'Name', 'a'], ['contains', 'Contains', 'Industry', 'n'], ['isnull', 'IsNull', 'NumberOfEmployees', true]] as const)
  ask(197, `Filter_${n}`, filterBy({ conditionLogic: 'and', conditions: [cond(`vCur.${field}`, op, value)] }), processed);
ask(197, 'Filter_or', filterBy({ conditionLogic: 'or', conditions: [cond('vCur.Name', 'EqualTo', 'c'), cond('vCur.NumberOfEmployees', 'EqualTo', 2)] }), processed);
ask(197, 'Filter_formula', filterBy({ conditionLogic: 'formula_evaluates_to_true', formula: '{!vCur.NumberOfEmployees} > 1 && {!vCur.Name} <> "b"' }), processed);
const sortBy = (sortOptions: object[], x = {}) => processor({ collectionProcessorType: 'SortCollectionProcessor', elementSubtype: 'SortCollectionProcessor', sortOptions, ...x }, 'vRows');
for (const field of ['Name', 'NumberOfEmployees', 'Industry']) for (const sortOrder of ['Asc', 'Desc']) for (const doesPutEmptyStringAndNullFirst of [true, false])
  ask(197, `Sort_${field}_${sortOrder}_${doesPutEmptyStringAndNullFirst ? 'first' : 'last'}`, sortBy([{ sortField: field, sortOrder, doesPutEmptyStringAndNullFirst }]), processed);
ask(197, 'Sort_two', sortBy([{ sortField: 'NumberOfEmployees', sortOrder: 'Desc', doesPutEmptyStringAndNullFirst: false }, { sortField: 'Name', sortOrder: 'Asc', doesPutEmptyStringAndNullFirst: false }]), processed);
for (const limit of [0, 1, 2, 9]) ask(197, `Sort_limit_${limit}`, sortBy([{ sortField: 'Name', sortOrder: 'Asc', doesPutEmptyStringAndNullFirst: false }], { limit }), processed);

const transform = (x: object, values: object[], out: object[]): object[] => [rec('vRows', 'Account', { isCollection: true }), ...out, start('X'), { transforms: [{ name: 'X', storeOutputAutomatically: true, connector: 'A', ...x, transformValues: [{ transformValueActions: values }] }] }];
const contacts = [rec('vOut', 'Contact', { isCollection: true }), assign('A', [item('vOut', ref('X'))])];
const toContacts = { dataType: 'SObject', objectType: 'Contact', isCollection: true };
const map = (outputFieldApiName: string, value: unknown) => ({ transformType: 'Map', outputFieldApiName, value });
ask(198, 'Map_field', transform(toContacts, [map('LastName', ref('vRows[$EachItem].Name'))], contacts), processed);
ask(198, 'Map_fixed', transform(toContacts, [map('LastName', ref('vRows[$EachItem].Name')), map('Title', 'fixed')], contacts), processed);
ask(198, 'Map_formula', transform(toContacts, [map('LastName', { formulaDataType: 'String', formulaExpression: '{!vRows[$EachItem].Name} & "!"' })], contacts), processed);
ask(198, 'Map_only_fixed', transform(toContacts, [map('Title', 'fixed')], contacts), processed);
const number = [v('vOut', 'Number', { scale: 2 }), assign('A', [item('vOut', ref('X'))])];
for (const [n, transformType, value] of [['Count', 'Count', 'vRows'], ['Sum', 'Sum', 'vRows[$EachItem].NumberOfEmployees']])
  ask(198, n!, transform({ dataType: 'Number', isCollection: false, scale: 0 }, [{ transformType, value: ref(value!) }], number), processed);
ask(198, 'Count_params', transform({ dataType: 'Number', isCollection: false, scale: 0 }, [{ transformType: 'Count', inputParameters: [{ name: 'aggregationValues', value: ref('vRows') }] }], number), processed);
ask(198, 'Sum_params', transform({ dataType: 'Number', isCollection: false, scale: 0 }, [{ transformType: 'Sum', inputParameters: [{ name: 'aggregationValues', value: ref('vRows[$EachItem].NumberOfEmployees') }] }], number), processed);
for (const [name, more] of [['Sum_rows', []], ['Sum_rows_and_field', [{ name: 'aggregationField', value: 'NumberOfEmployees' }]]] as const)
  ask(198, name, transform({ dataType: 'Number', isCollection: false, scale: 0 }, [{ transformType: 'Sum', inputParameters: [{ name: 'aggregationValues', value: ref('vRows') }, ...more] }], number), processed);
