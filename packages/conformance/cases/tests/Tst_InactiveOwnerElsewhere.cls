// An inactive owner where the save does not come straight from the caller: a before trigger that sets or keeps the owner, lead conversion, and merge.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_InactiveOwnerElsewhere {
    static List<String> out = new List<String>();
    static User owner;
    static User other;

    static User newUser(String key, Boolean active) {
        Id profile = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id;
        User u = new User(LastName = 'Sbe ' + key, Alias = 'sbe' + key, Email = 'sbe@example.com', Username = 'inactive.elsewhere.' + key + '@example.com.sbx', ProfileId = profile, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', IsActive = active);
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        return u;
    }

    static void seed() {
        owner = newUser('a', true);
        other = newUser('b', false);
    }

    static void deactivate() {
        System.runAs(new User(Id = UserInfo.getUserId())) {
            owner.IsActive = false;
            update owner;
        }
    }

    static String masked(String text) {
        for (User u : new List<User>{ owner, other }) text = text.replace(u.Id, '<' + u.Alias + '>').replace(String.valueOf(u.Id).left(15), '<' + u.Alias + '>');
        return text.replaceAll('01I[a-zA-Z0-9]{12}', '<entity Id>').replaceAll('(001|003|006|00Q|a[0-9A-Za-z]{2})[a-zA-Z0-9]{12}([a-zA-Z0-9]{3})?', '<record Id>');
    }

    static String who(Id held) {
        return held == owner.Id ? 'sbea' : held == other.Id ? 'sbeb' : held == UserInfo.getUserId() ? 'me' : 'another';
    }

    static String ownerOf(Id id) {
        SObject r = Database.query('SELECT OwnerId FROM ' + id.getSObjectType() + ' WHERE Id = :id ALL ROWS');
        return who((Id) r.get('OwnerId'));
    }

    static void save(String label, String verb, SObject record) {
        try {
            if (verb == 'insert') insert record;
            else update record;
            out.add(label + ' ok ' + ownerOf(record.Id));
        } catch (DmlException e) {
            out.add(label + ' ' + e.getDmlStatusCode(0) + ' ' + e.getDmlFieldNames(0) + ' ' + masked(e.getDmlMessage(0)));
        }
    }

    static void done() {
        Assert.fail(String.join(out, ' | '));
    }

    static List<SObject> three() {
        return new List<SObject>{ new Account(Name = 'sbe'), new Lead(LastName = 'sbe', Company = 'sbe'), new Sb_Parent__c(Name = 'sbe') };
    }

    static SObject again(SObject record) {
        return record.getSObjectType().newSObject(record.Id);
    }

    @IsTest
    static void triggerSetsAnInactiveOwner() {
        seed();
        for (SObject r : three()) {
            String name = String.valueOf(r.getSObjectType());
            Sb_OwnerSwap.to = other.Id;
            save(name + ' insert', 'insert', r.clone());
            Sb_OwnerSwap.to = null;
            insert r;
            Sb_OwnerSwap.to = other.Id;
            save(name + ' update', 'update', again(r));
            out.add(name + ' held ' + ownerOf(r.Id));
            Sb_OwnerSwap.to = null;
        }
        done();
    }

    @IsTest
    static void triggerOnARecordThatKeepsOne() {
        seed();
        List<SObject> records = three();
        for (SObject r : records) r.put('OwnerId', owner.Id);
        for (SObject r : records) insert r;
        deactivate();
        for (SObject r : records) {
            String name = String.valueOf(r.getSObjectType());
            Sb_OwnerSwap.touch = true;
            save(name + ' touched', 'update', again(r));
            Sb_OwnerSwap.touch = false;
            Sb_OwnerSwap.to = owner.Id;
            save(name + ' set to the same', 'update', again(r));
            Sb_OwnerSwap.to = UserInfo.getUserId();
            save(name + ' set to me', 'update', again(r));
            Sb_OwnerSwap.to = null;
        }
        done();
    }

    @IsTest
    static void triggerReplacesAnInactiveOwner() {
        seed();
        for (SObject r : three()) {
            String name = String.valueOf(r.getSObjectType());
            Sb_OwnerSwap.to = UserInfo.getUserId();
            SObject given = r.clone();
            given.put('OwnerId', other.Id);
            save(name + ' insert', 'insert', given);
            insert r;
            SObject changed = again(r);
            changed.put('OwnerId', other.Id);
            save(name + ' update', 'update', changed);
            Sb_OwnerSwap.to = null;
        }
        done();
    }

    static void convert(String label, Database.LeadConvert c) {
        c.setConvertedStatus([SELECT MasterLabel FROM LeadStatus WHERE IsConverted = TRUE LIMIT 1].MasterLabel);
        try {
            Database.LeadConvertResult r = Database.convertLead(c, false);
            if (r.isSuccess()) {
                String owners = ' account ' + ownerOf(r.getAccountId()) + ' contact ' + ownerOf(r.getContactId()) + ' lead ' + ownerOf(c.getLeadId());
                if (r.getOpportunityId() != null) owners += ' opportunity ' + ownerOf(r.getOpportunityId());
                out.add(label + ' ok' + owners);
            } else {
                Database.Error e = r.getErrors()[0];
                out.add(label + ' ' + e.getStatusCode() + ' ' + e.getFields() + ' ' + masked(e.getMessage()));
            }
        } catch (Exception e) {
            out.add(label + ' ' + e.getTypeName() + ' ' + masked(e.getMessage()));
        }
    }

    static Database.LeadConvert conversion(Id lead) {
        Database.LeadConvert c = new Database.LeadConvert();
        c.setLeadId(lead);
        return c;
    }

    @IsTest
    static void convertALeadThatKeepsOne() {
        seed();
        List<Lead> leads = new List<Lead>{ new Lead(LastName = 'sbe1', Company = 'sbe1', OwnerId = owner.Id), new Lead(LastName = 'sbe2', Company = 'sbe2', OwnerId = owner.Id) };
        insert leads;
        deactivate();
        convert('no owner named', conversion(leads[0].Id));
        Database.LeadConvert named = conversion(leads[1].Id);
        named.setOwnerId(UserInfo.getUserId());
        convert('me named', named);
        done();
    }

    static void convertKeeperIntoExisting(Boolean makesNothing) {
        Account a = new Account(Name = 'sbe');
        insert a;
        Contact k = new Contact(LastName = 'sbe', AccountId = a.Id);
        insert k;
        Lead l = new Lead(LastName = 'sbe', Company = 'sbe', OwnerId = owner.Id);
        insert l;
        deactivate();
        Database.LeadConvert c = conversion(l.Id);
        c.setAccountId(a.Id);
        c.setContactId(k.Id);
        c.setDoNotCreateOpportunity(makesNothing);
        convert(makesNothing ? 'makes nothing' : 'makes an opportunity', c);
    }

    @IsTest
    static void convertALeadThatKeepsOneMakingNothing() {
        seed();
        convertKeeperIntoExisting(true);
        done();
    }

    @IsTest
    static void convertALeadThatKeepsOneIntoAnAccount() {
        seed();
        convertKeeperIntoExisting(false);
        done();
    }

    @IsTest
    static void convertSeveralWithOneThatKeepsOne() {
        seed();
        List<Lead> leads = new List<Lead>{ new Lead(LastName = 'sbe1', Company = 'sbe1', OwnerId = owner.Id), new Lead(LastName = 'sbe2', Company = 'sbe2') };
        insert leads;
        deactivate();
        String status = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = TRUE LIMIT 1].MasterLabel;
        List<Database.LeadConvert> all = new List<Database.LeadConvert>();
        for (Lead l : leads) {
            Database.LeadConvert c = conversion(l.Id);
            c.setConvertedStatus(status);
            all.add(c);
        }
        try {
            Database.convertLead(all);
            out.add('all or none ok');
        } catch (DmlException e) {
            out.add(e.getTypeName() + ' ' + masked(e.getMessage()));
        }
        for (Database.LeadConvertResult r : Database.convertLead(all, false)) {
            out.add(r.isSuccess() ? 'ok' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getFields() + ' ' + masked(r.getErrors()[0].getMessage()));
        }
        done();
    }

    @IsTest
    static void convertToAnInactiveOwner() {
        seed();
        Lead l = new Lead(LastName = 'sbe', Company = 'sbe');
        insert l;
        Database.LeadConvert c = conversion(l.Id);
        c.setOwnerId(other.Id);
        convert('inactive named', c);
        done();
    }

    static void convertInto(String label, Boolean fills) {
        Account a = new Account(Name = 'sbe', OwnerId = owner.Id);
        insert a;
        Contact k = new Contact(LastName = 'sbe', AccountId = a.Id, OwnerId = owner.Id);
        insert k;
        Lead l = new Lead(LastName = 'sbe', Company = 'sbe', Phone = fills ? '12345678' : null, Title = fills ? 'sbe' : null);
        insert l;
        deactivate();
        Database.LeadConvert c = conversion(l.Id);
        c.setAccountId(a.Id);
        c.setContactId(k.Id);
        convert(label, c);
        out.add('account ' + [SELECT Phone FROM Account WHERE Id = :a.Id].Phone + ' contact ' + [SELECT Title FROM Contact WHERE Id = :k.Id].Title);
    }

    @IsTest
    static void convertIntoRecordsThatKeepOneAndTakeValues() {
        seed();
        convertInto('filled', true);
        done();
    }

    @IsTest
    static void convertIntoRecordsThatKeepOneAndTakeNone() {
        seed();
        convertInto('unfilled', false);
        done();
    }

    static void fold(String label, SObject master, SObject duplicate) {
        try {
            Database.MergeResult r = Database.merge(master, duplicate, false);
            if (r.isSuccess()) out.add(label + ' ok master ' + ownerOf(master.Id) + ' duplicate ' + ownerOf(duplicate.Id));
            else out.add(label + ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getFields() + ' ' + masked(r.getErrors()[0].getMessage()));
        } catch (Exception e) {
            out.add(label + ' ' + e.getTypeName() + ' ' + masked(e.getMessage()));
        }
    }

    static void merges(SObject kind) {
        SObject keptMaster = kind.clone();
        SObject activeDuplicate = kind.clone();
        SObject activeMaster = kind.clone();
        SObject keptDuplicate = kind.clone();
        keptMaster.put('OwnerId', owner.Id);
        keptDuplicate.put('OwnerId', owner.Id);
        insert new List<SObject>{ keptMaster, activeDuplicate, activeMaster, keptDuplicate };
        Contact child;
        if (kind instanceof Account) {
            child = new Contact(LastName = 'sbe child', AccountId = keptDuplicate.Id, OwnerId = owner.Id);
            insert child;
        }
        deactivate();
        String name = String.valueOf(kind.getSObjectType());
        fold(name + ' master keeps', again(keptMaster), activeDuplicate);
        fold(name + ' duplicate keeps', again(activeMaster), keptDuplicate);
        if (child != null) out.add('child ' + ownerOf(child.Id) + ' moved ' + ([SELECT AccountId FROM Contact WHERE Id = :child.Id].AccountId == activeMaster.Id));
    }

    @IsTest
    static void mergeAccounts() {
        seed();
        merges(new Account(Name = 'sbe'));
        done();
    }

    @IsTest
    static void mergeContacts() {
        seed();
        merges(new Contact(LastName = 'sbe'));
        done();
    }

    @IsTest
    static void mergeLeads() {
        seed();
        merges(new Lead(LastName = 'sbe', Company = 'sbe'));
        done();
    }
}
