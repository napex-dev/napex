// Which custom objects a queue serves: an object on the detail side of a master-detail relationship, under a custom or a standard master, against one that has none.
Group queue = new Group(Name = 'Sb Detail Queue', Type = 'Queue');
insert queue;
for (String type : new List<String>{ 'Sb_Child__c', 'Sb_OppKid__c', 'Sb_TallyKid__c', 'Sb_Private__c', 'Sb_Parent__c' }) {
    Database.SaveResult r = Database.insert(new QueueSobject(QueueId = queue.Id, SobjectType = type), false);
    System.debug(type + ' ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
}
delete queue;
