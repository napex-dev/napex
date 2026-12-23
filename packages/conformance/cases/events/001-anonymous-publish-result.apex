Sb_Event__e ev = new Sb_Event__e(Note__c = 'anon', Count__c = 2);
Database.SaveResult r = EventBus.publish(ev);
System.debug('success ' + r.isSuccess());
System.debug('id null ' + (r.getId() == null));
System.debug('errors ' + r.getErrors().size());
for (Database.Error e : r.getErrors()) {
    System.debug('code ' + e.getStatusCode() + ' fields ' + e.getFields().size());
}
System.debug('replay ' + ev.ReplayId);
System.debug('uuid ' + (ev.EventUuid != null));
System.debug('count ' + ev.Count__c);
System.debug('created ' + (ev.CreatedDate != null) + ' by ' + (ev.CreatedById == UserInfo.getUserId()));
String first = ev.EventUuid;
EventBus.publish(ev);
System.debug('same uuid again ' + (ev.EventUuid == first));
Sb_Event__e other = new Sb_Event__e(Note__c = 'o');
EventBus.publish(other);
System.debug('distinct ' + (other.EventUuid != first));
