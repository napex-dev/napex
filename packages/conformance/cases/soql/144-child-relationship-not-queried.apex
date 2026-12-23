// A child relationship the query did not select: getSObjects and the property on a queried record, and on a record built in Apex; one selected with no children.
List<String> out = new List<String>();
insert new Account(Name = 'cr1');
Account a = [SELECT Id, Name FROM Account WHERE Name = 'cr1'];
try { out.add('getSObjects ' + a.getSObjects('Opportunities')); } catch (Exception e) { out.add('getSObjects ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('property ' + a.Opportunities); } catch (Exception e) { out.add('property ' + e.getTypeName() + ' ' + e.getMessage()); }
Account built = new Account(Name = 'built');
out.add('built getSObjects ' + built.getSObjects('Opportunities'));
out.add('built property ' + built.Opportunities);
Account withKids = [SELECT Id, (SELECT Id FROM Opportunities) FROM Account WHERE Name = 'cr1'];
out.add('selected none ' + withKids.getSObjects('Opportunities'));
out.add('selected none property ' + withKids.Opportunities);
try { out.add('other child ' + withKids.getSObjects('Contacts')); } catch (Exception e) { out.add('other child ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('not a relationship ' + a.getSObjects('Nope')); } catch (Exception e) { out.add('not a relationship ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
