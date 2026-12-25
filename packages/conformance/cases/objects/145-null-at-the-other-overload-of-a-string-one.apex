// A null of the other overload's type, at platform methods that also have a String overload.
Schema.SObjectField f = null;
Account a = new Account();
try { System.debug(a.isSet(f)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(a.getSObject(f)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { a.put(f, 1); System.debug('put'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { a.putSObject(f, a); System.debug('put'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { a.addError(f, 'no'); System.debug('added'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(a.hasErrors());
for (Database.Error e : a.getErrors()) { System.debug(e.getMessage() + ' ' + e.getFields()); }
Exception x = null;
try { a.addError(x); System.debug('added'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.Url u = null;
try { System.debug(DomainParser.parse(u)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Set<String> keys = null;
try { System.debug(Cache.Org.contains(keys)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Cache.Org.get(keys)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { a.addError(x, true); System.debug('added'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Cache.Session.contains(keys)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
