// variant: default
// Fields whose default value reads $RecordType on a record in memory (`new`, newSObject with and without a record type, defaults loaded), and what their describe returns.
Map<String, Schema.RecordTypeInfo> infos = Sb_RtVal__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
Sb_RtVal__c plain = new Sb_RtVal__c(Name = 'plain', RecordTypeId = infos.get('Sb_ValOne').getRecordTypeId());
System.debug('new ' + plain.Kind__c + ' ' + plain.RtName__c);
try { Sb_RtVal__c.SObjectType.newSObject(infos.get('Master').getRecordTypeId(), true); System.debug('master made'); } catch (Exception e) { System.debug('master ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String n : new List<String>{ 'Sb_ValOne', 'Sb_ValTwo', 'Sb_ValOdd', 'Sb_ValCase', 'Sb_ValMarks' }) {
    Sb_RtVal__c r = (Sb_RtVal__c) Sb_RtVal__c.SObjectType.newSObject(infos.get(n).getRecordTypeId(), true);
    System.debug(n + ' kind ' + r.Kind__c + ' marked ' + r.Marked__c + ' name ' + r.RtName__c + ' developer name ' + r.RtDev__c);
    System.debug(n + ' id length ' + (r.RtId__c == null ? null : r.RtId__c.length()) + ' has a type ' + (r.RecordTypeId != null));
}
Sb_RtVal__c none = (Sb_RtVal__c) Sb_RtVal__c.SObjectType.newSObject(null, true);
System.debug('null kind ' + none.Kind__c + ' marked ' + none.Marked__c + ' name ' + none.RtName__c + ' developer name ' + none.RtDev__c + ' has a type ' + (none.RecordTypeId != null));
Sb_RtVal__c off = (Sb_RtVal__c) Sb_RtVal__c.SObjectType.newSObject(infos.get('Sb_ValOne').getRecordTypeId(), false);
System.debug('not loaded kind ' + off.Kind__c + ' name ' + off.RtName__c);
Sb_RtStrict__c strict = (Sb_RtStrict__c) Sb_RtStrict__c.SObjectType.newSObject(null, true);
System.debug('user default kind ' + strict.Kind__c + ' has a type ' + (strict.RecordTypeId != null));
for (Id type : new List<Id>{ infos.get('Sb_ValOdd').getRecordTypeId(), null }) {
    Set<String> held = Sb_RtVal__c.SObjectType.newSObject(type, true).getPopulatedFieldsAsMap().keySet();
    System.debug((type == null ? 'null' : 'Sb_ValOdd') + ' populated: kind ' + held.contains('Kind__c') + ' marked ' + held.contains('Marked__c') + ' name ' + held.contains('RtName__c') + ' id ' + held.contains('RtId__c'));
}
strict.Name = 'strict';
insert strict;
strict = [SELECT Kind__c, RecordType.DeveloperName FROM Sb_RtStrict__c WHERE Id = :strict.Id];
System.debug('user default inserted: type ' + strict.RecordType.DeveloperName + ' kind ' + strict.Kind__c);
Schema.DescribeFieldResult kind =Sb_RtVal__c.Kind__c.getDescribe();
System.debug('picklist formula ' + kind.getDefaultValueFormula());
System.debug('picklist value ' + kind.getDefaultValue());
System.debug('picklist defaulted on create ' + kind.isDefaultedOnCreate());
for (Schema.PicklistEntry e : kind.getPicklistValues()) System.debug('entry ' + e.getValue() + ' default ' + e.isDefaultValue());
Schema.DescribeFieldResult text = Sb_RtVal__c.RtName__c.getDescribe();
System.debug('text formula ' + text.getDefaultValueFormula());
System.debug('text value ' + text.getDefaultValue());
