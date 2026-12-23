// What an event record says about Id before it is published: through an SObject reference, by name, and in the describe.
Sb_Event__e ev = new Sb_Event__e(Note__c = 'n', Count__c = 1);
SObject s = ev;
try { System.debug('Id ' + s.Id); } catch (Exception e) { System.debug('Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get Id ' + s.get('Id')); } catch (Exception e) { System.debug('get Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get ReplayId ' + s.get('ReplayId')); } catch (Exception e) { System.debug('get ReplayId: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get EventUuid null ' + (s.get('EventUuid') == null)); } catch (Exception e) { System.debug('get EventUuid: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get CreatedDate ' + s.get('CreatedDate')); } catch (Exception e) { System.debug('get CreatedDate: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get CreatedById ' + s.get('CreatedById')); } catch (Exception e) { System.debug('get CreatedById: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { s.put('Id', '001000000000000AAA'); System.debug('put Id ok'); } catch (Exception e) { System.debug('put Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('isSet Id ' + s.isSet('Id')); } catch (Exception e) { System.debug('isSet Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('populated ' + new List<String>(new Sb_Event__e(Note__c = 'n').getPopulatedFieldsAsMap().keySet())); } catch (Exception e) { System.debug('populated: ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<String, Schema.SObjectField> fs = Sb_Event__e.SObjectType.getDescribe().fields.getMap();
List<String> names = new List<String>(fs.keySet());
names.sort();
System.debug('fields ' + names);
System.debug('containsKey id ' + fs.containsKey('id'));
System.debug('sobject Id from newSObject ' + Sb_Event__e.SObjectType.newSObject().get('ReplayId'));
