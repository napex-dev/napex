trigger Dml_NestParentTrg on Sb_Parent__c (before delete, after delete) {
    String mode;
    for (Sb_Parent__c p : Trigger.old) if (p.Name.startsWith('ndc-')) mode = p.Name;
    if (mode == null) return;
    String event = (Trigger.isBefore ? 'before' : 'after') + ' parent';
    List<Sb_Child__c> live = [SELECT Id FROM Sb_Child__c WHERE Parent__c IN :Trigger.oldMap.keySet()];
    List<Sb_Child__c> every = [SELECT Id FROM Sb_Child__c WHERE Parent__c IN :Trigger.oldMap.keySet() ALL ROWS];
    Dml_NestLog.log.add(event + ' live ' + live.size() + ' all ' + every.size());
    if (mode == 'ndc-before' && Trigger.isBefore) Dml_NestLog.remove(event, live[0]);
    if (mode == 'ndc-held') {
        if (Trigger.isBefore) Dml_NestLog.held = live;
        else {
            Dml_NestLog.remove(event + ' held', Dml_NestLog.held[0]);
            Dml_NestLog.change(event + ' held update', new Sb_Child__c(Id = Dml_NestLog.held[0].Id, Amount__c = 2));
            try {
                delete Dml_NestLog.held;
                Dml_NestLog.log.add('statement deleted');
            } catch (Exception e) {
                Dml_NestLog.log.add(e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
            }
        }
    }
}
