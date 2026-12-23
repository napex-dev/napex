// Fields of the parent record in a rule's formula (Parent__r.Code__c = "PAR", with Code__c = "REL") and in a field update's formula, with a parent that is missing and one that changes after.
Sb_Wf__c par = new Sb_Wf__c(Name = 'p', Code__c = 'PAR');
Sb_Wf__c other = new Sb_Wf__c(Name = 'o', Code__c = 'OTHER');
insert new List<Sb_Wf__c>{ par, other };
void show(String title, Sb_Wf__c r) {
    System.debug(title + ' -> ' + [SELECT Note__c FROM Sb_Wf__c WHERE Id = :r.Id].Note__c);
}
Sb_Wf__c yes = new Sb_Wf__c(Name = 'y', Code__c = 'REL', Parent__c = par.Id);
Sb_Wf__c no = new Sb_Wf__c(Name = 'n', Code__c = 'REL', Parent__c = other.Id);
Sb_Wf__c orphan = new Sb_Wf__c(Name = 'x', Code__c = 'REL');
insert new List<Sb_Wf__c>{ yes, no, orphan };
show('formula criteria, parent PAR', yes);
show('formula criteria, parent OTHER', no);
show('formula criteria, no parent', orphan);
no.Parent__c = par.Id;
update no;
show('formula criteria after the parent is changed to PAR', no);
Sb_Wf__c upd = new Sb_Wf__c(Name = 'u', Code__c = 'RELF', Parent__c = par.Id);
Sb_Wf__c updNone = new Sb_Wf__c(Name = 'u2', Code__c = 'RELF');
insert new List<Sb_Wf__c>{ upd, updNone };
show('field update formula with a parent', upd);
show('field update formula without one', updNone);
