// SObjectType.newSObject with an Id and with null or wrong arguments.
SObjectType t = Sb_Parent__c.SObjectType;
try { SObject r = t.newSObject(null, null); System.debug('null flag ' + r.get('Tier__c')); } catch (Exception e) { System.debug('null flag: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { SObject r = t.newSObject(null); System.debug('one argument null ' + r.getSObjectType()); } catch (Exception e) { System.debug('one argument null: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { SObject r = t.newSObject('001000000000001AAA', true); System.debug('foreign id ' + r.getSObjectType()); } catch (Exception e) { System.debug('foreign id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { SObject r = t.newSObject('012000000000001AAA', true); System.debug('missing record type ' + r.getSObjectType() + ' ' + r.get('RecordTypeId')); } catch (Exception e) { System.debug('missing record type: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { SObject r = t.newSObject('012000000000001AAA'); System.debug('missing record type, one argument ' + r.getSObjectType()); } catch (Exception e) { System.debug('missing record type one argument: ' + e.getTypeName() + ': ' + e.getMessage()); }
List<RecordType> rts = [SELECT Id, SObjectType FROM RecordType WHERE SObjectType = 'Sb_Parent__c' AND IsActive = true LIMIT 1];
System.debug('active record types in the org ' + rts.size());
if (!rts.isEmpty()) {
    SObjectType other = ((SObject) Type.forName(rts[0].SObjectType).newInstance()).getSObjectType();
    SObject r = other.newSObject(rts[0].Id, true);
    System.debug('with a real record type ' + (r.get('RecordTypeId') == rts[0].Id));
}
SObject viaType = ((SObject) Type.forName('Sb_Parent__c').newInstance()).getSObjectType().newSObject(null, true);
System.debug('via Type.forName ' + viaType.get('Tier__c'));
