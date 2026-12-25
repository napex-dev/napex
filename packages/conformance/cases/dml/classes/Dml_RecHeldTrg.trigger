trigger Dml_RecHeldTrg on Sb_Rec__c (before update) {
    for (Sb_Rec__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbheld ') || r.Note__c != 'outer' || Dml_RecNest.done) continue;
        Dml_RecNest.done = true;
        if (r.Mode__c == 'helddelete') {
            try {
                delete new Sb_Rec__c(Id = r.Id);
                Dml_RecTrace.log.add('nested delete saved');
            } catch (DmlException e) {
                Dml_RecTrace.log.add('nested delete ' + e.getDmlStatusCode(0) + ' ' + Dml_RecNest.masked(e.getDmlMessage(0), r.Id));
            }
        }
        if (r.Mode__c == 'heldupsert') {
            Database.UpsertResult u = Database.upsert(new Sb_Rec__c(Id = r.Id, Note__c = 'inner'), false);
            Dml_RecTrace.log.add('nested upsert ' + (u.isSuccess() ? 'saved' : u.getErrors()[0].getStatusCode() + ' ' + Dml_RecNest.masked(u.getErrors()[0].getMessage(), r.Id)));
        }
        if (r.Mode__c == 'heldlist') {
            String other = r.Name + ' second';
            String outsider = r.Name + ' outsider';
            List<Sb_Rec__c> rows = new List<Sb_Rec__c>();
            for (Sb_Rec__c t : [SELECT Name FROM Sb_Rec__c WHERE Name IN (:other, :outsider) ORDER BY Name DESC]) rows.add(new Sb_Rec__c(Id = t.Id, Note__c = 'inner'));
            for (Database.SaveResult s : Database.update(rows, false)) {
                Dml_RecTrace.log.add('nested ' + (s.isSuccess() ? 'saved' : s.getErrors()[0].getStatusCode() + ' ' + Dml_RecNest.masked(s.getErrors()[0].getMessage(), Trigger.new[1].Id) + ' ' + s.getErrors()[0].getFields()));
            }
        }
    }
}
