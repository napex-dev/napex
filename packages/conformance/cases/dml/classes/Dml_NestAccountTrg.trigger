trigger Dml_NestAccountTrg on Account (before delete, after delete) {
    for (Account a : Trigger.old) {
        if (!a.Name.startsWith('rsd-')) continue;
        Dml_NestLog.log.add((Trigger.isBefore ? 'before ' : 'after ') + a.Name);
        if (a.Name == 'rsd-freed' && Trigger.isBefore) delete [SELECT Id FROM Case WHERE AccountId = :a.Id];
    }
}
