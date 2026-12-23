// DML on a record that already carries an error: one added outside a trigger, and one a failed save's trigger left (Dml_StopTrg refuses Mode__c 'trig').
Account a = new Account(Name = 'err');
a.addError('boom');
try { insert a; System.debug('inserted'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug('after ' + a.hasErrors() + ' ' + a.getErrors().size() + ' id ' + (a.Id != null));
Account good = new Account(Name = 'fine');
Database.SaveResult[] results = Database.insert(new List<Account>{ a, good }, false);
for (Database.SaveResult r : results) System.debug(r.isSuccess() + ' ' + (r.isSuccess() ? '' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage() + ' ' + r.getErrors()[0].getFields()));
System.debug('after partial ' + a.hasErrors() + ' ' + a.getErrors().size());

good.addError('later');
try { update good; System.debug('updated'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>')); }
try { delete good; System.debug('deleted with errors, errors ' + good.hasErrors()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>')); }

Sb_Stop__c s = new Sb_Stop__c(Name = 'again', Mode__c = 'trig');
try { insert s; } catch (Exception e) { System.debug(e.getMessage()); }
System.debug('refused ' + s.hasErrors() + ' ' + s.getErrors().size());
s.Mode__c = 'ok';
try { insert s; System.debug('second insert ok, errors ' + s.hasErrors()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
if (s.Id == null) s = new Sb_Stop__c(Name = 'again', Mode__c = 'ok');
upsert s;
s.Mode__c = 'trig';
try { update s; } catch (Exception e) { System.debug(e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>')); }
System.debug('refused update ' + s.hasErrors() + ' ' + s.getErrors().size());
s.Mode__c = 'ok';
try { update s; System.debug('second update ok, errors ' + s.hasErrors() + ' ' + s.getErrors().size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>')); }
