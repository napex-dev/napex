Contact c = new Contact(LastName = 'child');
try { c.putSObject('Nope', new Account()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject('Name', new Account()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject('AccountId', new Account()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject((String) null, new Account()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.putSObject('', new Account()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
