// SObject.addError(String fieldName, String message) on a record outside a save: the stored errors, the field name's case, an unknown field and nulls.
Account a = new Account(Name = 'x');
a.addError('Name', 'first');
a.addError('name', 'lower');
a.addError('Industry', 'second');
System.debug(a.getErrors().size());
for (Database.Error e : a.getErrors()) { System.debug(e.getMessage() + ' | ' + e.getFields() + ' | ' + e.getStatusCode()); }
Account b = new Account(Name = 'x');
try { b.addError('No_Such_Field__c', 'unknown'); System.debug('unknown ok ' + b.getErrors().size()); for (Database.Error e : b.getErrors()) { System.debug(e.getMessage() + ' | ' + e.getFields()); } }
catch (Exception e) { System.debug('unknown ' + e.getTypeName() + ': ' + e.getMessage()); }
Account c = new Account(Name = 'x');
try { c.addError((String) null, 'null field'); System.debug('null field ok ' + c.getErrors().size()); for (Database.Error e : c.getErrors()) { System.debug(e.getMessage() + ' | ' + e.getFields()); } }
catch (Exception e) { System.debug('null field ' + e.getTypeName() + ': ' + e.getMessage()); }
Account d = new Account(Name = 'x');
try { d.addError('Name', (String) null); System.debug('null message ok ' + d.getErrors().size()); }
catch (Exception e) { System.debug('null message ' + e.getTypeName() + ': ' + e.getMessage()); }
Account f = new Account(Name = 'x');
try { f.addError('Owner.Name', 'relationship'); System.debug('relationship ok ' + f.getErrors().size()); for (Database.Error e : f.getErrors()) { System.debug(e.getMessage() + ' | ' + e.getFields()); } }
catch (Exception e) { System.debug('relationship ' + e.getTypeName() + ': ' + e.getMessage()); }
