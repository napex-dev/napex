import { describe, expect, it } from 'vitest';
import { parseAnonymous, parseClass } from '@napex/apex-parser';
import { Checker, allClasses, buildClass, type NativeTypes } from '@napex/apex-type-checker';

const natives: NativeTypes = { namespaceRequired: () => false, findClass: () => undefined, lineage: (c) => (c ? [c] : []), typeNames: () => new Set() };

function problems(source: string): string[] {
  return new Checker(new Map(allClasses(buildClass(parseClass(source)))), natives).checkLoaded().problems.map((p) => p.message);
}

describe('the list of an annotation', () => {
  it('takes the properties of the annotation, whatever the case', () => {
    expect(problems(`@IsTest(seealldata='yes' onInstall=FALSE) private class A {}`)).toEqual([]);
    expect(problems(`@SuppressWarnings('PMD') public class A { @AuraEnabled(CACHEABLE=true scope='Global') public static void m() {} }`)).toEqual([]);
  });

  it('refuses a property the annotation does not have, and a value of the other type', () => {
    expect(problems(`@IsTest(Label='a' SeeAllData=1) private class A {}`).sort()).toEqual(["Invalid value for property SeeAllData expected type BOOLEAN", 'No such property, Label, defined on this annotation: IsTest', "Unexpected token '1'."]);
  });

  it('refuses a comma between the properties of a class', () => {
    expect(problems(`@RestResource(nope=true, other=true) global class A {}`)).toEqual(["Expecting ')' but was: ','"]);
  });

  it('reads a lone name on a class as a property without a value', () => {
    expect(problems(`@RestResource(nope) global class A {}`)).toEqual(["Expecting '=' but was: ')'", 'Required property is missing: urlMapping']);
  });

  it('reads a list it cannot take on a member as the org does, as a constructor', () => {
    expect(problems(`public class A { @Future(callout=1) public static void m() {} }`).sort()).toEqual(
      ['Invalid character in identifier: =', 'Invalid constructor name: Future', 'Invalid type: callout', "Unexpected token '='.", "Unexpected token '@'.", "Unexpected token 'public'."].sort(),
    );
  });

  it('reads one token as a value, and leaves what stands after it', () => {
    expect(problems(`@IsTest(SeeAllData=-1) private class A {}`).sort()).toEqual(['Invalid value for property SeeAllData expected type BOOLEAN', "Unexpected token '-'."]);
    expect(problems(`@IsTest(SeeAllData=Other) private class A {}`).sort()).toEqual(["Expecting '=' but was: ')'", 'Invalid value for property SeeAllData expected type BOOLEAN', "Unexpected token 'Other'."]);
    expect(problems(`@SuppressWarnings('a' + 'b') public class A {}`)).toEqual(["Expecting ')' but was: '+'"]);
    expect(problems(`public class A { @Deprecated('a', 'b') public String f; }`).sort()).toEqual(["Expecting ')' but was: 'a'", 'Invalid constructor name: Deprecated', "Unexpected token '@'."]);
  });

  it('takes a long and a double default written with its suffix', () => {
    expect(problems(`public class A { @InvocableVariable(defaultValue='1L') public Long f; @InvocableVariable(defaultValue='-1.5d') public Double g; }`)).toEqual([]);
    expect(problems(`public class A { @InvocableVariable(defaultValue='1') public Long f; }`)).toHaveLength(1);
  });

  it('stops with a gap where a list the org refuses stands where no annotation is checked', () => {
    expect(() => parseAnonymous(`@AuraEnabled(cacheable=-1) void m() {}`)).toThrow('an annotation list refused in anonymous Apex');
    expect(() => parseClass(`public class A { public String f { @TestVisible(nope) get; } }`)).toThrow('an annotation list refused on an accessor');
  });

  it('checks a default value against the type of its field', () => {
    expect(problems(`public class A { @InvocableVariable(defaultValue='2') public Integer f; }`)).toEqual([]);
    expect(problems(`public class A { @InvocableVariable(defaultValue='two') public Integer f; }`)).toEqual([
      "The data type of the value for the defaultValue annotation property doesn't match the data type of the 'f' variable. Specify a value with a data type of Integer",
    ]);
  });

  it('takes a decimal default with an exponent, and refuses a whole number out of range', () => {
    expect(problems(`public class A { @InvocableVariable(defaultValue='1e3') public Decimal f; }`)).toEqual([]);
    expect(problems(`public class A { @InvocableVariable(defaultValue='9223372036854775808L') public Long f; @InvocableVariable(defaultValue='3000000000') public Integer g; }`)).toHaveLength(2);
  });

  it('finds the tests of a class whatever the case, and overlooks a comma at the end', () => {
    expect(problems(`@IsTest(testFor='apexclass:a,') private class A {}`)).toEqual([]);
    expect(problems(`@IsTest(testFor='ApexTrigger:') private class A {}`)).toEqual(['Invalid value for property testFor, expected Apex trigger name is missing or empty']);
  });
});
