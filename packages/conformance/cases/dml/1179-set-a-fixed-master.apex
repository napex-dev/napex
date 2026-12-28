// When a field only an insert may set (Sb_Child__c.Parent__c, not reparentable) may be assigned: clones, records whose Id was removed, deserialized ones, and trigger records, then what the update answers.
Sb_Parent__c one = new Sb_Parent__c(Name = 'md one');
Sb_Parent__c two = new Sb_Parent__c(Name = 'md two');
insert new List<Sb_Parent__c>{ one, two };
Sb_Child__c kid = new Sb_Child__c(Parent__c = one.Id);
insert kid;
String q = 'SELECT Id, Parent__c, Kind__c FROM Sb_Child__c WHERE Id = \'' + kid.Id + '\'';

try { Sb_Child__c c = kid.clone(); c.Parent__c = two.Id; System.debug('1 clone of inserted ok'); } catch (Exception e) { System.debug('1 ' + e.getMessage()); }
try { Sb_Child__c c = kid.clone(true); c.Parent__c = two.Id; System.debug('2 clone keeping Id of inserted ok'); } catch (Exception e) { System.debug('2 ' + e.getMessage()); }
try { Sb_Child__c c = ((Sb_Child__c) Database.query(q)).clone(); c.Parent__c = two.Id; System.debug('3 clone of queried ok'); } catch (Exception e) { System.debug('3 ' + e.getMessage()); }
try { SObject c = Database.query(q).get(0).clone(false, true, false, false); c.put('Parent__c', two.Id); System.debug('4 put on clone of queried ok'); } catch (Exception e) { System.debug('4 ' + e.getMessage()); }
try { Sb_Child__c c = ((Sb_Child__c) Database.query(q)).clone(true); c.Parent__c = two.Id; System.debug('5 clone keeping Id of queried ok'); } catch (Exception e) { System.debug('5 ' + e.getMessage()); }
try { List<Sb_Child__c> cs = [SELECT Parent__c FROM Sb_Child__c WHERE Id = :kid.Id].deepClone(); cs[0].Parent__c = two.Id; System.debug('6 deepClone of queried ok'); } catch (Exception e) { System.debug('6 ' + e.getMessage()); }
try { Sb_Child__c c = [SELECT Parent__c FROM Sb_Child__c WHERE Id = :kid.Id]; c.Id = null; c.Parent__c = two.Id; System.debug('7 queried with Id removed ok'); } catch (Exception e) { System.debug('7 ' + e.getMessage()); }
try { SObject c = Database.query(q); c.put('Id', null); c.put('Parent__c', two.Id); System.debug('8 put on queried with Id removed ok'); } catch (Exception e) { System.debug('8 ' + e.getMessage()); }
try { Sb_Child__c c = kid.clone(true); c.Id = null; c.Parent__c = two.Id; System.debug('9 Id removed from unqueried ok'); } catch (Exception e) { System.debug('9 ' + e.getMessage()); }
try { Sb_Child__c c = ((Sb_Child__c) Database.query(q)).clone(); c.Id = kid.Id; c.Parent__c = two.Id; System.debug('10 clone given an Id ok'); } catch (Exception e) { System.debug('10 ' + e.getMessage()); }
try { Sb_Child__c c = (Sb_Child__c) JSON.deserialize(JSON.serialize(Database.query(q).get(0)), Sb_Child__c.class); c.Parent__c = two.Id; System.debug('11 deserialized with Id ok'); } catch (Exception e) { System.debug('11 ' + e.getMessage()); }
try { Sb_Child__c c = (Sb_Child__c) JSON.deserialize('{"Parent__c":"' + one.Id + '"}', Sb_Child__c.class); c.Parent__c = two.Id; System.debug('12 deserialized without Id ok'); } catch (Exception e) { System.debug('12 ' + e.getMessage()); }
try { Sb_Child__c c = (Sb_Child__c) Sb_Child__c.SObjectType.newSObject(kid.Id); c.Parent__c = two.Id; System.debug('13 newSObject with Id ok'); } catch (Exception e) { System.debug('13 ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
Sb_Child__c undone = new Sb_Child__c(Parent__c = one.Id);
insert undone;
Database.rollback(sp);
try { undone.Parent__c = two.Id; System.debug('14 rolled back insert ok, Id ' + (undone.Id != null)); } catch (Exception e) { System.debug('14 ' + e.getMessage()); }
Attachment file = new Attachment(ParentId = one.Id);
try { Attachment c = new Attachment(Id = '00P000000000001AAA'); c.Id = null; c.ParentId = two.Id; file = c.clone(); file.ParentId = one.Id; System.debug('15 standard field on a clone ok'); } catch (Exception e) { System.debug('15 ' + e.getMessage()); }

Sb_Child__c copy = ((Sb_Child__c) Database.query(q)).clone();
try { copy.Parent__c = two.Id; insert copy; System.debug('16 inserted clone under two ' + ([SELECT Parent__c FROM Sb_Child__c WHERE Id = :copy.Id].Parent__c == two.Id) + ', original under one ' + ([SELECT Parent__c FROM Sb_Child__c WHERE Id = :kid.Id].Parent__c == one.Id)); } catch (Exception e) { System.debug('16 ' + e.getMessage()); }

Sb_Child__c born = new Sb_Child__c(Parent__c = one.Id, Kind__c = 'md-insert');
insert born;
System.debug('17 before insert moved it ' + ([SELECT Parent__c FROM Sb_Child__c WHERE Id = :born.Id].Parent__c == two.Id));
try { born.Parent__c = one.Id; System.debug('18 after insert with trigger ok'); } catch (Exception e) { System.debug('18 ' + e.getMessage()); }

for (String kind : new List<String>{ 'md-try', 'md-dot', 'md-put' }) {
    Database.SaveResult r = Database.update(new Sb_Child__c(Id = born.Id, Kind__c = kind), false);
    System.debug(kind + ' ' + r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
    System.debug(kind + ' under two ' + ([SELECT Parent__c FROM Sb_Child__c WHERE Id = :born.Id].Parent__c == two.Id));
}
