import { describe, expect, it } from 'vitest';
import { parseClass } from '@napex/apex-parser';
import { Checker, allClasses, buildClass, type NativeTypes } from '@napex/apex-type-checker';

const natives: NativeTypes = { namespaceRequired: () => false, findClass: () => undefined, lineage: (c) => (c ? [c] : []), typeNames: () => new Set() };

function problems(source: string, apiVersion?: number): string[] {
  return new Checker(new Map(allClasses(buildClass(parseClass(source), undefined, apiVersion))), natives).checkLoaded().problems.map((p) => p.message);
}

const inTest = (members: string) => `@IsTest private class A { ${members} }`;

describe('a test method', () => {
  it.each(['@IsTest', 'testMethod', '@TestSetup'])('%s takes no parameters', (mark) => {
    expect(problems(inTest(`${mark} static void m() {}`))).toEqual([]);
    expect(problems(inTest(`${mark} static void m(Integer i) {}`))).toEqual(['Test methods must have no arguments']);
  });

  it('returns what it likes, but a test setup returns nothing', () => {
    expect(problems(inTest('@IsTest static Integer m() { return 1; }'))).toEqual([]);
    expect(problems(inTest('@TestSetup static Integer m() { return 1; }'))).toEqual(['Test setup method must return void']);
  });

  it('stands in a top level type', () => {
    expect(problems(inTest('class Nest { @IsTest void m(Integer i) {} }'))).toEqual(['IsTest can only be used on methods of a top level type']);
  });

  it('may stand outside a test class before API version 28', () => {
    const source = 'public class A { @IsTest static void m() {} }';
    expect(problems(source, 27)).toEqual([]);
    expect(problems(source, 28)).toEqual(['Defining type for IsTest methods must be declared as IsTest']);
  });
});

describe('a test setup', () => {
  it('stands once in a class since API version 39', () => {
    const source = inTest('@TestSetup static void a() {} @TestSetup static void b() {}');
    expect(problems(source, 38)).toEqual([]);
    expect(problems(source, 39)).toEqual(['Only one method per type can be defined with: TestSetup']);
  });

  it('does not go with a class or a method that sees all data', () => {
    expect(problems('@IsTest(SeeAllData=true) private class A { @TestSetup static void a() {} }')).toEqual(['Test class cannot be annotated with @isTest(SeeAllData=true)']);
    expect(problems(inTest('@TestSetup static void a() {} @IsTest(SeeAllData=true) static void b() {}'))).toEqual(['Test class containing a test setup method cannot have any methods annotated with @isTest(SeeAllData=true)']);
  });
});
