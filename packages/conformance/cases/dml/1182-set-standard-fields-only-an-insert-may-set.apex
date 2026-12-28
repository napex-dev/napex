// When a standard field only an insert may set (createable, not updateable) may be assigned: queried records, clones of them and ones whose Id was removed, by dot and by put.
public void tryIt(String label, SObject queried, String field, Id value) {
    for (String state : new List<String>{ 'queried', 'clone', 'cloneKeepingId', 'idRemoved', 'unqueried' }) {
        {
            SObject c;
            if (state == 'queried') c = queried.clone(true, true, true, true);
            if (state == 'clone') c = queried.clone();
            if (state == 'cloneKeepingId') c = queried.clone(true);
            if (state == 'idRemoved') { c = queried.clone(true, true, true, true); c.put('Id', null); }
            if (state == 'unqueried') c = queried.getSObjectType().newSObject(queried.Id);
            try { c.put(field, value); System.debug(label + ' ' + state + ' put ok'); } catch (Exception e) { System.debug(label + ' ' + state + ' put ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
    }
}
Account acc = new Account(Name = 'so one');
insert acc;
Contact con = new Contact(LastName = 'so', AccountId = acc.Id);
insert con;
Opportunity opp = new Opportunity(Name = 'so', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
insert opp;
Case cs = new Case(Subject = 'so');
insert cs;
insert new OpportunityContactRole(OpportunityId = opp.Id, ContactId = con.Id);
insert new CaseComment(ParentId = cs.Id, CommentBody = 'so');
insert new Attachment(ParentId = acc.Id, Name = 'so.txt', Body = Blob.valueOf('so'));
System.debug('-- OpportunityContactRole.OpportunityId');
OpportunityContactRole r = [SELECT Id, OpportunityId FROM OpportunityContactRole WHERE OpportunityId = :opp.Id];
try { OpportunityContactRole c = r.clone(); c.OpportunityId = opp.Id; System.debug('clone set ok'); } catch (Exception e) { System.debug('clone set ' + e.getMessage()); }
try { OpportunityContactRole c = r.clone(true); c.Id = null; c.OpportunityId = opp.Id; System.debug('idRemoved set ok'); } catch (Exception e) { System.debug('idRemoved set ' + e.getMessage()); }
try { r.OpportunityId = opp.Id; System.debug('queried set ok'); } catch (Exception e) { System.debug('queried set ' + e.getMessage()); }
tryIt('ocr', r, 'OpportunityId', opp.Id);
System.debug('-- CaseComment.ParentId');
CaseComment m = [SELECT Id, ParentId FROM CaseComment WHERE ParentId = :cs.Id];
try { CaseComment c = m.clone(); c.ParentId = cs.Id; System.debug('clone set ok'); } catch (Exception e) { System.debug('clone set ' + e.getMessage()); }
try { CaseComment c = m.clone(true); c.Id = null; c.ParentId = cs.Id; System.debug('idRemoved set ok'); } catch (Exception e) { System.debug('idRemoved set ' + e.getMessage()); }
try { m.ParentId = cs.Id; System.debug('queried set ok'); } catch (Exception e) { System.debug('queried set ' + e.getMessage()); }
tryIt('comment', m, 'ParentId', cs.Id);
System.debug('-- Attachment.ParentId');
Attachment f = [SELECT Id, ParentId FROM Attachment WHERE ParentId = :acc.Id];
try { Attachment c = f.clone(); c.ParentId = acc.Id; System.debug('clone set ok'); } catch (Exception e) { System.debug('clone set ' + e.getMessage()); }
try { Attachment c = f.clone(true); c.Id = null; c.ParentId = acc.Id; System.debug('idRemoved set ok'); } catch (Exception e) { System.debug('idRemoved set ' + e.getMessage()); }
try { f.ParentId = acc.Id; System.debug('queried set ok'); } catch (Exception e) { System.debug('queried set ' + e.getMessage()); }
tryIt('attachment', f, 'ParentId', acc.Id);
