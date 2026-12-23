Savepoint sbSp = Database.setSavepoint();
List<String> out = new List<String>();
Sb_Child__c c = (Sb_Child__c) JSON.deserialize('{"Id":"001000000000001AAA","Name":"x"}', Sb_Child__c.class);
out.add('json foreign prefix ' + c.Id + ' type ' + c.Id.getSObjectType());
Sb_Child__c d = (Sb_Child__c) JSON.deserialize('{"Id":"001000000000001","Name":"x"}', Sb_Child__c.class);
out.add('json 15 char ' + d.Id);
Contact viaMap = (Contact) JSON.deserialize(JSON.serialize(new Map<String, Object>{ 'Id' => '001000000000001AAA', 'LastName' => 'L' }), Contact.class);
out.add('contact from map ' + viaMap.Id + ' ' + viaMap.LastName);
List<Contact> many = (List<Contact>) JSON.deserialize('[{"Id":"001000000000001AAA"},{"Id":"003000000000001AAA"}]', List<Contact>.class);
out.add('list ' + many[0].Id + ' ' + many[1].Id);
Contact lookup = (Contact) JSON.deserialize('{"AccountId":"003000000000001AAA"}', Contact.class);
out.add('lookup foreign prefix ' + lookup.AccountId);
try { Sb_Child__c e = new Sb_Child__c(); e.Id = '001000000000001AAA'; out.add('assign ok ' + e.Id); }
catch (Exception ex) { out.add('assign ' + ex.getTypeName() + ' ' + ex.getMessage()); }
try { Sb_Child__c e = new Sb_Child__c(); e.put('Id', '001000000000001AAA'); out.add('put ok ' + e.Id); }
catch (Exception ex) { out.add('put ' + ex.getTypeName() + ' ' + ex.getMessage()); }
try { Sb_Child__c f = (Sb_Child__c) JSON.deserialize('{"Id":"nonsense"}', Sb_Child__c.class); out.add('bad ' + f.Id); }
catch (Exception ex) { out.add('bad ' + ex.getTypeName() + ' ' + ex.getMessage()); }
try { update viaMap; out.add('update foreign ok'); }
catch (Exception ex) { out.add('update foreign ' + ex.getTypeName() + ' ' + ex.getMessage()); }
for (String s : out) System.debug(s);
Database.rollback(sbSp);
