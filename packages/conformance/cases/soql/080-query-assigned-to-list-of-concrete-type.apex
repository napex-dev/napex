List<String> out = new List<String>();
Sb_Parent__c p = new Sb_Parent__c(Score__c = 7);
insert p;
insert new Sb_Child__c(Parent__c = p.Id);
EmailMessage em = new EmailMessage(Subject = 'Hi', TextBody = 'Body', Incoming = true);
insert em;
String subj = 'Hi';
Id pid = p.Id;
Map<String, Object> binds = new Map<String, Object>{ 'pid' => pid, 'subj' => subj };
try { List<Sb_Parent__c> r = [SELECT Id, Score__c FROM Sb_Parent__c]; out.add('inline custom ' + r.size()); } catch (Exception e) { out.add('inline custom ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Parent__c> r = [SELECT Id FROM Sb_Parent__c WHERE Id = :pid]; out.add('inline custom bind ' + r.size()); } catch (Exception e) { out.add('inline custom bind ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Parent__c> r = Database.query('SELECT Id, Score__c FROM Sb_Parent__c'); out.add('dynamic custom ' + r.size()); } catch (Exception e) { out.add('dynamic custom ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Parent__c> r = Database.query('SELECT Id FROM Sb_Parent__c WHERE Id = :pid'); out.add('dynamic custom bind ' + r.size()); } catch (Exception e) { out.add('dynamic custom bind ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Parent__c> r = Database.queryWithBinds('SELECT Id FROM Sb_Parent__c WHERE Id = :pid', binds, AccessLevel.USER_MODE); out.add('binds custom ' + r.size()); } catch (Exception e) { out.add('binds custom ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Parent__c> r = Database.query('SELECT Id FROM Sb_Parent__c WHERE Id = :pid', AccessLevel.USER_MODE); out.add('dynamic level custom ' + r.size()); } catch (Exception e) { out.add('dynamic level custom ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Parent__c> r = Database.query('SELECT Id FROM Sb_Parent__c WHERE Id = null'); out.add('empty custom ' + r.size()); } catch (Exception e) { out.add('empty custom ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Child__c> r = [SELECT Id, (SELECT Id FROM Children__r) FROM Sb_Parent__c][0].Children__r; out.add('child list ' + r.size()); } catch (Exception e) { out.add('child list ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Sb_Child__c> r = Database.query('SELECT Id, (SELECT Id FROM Children__r) FROM Sb_Parent__c')[0].getSObjects('Children__r'); out.add('child getSObjects ' + r.size()); } catch (Exception e) { out.add('child getSObjects ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<EmailMessage> r = [SELECT Id, Subject FROM EmailMessage]; out.add('inline email ' + r.size()); } catch (Exception e) { out.add('inline email ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<EmailMessage> r = [SELECT Id FROM EmailMessage WHERE Subject = :subj]; out.add('inline email bind ' + r.size()); } catch (Exception e) { out.add('inline email bind ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<EmailMessage> r = Database.query('SELECT Id, Subject FROM EmailMessage'); out.add('dynamic email ' + r.size()); } catch (Exception e) { out.add('dynamic email ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<EmailMessage> r = Database.queryWithBinds('SELECT Id FROM EmailMessage WHERE Subject = :subj', binds, AccessLevel.USER_MODE); out.add('binds email ' + r.size()); } catch (Exception e) { out.add('binds email ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<EmailMessage> r = new List<EmailMessage>(); r.addAll([SELECT Id FROM EmailMessage]); out.add('addAll email ' + r.size()); } catch (Exception e) { out.add('addAll email ' + e.getTypeName() + ' ' + e.getMessage()); }
try { for (EmailMessage m : [SELECT Id FROM EmailMessage]) { out.add('loop email ' + (m.Id != null)); } } catch (Exception e) { out.add('loop email ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Contact> wrong = Database.query('SELECT Id FROM Sb_Parent__c'); out.add('wrong type ok'); } catch (Exception e) { out.add('wrong type ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
