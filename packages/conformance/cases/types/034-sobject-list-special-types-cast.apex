// A List<SObject> filled with a platform event, ContentVersion, EmailMessage and a custom object, then sub-listed and cast.
List<String> out = new List<String>();

List<SObject> events = new List<SObject>();
events.add(new Sb_Event__e(Count__c = 1));
try { List<Sb_Event__e> r = (List<Sb_Event__e>) events; out.add('event ok ' + r.size()); } catch (Exception e) { out.add('event ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> eventsAll = new List<SObject>();
eventsAll.addAll(new List<Sb_Event__e>{ new Sb_Event__e(Count__c = 1), new Sb_Event__e(Count__c = 2) });
try { List<Sb_Event__e> r = (List<Sb_Event__e>) eventsAll; out.add('event addAll ok ' + r.size()); } catch (Exception e) { out.add('event addAll ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> published = new List<SObject>();
Sb_Event__e ev = new Sb_Event__e(Count__c = 3);
Database.SaveResult sr = EventBus.publish(ev);
published.add(ev);
try { List<Sb_Event__e> r = (List<Sb_Event__e>) published; out.add('event after publish ok ' + r.size()); } catch (Exception e) { out.add('event after publish ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> versions = new List<SObject>();
versions.add(new ContentVersion(Title = 'lt-034', PathOnClient = 'lt-034.txt', VersionData = Blob.valueOf('x')));
try { List<ContentVersion> r = (List<ContentVersion>) versions; out.add('ContentVersion ok ' + r.size()); } catch (Exception e) { out.add('ContentVersion ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> versionsInserted = new List<SObject>();
ContentVersion cv = new ContentVersion(Title = 'lt-034', PathOnClient = 'lt-034.txt', VersionData = Blob.valueOf('x'));
insert cv;
versionsInserted.add(cv);
try { List<ContentVersion> r = (List<ContentVersion>) versionsInserted; out.add('ContentVersion inserted ok ' + r.size()); } catch (Exception e) { out.add('ContentVersion inserted ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> mails = new List<SObject>();
mails.add(new EmailMessage(Subject = 'lt-034'));
try { List<EmailMessage> r = (List<EmailMessage>) mails; out.add('EmailMessage ok ' + r.size()); } catch (Exception e) { out.add('EmailMessage ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> parents = new List<SObject>();
Sb_Parent__c p = new Sb_Parent__c(Score__c = 1);
insert p;
parents.add(p);
try { List<Sb_Parent__c> r = (List<Sb_Parent__c>) parents; out.add('custom inserted ok ' + r.size()); } catch (Exception e) { out.add('custom inserted ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> reread = new List<SObject>();
reread.add([SELECT Id, Score__c FROM Sb_Parent__c WHERE Id = :p.Id]);
try { List<Sb_Parent__c> r = (List<Sb_Parent__c>) reread; out.add('custom queried single ok ' + r.size()); } catch (Exception e) { out.add('custom queried single ' + e.getTypeName() + ': ' + e.getMessage()); }

delete p;
delete [SELECT Id FROM ContentDocument WHERE Id IN (SELECT ContentDocumentId FROM ContentVersion WHERE Id = :cv.Id)];
for (String s : out) System.debug(s);
