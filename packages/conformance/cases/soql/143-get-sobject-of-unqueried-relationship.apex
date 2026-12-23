// A relationship the query did not select: getSObject and the property throw, as a field does; on a record built in Apex it reads null; a selected one with no parent reads null.
List<String> out = new List<String>();
insert new Account(Name = 'gs1');
Account a = [SELECT Id, Name FROM Account WHERE Name = 'gs1'];
try { out.add('getSObject ' + a.getSObject('Owner')); } catch (Exception e) { out.add('getSObject ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('property ' + a.Owner); } catch (Exception e) { out.add('property ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('token ' + a.getSObject(Account.OwnerId)); } catch (Exception e) { out.add('token ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('deep ' + a.getSObject('Owner').get('Name')); } catch (Exception e) { out.add('deep ' + e.getTypeName() + ' ' + e.getMessage()); }
Account built = new Account(Name = 'built');
out.add('built ' + built.getSObject('Owner'));
Account selected = [SELECT Id, Parent.Name FROM Account WHERE Name = 'gs1'];
out.add('selected without parent ' + selected.getSObject('Parent'));
out.add('selected property ' + selected.Parent);
Account owned = [SELECT Id, Owner.Name FROM Account WHERE Name = 'gs1'];
out.add('owner selected ' + (owned.getSObject('Owner') != null) + ' ' + owned.getSObject('Owner').isSet('Name') + ' ' + owned.getSObject('Owner').isSet('Email'));
for (String s : out) System.debug(s);
