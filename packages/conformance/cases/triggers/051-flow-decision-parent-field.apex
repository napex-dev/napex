// The before-save flow Sb_Rel_Decide on Sb_Child__c, started by Kind__c = 'rel': Decision Parent_Check reads the parent's fields through the lookup,
// `$Record.Parent__r.Tier__c EqualTo gold` then `$Record.Parent__r.Score__c GreaterThan 5`, and sets Kind__c to gold, high or none.
static String kind(Id id) {
    return [SELECT Kind__c FROM Sb_Child__c WHERE Id = :id].Kind__c;
}
Sb_Parent__c gold = new Sb_Parent__c(Name = 'g', Tier__c = 'gold', Score__c = 1);
Sb_Parent__c high = new Sb_Parent__c(Name = 'h', Tier__c = 'standard', Score__c = 9);
Sb_Parent__c low = new Sb_Parent__c(Name = 'l', Tier__c = 'standard', Score__c = 1);
Sb_Parent__c blank = new Sb_Parent__c(Name = 'b', Tier__c = null);
insert new List<Sb_Parent__c>{ gold, high, low, blank };
Sb_Child__c a = new Sb_Child__c(Parent__c = gold.Id, Kind__c = 'rel');
Sb_Child__c b = new Sb_Child__c(Parent__c = high.Id, Kind__c = 'rel');
Sb_Child__c c = new Sb_Child__c(Parent__c = low.Id, Kind__c = 'rel');
Sb_Child__c d = new Sb_Child__c(Parent__c = blank.Id, Kind__c = 'rel');
Sb_Child__c e = new Sb_Child__c(Parent__c = gold.Id, Kind__c = 'x');
insert new List<Sb_Child__c>{ a, b, c, d, e };
System.debug('A gold=' + kind(a.Id) + ' high=' + kind(b.Id) + ' low=' + kind(c.Id) + ' blank=' + kind(d.Id) + ' gated=' + kind(e.Id));
update new Sb_Parent__c(Id = low.Id, Tier__c = 'gold');
update new Sb_Child__c(Id = c.Id, Kind__c = 'rel');
System.debug('B parent changed ' + kind(c.Id));
