// Writing the master of a detail whose master-detail field is not reparentable (Sb_Child__c.Parent__c): in memory on records with and without an Id, and by DML.
Sb_Parent__c one = new Sb_Parent__c(Name = 'Sb npsp one');
Sb_Parent__c two = new Sb_Parent__c(Name = 'Sb npsp two');
insert new List<Sb_Parent__c>{ one, two };
Sb_Child__c kid = new Sb_Child__c(Parent__c = one.Id);
Sb_Child__c other = new Sb_Child__c(Parent__c = one.Id);
insert new List<Sb_Child__c>{ kid, other };
System.debug('describe updateable ' + Sb_Child__c.Parent__c.getDescribe().isUpdateable() + ' createable ' + Sb_Child__c.Parent__c.getDescribe().isCreateable());

try { kid.Parent__c = two.Id; System.debug('1 dot on inserted ok'); } catch (Exception e) { System.debug('1 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { kid.Parent__c = one.Id; System.debug('2 same value ok'); } catch (Exception e) { System.debug('2 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { kid.put('Parent__c', two.Id); System.debug('3 put ok'); } catch (Exception e) { System.debug('3 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Sb_Child__c fresh = new Sb_Child__c(); fresh.Parent__c = one.Id; fresh.Parent__c = two.Id; System.debug('4 without an Id ok'); } catch (Exception e) { System.debug('4 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Sb_Child__c made = new Sb_Child__c(Id = kid.Id, Parent__c = two.Id); System.debug('5 constructor with Id ok'); } catch (Exception e) { System.debug('5 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Sb_Child__c idFirst = new Sb_Child__c(); idFirst.Id = kid.Id; idFirst.Parent__c = two.Id; System.debug('6 Id assigned first ok'); } catch (Exception e) { System.debug('6 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Sb_Child__c queried = [SELECT Id FROM Sb_Child__c WHERE Id = :kid.Id]; queried.Parent__c = two.Id; System.debug('7 queried ok'); } catch (Exception e) { System.debug('7 ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Sb_Child__c typed = new Sb_Child__c(Id = kid.Id); SObject generic = typed; generic.put(Sb_Child__c.Parent__c, two.Id); System.debug('8 put token ok'); } catch (Exception e) { System.debug('8 ' + e.getTypeName() + ' ' + e.getMessage()); }

Sb_Child__c built = new Sb_Child__c(Parent__c = two.Id);
built.Id = kid.Id;
Database.SaveResult r = Database.update(built, false);
System.debug('9 update ' + r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
System.debug('9 master moved ' + ([SELECT Parent__c FROM Sb_Child__c WHERE Id = :kid.Id].Parent__c == two.Id));
Sb_Child__c sameMaster = new Sb_Child__c(Parent__c = one.Id);
sameMaster.Id = other.Id;
Database.SaveResult s = Database.update(sameMaster, false);
System.debug('10 update to the same master ' + s.isSuccess() + (s.isSuccess() ? '' : ' ' + s.getErrors()[0].getStatusCode() + ' | ' + s.getErrors()[0].getMessage()));
Sb_Child__c emptied = new Sb_Child__c(Parent__c = null);
emptied.Id = other.Id;
Database.SaveResult n = Database.update(emptied, false);
System.debug('11 update to null ' + n.isSuccess() + (n.isSuccess() ? '' : ' ' + n.getErrors()[0].getStatusCode() + ' | ' + n.getErrors()[0].getMessage() + ' | ' + n.getErrors()[0].getFields()));
try { update built; System.debug('12 statement ok'); } catch (DmlException e) { System.debug('12 ' + e.getDmlType(0) + ' | ' + e.getMessage() + ' | ' + e.getDmlFieldNames(0)); }
