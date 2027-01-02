// 201 rows deleted and undeleted from each way to give a list: by the type it was made with, the type of the variable, a query, the values of a map, Ids, and by Database methods.
List<Sb_Keyed__c> rows = Dml_Batch.keyed('r', 201);
insert rows;
Map<Id, Sb_Keyed__c> byId = new Map<Id, Sb_Keyed__c>(rows);
Map<Id, SObject> loose = new Map<Id, SObject>(rows);
List<SObject> made = new List<SObject>();
made.addAll((List<SObject>) rows);
Dml_Batch.reset();
for (String way : new List<String>{ 'concrete', 'concrete in an SObject variable', 'SObject', 'SObject narrowed', 'query', 'dynamic query', 'values', 'loose values', 'Ids', 'Ids partial', 'concrete partial', 'SObject partial', 'clone' }) {
    System.debug('--- ' + way);
    Savepoint sp = Database.setSavepoint();
    Dml_Batch.runs = 0;
    try {
        List<SObject> loosely = rows;
        if (way == 'concrete') { delete rows; undelete rows; }
        if (way == 'concrete in an SObject variable') { delete loosely; undelete loosely; }
        if (way == 'SObject') { delete made; undelete made; }
        if (way == 'SObject narrowed') { List<Sb_Keyed__c> narrowed = (List<Sb_Keyed__c>) made; delete narrowed; undelete narrowed; }
        if (way == 'query') delete [SELECT Id FROM Sb_Keyed__c];
        if (way == 'dynamic query') delete Database.query('SELECT Id FROM Sb_Keyed__c');
        if (way == 'values') delete byId.values();
        if (way == 'loose values') delete loose.values();
        if (way == 'Ids') Database.delete(new List<Id>(byId.keySet()));
        if (way == 'Ids partial') Database.delete(new List<Id>(byId.keySet()), false);
        if (way == 'concrete partial') Database.delete(rows, false);
        if (way == 'SObject partial') Database.delete(made, false);
        if (way == 'clone') delete made.clone();
    } catch (Exception e) {
        Dml_Batch.caught(way, e);
    }
    Database.rollback(sp);
}
