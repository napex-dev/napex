Contact c = new Contact(LastName = 'child');
try { c.putSObject('Account', new Contact()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject('Account', new Opportunity()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
