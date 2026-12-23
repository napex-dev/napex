// What the event the code holds says about Id and its audit fields once it has been published, also through a list.
Sb_Event__e ev = new Sb_Event__e(Note__c = 'n', Count__c = 1);
Database.SaveResult r = EventBus.publish(ev);
SObject s = ev;
try { System.debug('Id ' + s.Id); } catch (Exception e) { System.debug('Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get Id ' + s.get('Id')); } catch (Exception e) { System.debug('get Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('result id is event key ' + (r.getId() != null) + ' ' + String.valueOf(r.getId()).left(3));
System.debug('replay ' + s.get('ReplayId'));
System.debug('uuid ' + (s.get('EventUuid') != null));
List<String> keys = new List<String>(s.getPopulatedFieldsAsMap().keySet());
keys.sort();
System.debug('populated ' + keys);
try { System.debug('isSet Id ' + s.isSet('Id')); } catch (Exception e) { System.debug('isSet Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
String js = JSON.serialize(ev);
System.debug('json has Id ' + js.contains('"Id"') + ' has EventUuid ' + js.contains('EventUuid'));
List<Sb_Event__e> evs = new List<Sb_Event__e>{ new Sb_Event__e(Note__c = 'a'), new Sb_Event__e(Note__c = 'b') };
EventBus.publish(evs);
for (SObject o : evs) {
    try { System.debug('list Id ' + o.Id); } catch (Exception e) { System.debug('list Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
}
// The same list through a map keyed by Id, which is how a caller that groups records by Id meets an event.
List<SObject> evAsSobjects = new List<SObject>();
evAsSobjects.addAll(evs);
try {
    Map<Id, SObject> byId = new Map<Id, SObject>(evAsSobjects);
    System.debug('map size ' + byId.size() + ' null key ' + byId.containsKey(null));
} catch (Exception e) { System.debug('map: ' + e.getTypeName() + ': ' + e.getMessage()); }
