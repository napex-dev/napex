// merge: duplicates are deleted into the bin with MasterRecordId, their children move to the master; results, errors, the statement and the Database overloads.
List<String> out = new List<String>();
Account m = new Account(Name = 'm1', Phone = '111');
Account d1 = new Account(Name = 'd1', Phone = '222', Website = 'w1');
Account d2 = new Account(Name = 'd2');
insert new List<Account>{ m, d1, d2 };
Contact c1 = new Contact(LastName = 'k1', AccountId = d1.Id);
Contact c2 = new Contact(LastName = 'k2', AccountId = d2.Id);
insert new List<Contact>{ c1, c2 };
Integer dm0 = Limits.getDmlStatements();
Integer mg0 = Limits.getDmlRows();
List<Database.MergeResult> rs = Database.merge(m, new List<SObject>{ d1, d2 }, true, AccessLevel.USER_MODE);
out.add('results ' + rs.size() + ' ' + rs[0].isSuccess() + ' ' + (rs[0].getId() == m.Id) + ' merged ' + (rs[0].getMergedRecordIds() == null ? 'null' : String.valueOf(rs[0].getMergedRecordIds().size())) + ' related ' + (rs[0].getUpdatedRelatedIds() == null ? 'null' : String.valueOf(rs[0].getUpdatedRelatedIds().size())) + ' errors ' + (rs[0].getErrors() == null ? 'null' : String.valueOf(rs[0].getErrors().size())));
out.add('merged are the duplicates ' + new Set<String>(rs[0].getMergedRecordIds()).containsAll(new List<String>{ d1.Id, d2.Id }));
out.add('updated related are the contacts ' + new Set<String>(rs[0].getUpdatedRelatedIds()).containsAll(new List<String>{ c1.Id, c2.Id }));
out.add('dml ' + (Limits.getDmlStatements() - dm0));
out.add('rows ' + (Limits.getDmlRows() - mg0));
out.add('contacts ' + [SELECT COUNT() FROM Contact WHERE AccountId = :m.Id]);
out.add('master ' + [SELECT Name, Phone, Website FROM Account WHERE Id = :m.Id]);
out.add('live accounts ' + [SELECT COUNT() FROM Account WHERE Id IN :new List<Id>{ d1.Id, d2.Id }]);
for (Account a : [SELECT Name, IsDeleted, MasterRecordId FROM Account WHERE Id IN :new List<Id>{ d1.Id, d2.Id } ORDER BY Name ALL ROWS]) out.add('bin ' + a.Name + ' ' + a.IsDeleted + ' ' + (a.MasterRecordId == m.Id));
// The master record's own field values win; a field set on the master record in Apex is saved.
Account m2 = new Account(Name = 'm2');
Account d3 = new Account(Name = 'd3', Phone = '333');
insert new List<Account>{ m2, d3 };
m2.Phone = '999';
Database.merge(m2, d3);
out.add('set on master ' + [SELECT Phone FROM Account WHERE Id = :m2.Id].Phone);
// By Id, one duplicate.
Account m3 = new Account(Name = 'm3');
Account d4 = new Account(Name = 'd4');
insert new List<Account>{ m3, d4 };
Database.MergeResult byId = Database.merge(m3, d4.Id);
out.add('by id ' + byId.isSuccess() + ' ' + byId.getMergedRecordIds().size());
Account m4 = new Account(Name = 'm4');
Account d5 = new Account(Name = 'd5');
insert new List<Account>{ m4, d5 };
List<Database.MergeResult> byIds = Database.merge(m4, new List<Id>{ d5.Id }, false);
out.add('by ids ' + byIds.size() + ' ' + byIds[0].isSuccess());
// The statement.
Account m5 = new Account(Name = 'm5');
Account d6 = new Account(Name = 'd6');
insert new List<Account>{ m5, d6 };
merge m5 d6;
out.add('statement ' + [SELECT COUNT() FROM Account WHERE Id = :d6.Id]);
// Contacts and Leads merge too.
Contact km = new Contact(LastName = 'km');
Contact kd = new Contact(LastName = 'kd');
insert new List<Contact>{ km, kd };
out.add('contact ' + Database.merge(km, kd).isSuccess());
Lead lm = new Lead(LastName = 'lm', Company = 'x');
Lead ld = new Lead(LastName = 'ld', Company = 'x');
insert new List<Lead>{ lm, ld };
out.add('lead ' + Database.merge(lm, ld).isSuccess());
// Refusals.
Account lone = new Account(Name = 'lone');
Account other = new Account(Name = 'other');
insert new List<Account>{ lone, other };
try { Database.merge(lone, lone); out.add('self ok'); } catch (Exception e) { out.add('self ' + e.getTypeName() + ' ' + e.getMessage()); }
Database.MergeResult self = Database.merge(lone, new List<SObject>{ lone }, false)[0];
out.add('self not all or none ' + self.isSuccess() + (self.isSuccess() ? '' : ' ' + self.getErrors()[0].getStatusCode() + ' ' + self.getErrors()[0].getMessage()));
Account unsaved = new Account(Name = 'unsaved');
try { Database.merge(unsaved, other); out.add('unsaved master ok'); } catch (Exception e) { out.add('unsaved master ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.merge(lone, unsaved); out.add('unsaved duplicate ok'); } catch (Exception e) { out.add('unsaved duplicate ' + e.getTypeName() + ' ' + e.getMessage()); }
Account t1 = new Account(Name = 't1');
Account t2 = new Account(Name = 't2');
Account t3 = new Account(Name = 't3');
Account t4 = new Account(Name = 't4');
insert new List<Account>{ t1, t2, t3, t4 };
try { Database.merge(t1, new List<SObject>{ t2, t3, t4 }); out.add('three duplicates ok'); } catch (Exception e) { out.add('three duplicates ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.merge(t1, (SObject) null); out.add('null duplicate ok'); } catch (Exception e) { out.add('null duplicate ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.merge(t1, new Contact(LastName = 'x')); out.add('other type ok'); } catch (Exception e) { out.add('other type ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.merge(null, t2); out.add('null master ok'); } catch (Exception e) { out.add('null master ' + e.getTypeName() + ' ' + e.getMessage()); }
Database.MergeResult gone = Database.merge(t1, new List<SObject>{ d1 }, false)[0];
out.add('deleted duplicate ' + gone.isSuccess() + (gone.isSuccess() ? '' : ' ' + gone.getErrors()[0].getStatusCode() + ' ' + gone.getErrors()[0].getMessage()));
for (String s : out) System.debug(s);
