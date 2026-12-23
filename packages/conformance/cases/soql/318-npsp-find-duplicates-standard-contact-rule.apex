// Datacloud.FindDuplicates and FindDuplicatesByIds against the standard Contact rule: clear matches, records that share nothing it compares, and the call's limit.
Database.DMLOptions allow = new Database.DMLOptions();
allow.DuplicateRuleHeader.allowSave = true;
List<Contact> stored = new List<Contact>();
for (Integer i = 0; i < 3; i++) stored.add(new Contact(FirstName = 'Ferdinand', LastName = 'Sbfd Quillfeather', Email = 'ferdinand.sbfd@example.com', Phone = '415-555-1234'));
Database.insert(stored, allow);
Set<Id> mine = new Map<Id, Contact>(stored).keySet();

void show(String label, List<Datacloud.FindDuplicatesResult> results) {
    for (Integer i = 0; i < results.size(); i++) {
        Datacloud.FindDuplicatesResult r = results[i];
        Integer standard = 0;
        for (Datacloud.DuplicateResult d : r.getDuplicateResults()) {
            if (d.getDuplicateRule() != 'Standard_Contact_Duplicate_Rule') continue;
            standard++;
            System.debug(label + ' ' + i + ' success=' + r.isSuccess() + ' allowSave=' + d.isAllowSave() + ' matchResults=' + d.getMatchResults().size() + ' message=' + d.getErrorMessage());
            for (Datacloud.MatchResult m : d.getMatchResults()) {
                System.debug(label + ' ' + i + ' rule=' + (m.getSize() > 0 ? m.getRule() : 'none') + ' entity=' + m.getEntityType() + ' success=' + m.isSuccess() + ' size=' + m.getSize() + ' records=' + m.getMatchRecords().size());
                for (Datacloud.MatchRecord mr : m.getMatchRecords()) {
                    System.debug(label + ' ' + i + ' confidence=' + mr.getMatchConfidence() + ' stored=' + mine.contains(mr.getRecord().Id) + ' ' + String.valueOf(mr.getRecord()).replaceAll('Id=[a-zA-Z0-9]{18}', 'Id=ID'));
                }
            }
        }
        if (standard == 0) System.debug(label + ' ' + i + ' no standard result');
    }
}

show('match', Datacloud.FindDuplicates.findDuplicates(new List<Contact>{
    new Contact(FirstName = 'Ferdinand', LastName = 'Sbfd Quillfeather', Email = 'ferdinand.sbfd@example.com'),
    new Contact(FirstName = 'FERDINAND', LastName = 'sbfd quillfeather', Email = 'Ferdinand.Sbfd@Example.com'),
    new Contact(FirstName = 'Ferdinand', LastName = 'Sbfd Quillfeather', Phone = '415-555-1234')
}));
// The rules the org lists for a record the other Contact rules' conditions leave out.
List<String> listed = new List<String>();
for (Datacloud.DuplicateResult d : Datacloud.FindDuplicates.findDuplicates(new List<Contact>{ new Contact(FirstName = 'Ferdinand', LastName = 'Sbfd Quillfeather', Email = 'ferdinand.sbfd@example.com') })[0].getDuplicateResults()) listed.add(d.getDuplicateRule());
System.debug('rules listed ' + listed);
show('none',Datacloud.FindDuplicates.findDuplicates(new List<Contact>{
    new Contact(FirstName = 'Gertrude', LastName = 'Sbfd Vandermolen', Email = 'gertrude.sbfd@example.org', Phone = '212-777-9999'),
    new Contact(LastName = 'Sbfd Quillfeather'),
    new Contact(FirstName = 'Ferdinand', LastName = 'Sbfd Quillfeather'),
    new Contact(FirstName = 'test', LastName = 'Contact_forTests1418810446336019771', Email = 'junk@test.net'),
    new Contact()
}));
show('byId', Datacloud.FindDuplicatesByIds.findDuplicatesByIds(new List<Id>{ stored[0].Id }));
Id gone = Contact.SObjectType.getDescribe().getKeyPrefix() + '000000000001';
show('gone', Datacloud.FindDuplicatesByIds.findDuplicatesByIds(new List<Id>{ gone }));

// The same name with another email and no phone, and another email with the same phone.
show('differ', Datacloud.FindDuplicates.findDuplicates(new List<Contact>{
    new Contact(FirstName = 'Ferdinand', LastName = 'Sbfd Quillfeather', Email = 'someone.else@example.net'),
    new Contact(FirstName = 'Ferdinand', LastName = 'Sbfd Quillfeather', Email = 'someone.else@example.net', Phone = '415-555-1234')
}));
System.debug('same id twice and another ' + Datacloud.FindDuplicatesByIds.findDuplicatesByIds(new List<Id>{ stored[1].Id, stored[0].Id, stored[1].Id }).size());
show('order', Datacloud.FindDuplicatesByIds.findDuplicatesByIds(new List<Id>{ gone, stored[0].Id, gone }));

// Which fields a matched record carries, for one that has an account, a title, another phone and a mailing address.
Account acc = new Account(Name = 'Sbfd Account');
insert acc;
Database.insert(new Contact(FirstName = 'Hortensia', LastName = 'Sbfd Full', Email = 'hortensia.sbfd@example.com', Title = 'Curator', AccountId = acc.Id, MobilePhone = '303-555-0000', Department = 'Archive', MailingStreet = '12 Harbour Street', MailingCity = 'Odense', MailingPostalCode = '5000'), allow);
Database.insert(new Contact(LastName = 'Sbfd Bare'), allow);
for (Datacloud.FindDuplicatesResult r : Datacloud.FindDuplicates.findDuplicates(new List<Contact>{ new Contact(FirstName = 'Hortensia', LastName = 'Sbfd Full', Email = 'hortensia.sbfd@example.com') })) {
    for (Datacloud.DuplicateResult d : r.getDuplicateResults()) {
        if (d.getDuplicateRule() != 'Standard_Contact_Duplicate_Rule') continue;
        for (Datacloud.MatchRecord mr : d.getMatchResults()[0].getMatchRecords()) {
            List<String> names = new List<String>(mr.getRecord().getPopulatedFieldsAsMap().keySet());
            names.sort();
            System.debug('full ' + mr.getMatchConfidence() + ' ' + names);
            for (String parent : new List<String>{ 'Account', 'Owner' }) {
                List<String> held = new List<String>(mr.getRecord().getSObject(parent).getPopulatedFieldsAsMap().keySet());
                held.sort();
                System.debug('full ' + parent + ' ' + held);
            }
            System.debug('full account name ' + mr.getRecord().getSObject('Account').get('Name') + ' owner is me ' + (mr.getRecord().getSObject('Owner').get('Name') == UserInfo.getName()));
        }
    }
}
List<Id> tooMany = new List<Id>();
for (Integer i = 1; i <= 51; i++) tooMany.add(Contact.SObjectType.getDescribe().getKeyPrefix() + String.valueOf(i).leftPad(12, '0'));
try { System.debug('fiftyone distinct ids ' + Datacloud.FindDuplicatesByIds.findDuplicatesByIds(tooMany).size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }

List<Contact> fifty = new List<Contact>();
for (Integer i = 0; i < 50; i++) fifty.add(new Contact(FirstName = 'test', LastName = 'Sbfd Many ' + i));
System.debug('fifty ' + Datacloud.FindDuplicates.findDuplicates(fifty).size());
fifty.add(new Contact(FirstName = 'test', LastName = 'Sbfd Many 50'));
try { System.debug('fiftyone ' + Datacloud.FindDuplicates.findDuplicates(fifty).size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
List<Id> ids = new List<Id>();
for (Integer i = 0; i < 51; i++) ids.add(stored[0].Id);
try { System.debug('fiftyone ids ' + Datacloud.FindDuplicatesByIds.findDuplicatesByIds(ids).size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
