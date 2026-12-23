// The case a picklist value is saved in when it is written in another case (dlrs writes `first`, `realtime` and expects `First`, `Realtime`).
// Pick__c is unrestricted and lists 'Go' and '3. Done'; Kind__c (Sb_Rule__c) is restricted.
List<String> picks = new List<String>{ 'go', 'GO', 'Go', '3. DONE', 'unlisted', 'Unlisted', ' go' };
for (String p : picks) {
    try {
        Sb_Changed__c r = new Sb_Changed__c(Name = 'pc ' + p, Watch__c = 'pc', Pick__c = p);
        insert r;
        Sb_Changed__c back = [SELECT Pick__c FROM Sb_Changed__c WHERE Id = :r.Id];
        System.debug('unrestricted [' + p + '] saved [' + back.Pick__c + '] in memory [' + r.Pick__c + ']');
    } catch (Exception e) {
        System.debug('unrestricted [' + p + ']: ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (String k : new List<String>{ 'fixed', 'BAND', 'Total', 'other' }) {
    try {
        Sb_Rule__c r = new Sb_Rule__c(Name = 'pk ' + k, Req__c = 'r', ReqPick__c = 'one', Kind__c = k);
        insert r;
        Sb_Rule__c back = [SELECT Kind__c, ReqPick__c FROM Sb_Rule__c WHERE Id = :r.Id];
        System.debug('restricted [' + k + '] saved [' + back.Kind__c + '] in memory [' + r.Kind__c + ']');
    } catch (Exception e) {
        System.debug('restricted [' + k + ']: ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
try {
    Sb_Rule__c r = new Sb_Rule__c(Name = 'pk lower required', Req__c = 'r', ReqPick__c = 'ONE');
    insert r;
    System.debug('required picklist saved [' + [SELECT ReqPick__c FROM Sb_Rule__c WHERE Id = :r.Id].ReqPick__c + ']');
} catch (Exception e) {
    System.debug('required picklist: ' + e.getTypeName() + ': ' + e.getMessage());
}
Sb_Changed__c u = new Sb_Changed__c(Name = 'upd', Watch__c = 'pc', Pick__c = 'Go');
insert u;
u.Pick__c = '3. done';
update u;
System.debug('updated saved [' + [SELECT Pick__c FROM Sb_Changed__c WHERE Id = :u.Id].Pick__c + ']');
System.debug('where lowercase finds ' + [SELECT COUNT() FROM Sb_Changed__c WHERE Watch__c = 'pc' AND Pick__c = 'go']);
