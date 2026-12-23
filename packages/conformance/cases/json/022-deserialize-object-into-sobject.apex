List<String> out = new List<String>();
String withAttrs = '{"attributes":{"type":"Account"},"Name":"Acme","Id":"001000000000001AAA"}';
String without = '{"Name":"Acme","NumberOfEmployees":5}';
try { Account a = (Account) JSON.deserialize(withAttrs, Account.class); out.add('attrs ' + a.Name + ' ' + a.Id + ' ' + a.getSObjectType()); } catch (Exception e) { out.add('attrs ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = (Account) JSON.deserialize(without, Account.class); out.add('plain ' + a.Name + ' ' + a.NumberOfEmployees + ' ' + a.Id); } catch (Exception e) { out.add('plain ' + e.getTypeName() + ' ' + e.getMessage()); }
try { SObject s = (SObject) JSON.deserialize(withAttrs, SObject.class); out.add('sobject attrs ' + s.getSObjectType() + ' ' + s.get('Name')); } catch (Exception e) { out.add('sobject attrs ' + e.getTypeName() + ' ' + e.getMessage()); }
try { SObject s = (SObject) JSON.deserialize(without, SObject.class); out.add('sobject plain ' + s.getSObjectType()); } catch (Exception e) { out.add('sobject plain ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Sb_Parent__c p = (Sb_Parent__c) JSON.deserialize('{"attributes":{"type":"Sb_Parent__c"},"Score__c":3}', Sb_Parent__c.class); out.add('custom attrs ' + p.Score__c); } catch (Exception e) { out.add('custom attrs ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Sb_Parent__c p = (Sb_Parent__c) JSON.deserialize('{"Score__c":3}', Sb_Parent__c.class); out.add('custom plain ' + p.Score__c); } catch (Exception e) { out.add('custom plain ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = (Account) JSON.deserialize('{"attributes":{"type":"Contact"},"Name":"X"}', Account.class); out.add('wrong attrs ' + a.getSObjectType()); } catch (Exception e) { out.add('wrong attrs ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Account a = (Account) JSON.deserialize('{"Nope":1}', Account.class); out.add('unknown field ' + a); } catch (Exception e) { out.add('unknown field ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Account> l = (List<Account>) JSON.deserialize('[{"attributes":{"type":"Account"},"Name":"A"},{"Name":"B"}]', List<Account>.class); out.add('list ' + l.size() + ' ' + l[1].Name); } catch (Exception e) { out.add('list ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Contact c = (Contact) JSON.deserialize('{"LastName":"L","Account":{"attributes":{"type":"Account"},"Name":"Rel"}}', Contact.class); out.add('parent ' + c.Account.Name); } catch (Exception e) { out.add('parent ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
