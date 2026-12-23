Account a = new Account(Name = 'p');
Contact c = new Contact(LastName = 'x');
try { System.debug(c.putSObject(Contact.AccountId, a)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(c.getSObject(Contact.AccountId) === a); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(c.getSObject(Contact.LastName)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject(Contact.LastName, a); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject(Contact.AccountId, new Contact()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject('Account', (SObject) null); System.debug('null ok ' + c.getSObject('Account')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Account noparent = new Account(); System.debug(noparent.getSObject('Parent')); noparent.putSObject('Parent', a); System.debug(noparent.getSObject('Parent') === a); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Sb_Child__c ch = new Sb_Child__c(); ch.putSObject('Sb_Parent__r', new Sb_Parent__c()); System.debug(ch.getSObject('sb_parent__r') != null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
