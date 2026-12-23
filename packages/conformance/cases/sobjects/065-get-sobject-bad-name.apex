Contact c = new Contact(LastName = 'child');
try { c.getSObject('Nope'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.getSObject('Name'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.getSObject((String) null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.getSObject(''); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.getSObject('AccountId'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
