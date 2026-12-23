// A List<SObject> filled from SObjectType.newSObject, then cast.
List<String> out = new List<String>();
List<SObject> viaDescribe = new List<SObject>();
viaDescribe.add(Account.SObjectType.newSObject());
try { List<Account> r = (List<Account>) viaDescribe; out.add('added from newSObject ok ' + r.size()); } catch (Exception e) { out.add('added from newSObject ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> viaDescribeId = new List<SObject>{ Account.SObjectType.newSObject('001000000000001AAA') };
try { List<Account> r = (List<Account>) viaDescribeId; out.add('literal of newSObject(Id) ok ' + r.size()); } catch (Exception e) { out.add('literal of newSObject(Id) ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
