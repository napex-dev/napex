// SObjectType.newSObject() with no arguments: an empty record of the type, the way a generic loader makes one.
SObjectType t = Sb_Parent__c.SObjectType;
SObject r = t.newSObject();
System.debug('type ' + r.getSObjectType() + ' ' + (r instanceof Sb_Parent__c));
System.debug('id ' + r.Id + ' name ' + r.get('Name'));
System.debug('defaults not loaded: tier ' + r.get('Tier__c') + ' level ' + r.get('Level__c') + ' active ' + r.get('Active__c'));
System.debug('populated ' + r.getPopulatedFieldsAsMap().keySet());
r.put('Name', 'Nso');
r.put('Score__c', 3);
System.debug('after put ' + r.get('Name') + ' ' + r.get('Score__c'));
Sb_Parent__c typed = (Sb_Parent__c) t.newSObject();
System.debug('cast ' + typed.Name + ' ' + typed.Active__c);
System.debug('two are distinct ' + (t.newSObject() !== t.newSObject()));
SObject viaGlobal = Schema.getGlobalDescribe().get('Account').newSObject();
System.debug('global describe ' + viaGlobal.getSObjectType() + ' ' + viaGlobal.get('Name'));
SObject shared = Schema.getGlobalDescribe().get('Sb_Parent__c').newSObject();
shared.put('Name', 'Nso Insert');
insert shared;
System.debug('inserted ' + (shared.Id != null));
delete shared;
SObjectType nothing = null;
try { nothing.newSObject(); } catch (Exception e) { System.debug('null type: ' + e.getTypeName() + ': ' + e.getMessage()); }
