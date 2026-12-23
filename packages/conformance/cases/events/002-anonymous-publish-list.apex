List<Sb_Event__e> evs = new List<Sb_Event__e>{ new Sb_Event__e(Note__c = 'a', Count__c = 1), new Sb_Event__e(Note__c = 'b', Count__c = 2), new Sb_Event__e(Note__c = 'c', Count__c = 3) };
List<Database.SaveResult> rs = EventBus.publish(evs);
System.debug(rs.size());
for (Database.SaveResult r : rs) {
    System.debug(r.isSuccess() + ' ' + r.getErrors().size() + ' ' + (r.getId() == null));
}
System.debug(EventBus.publish(new List<Sb_Event__e>()).size());
