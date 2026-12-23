// Datacloud.FindDuplicates and FindDuplicatesByIds: the results, per input record, for an object with a duplicate rule and for one without.
insert new Sb_Dupe__c(Name = 'Sb_fd kept', Code__c = 'Sb_fd');
void show(Object o) {
    for (Datacloud.FindDuplicatesResult r : (List<Datacloud.FindDuplicatesResult>) o) {
        System.debug('success=' + r.isSuccess() + ' errors=' + r.getErrors().size() + ' duplicateResults=' + r.getDuplicateResults().size());
        for (Datacloud.DuplicateResult d : r.getDuplicateResults()) {
            System.debug(d.getDuplicateRule() + ' allowSave=' + d.isAllowSave() + ' matchResults=' + d.getMatchResults().size() + ' message=' + d.getErrorMessage());
            for (Datacloud.MatchResult m : d.getMatchResults()) {
                // A matching rule that found nothing names itself by its Id, which differs per org.
                System.debug((m.getSize() > 0 ? m.getRule() + ' ' + m.getEntityType() : 'no match') + ' success='+ m.isSuccess() + ' size=' + m.getSize() + ' records=' + m.getMatchRecords().size());
                for (Datacloud.MatchRecord mr : m.getMatchRecords()) {
                    System.debug(mr.getRecord().getSObjectType() + ' ' + mr.getMatchConfidence() + ' ' + String.valueOf(mr.getRecord()).replaceAll('Id=[a-zA-Z0-9]{18}', 'Id=ID'));
                }
            }
        }
    }
}
List<Sb_Dupe__c> probes = new List<Sb_Dupe__c>{ new Sb_Dupe__c(Name = 'probe', Code__c = 'Sb_fd'), new Sb_Dupe__c(Name = 'none', Code__c = 'Sb_fd none') };
List<Datacloud.FindDuplicatesResult> results = Datacloud.FindDuplicates.findDuplicates(probes);
System.debug(results.size());
show(results);
Sb_Dupe__c kept = [SELECT Id FROM Sb_Dupe__c WHERE Code__c = 'Sb_fd'];
results = Datacloud.FindDuplicatesByIds.findDuplicatesByIds(new List<Id>{ kept.Id });
System.debug('by id ' + results.size());
show(results);
for (List<SObject> input : new List<List<SObject>>{ new List<SObject>{ new Sb_Parent__c(Name = 'x') }, new List<SObject>(), null }) {
    try {
        results = Datacloud.FindDuplicates.findDuplicates(input);
        System.debug('ok ' + results.size());
        show(results);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
// An Id no record has, well formed.
Id gone = Sb_Dupe__c.SObjectType.getDescribe().getKeyPrefix() + '000000000001';
for (List<Id> ids : new List<List<Id>>{ new List<Id>(), null, new List<Id>{ gone } }) {
    try {
        results = Datacloud.FindDuplicatesByIds.findDuplicatesByIds(ids);
        System.debug('ok ' + results.size());
        show(results);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
