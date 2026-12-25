// A null of a type that is no String takes the other overload of a name that has a String one.
System.Location l = null;
try { System.debug(Integer.valueOf(l)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Double.valueOf(l)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Boolean.valueOf(l)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(String.valueOf(l) == null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Date.valueOf(l)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Datetime.valueOf(l)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Schema.SObjectField f = null;
try { System.debug(new Account().get(f)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
