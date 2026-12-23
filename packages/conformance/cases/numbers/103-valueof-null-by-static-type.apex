// Integer.valueOf of a null that is not a String: which static types give null and which throw.
Decimal d = null;
Double db = null;
Long l = null;
Integer i = null;
Object o = null;
String s = null;
try { System.debug('Integer.valueOf(Decimal) ' + Integer.valueOf(d)); } catch (Exception e) { System.debug('Integer.valueOf(Decimal): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('Integer.valueOf(Double) ' + Integer.valueOf(db)); } catch (Exception e) { System.debug('Integer.valueOf(Double): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('Integer.valueOf(Long) ' + Integer.valueOf(l)); } catch (Exception e) { System.debug('Integer.valueOf(Long): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('Integer.valueOf(Integer) ' + Integer.valueOf(i)); } catch (Exception e) { System.debug('Integer.valueOf(Integer): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('Integer.valueOf(Object) ' + Integer.valueOf(o)); } catch (Exception e) { System.debug('Integer.valueOf(Object): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('Integer.valueOf(String) ' + Integer.valueOf(s)); } catch (Exception e) { System.debug('Integer.valueOf(String): ' + e.getTypeName() + ': ' + e.getMessage()); }
Account a = new Account();
try { System.debug('Integer.valueOf(NumberOfEmployees) ' + Integer.valueOf(a.NumberOfEmployees)); } catch (Exception e) { System.debug('Integer.valueOf(field): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('Integer.valueOf(AnnualRevenue) ' + Integer.valueOf(a.AnnualRevenue)); } catch (Exception e) { System.debug('Integer.valueOf(currency field): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('Integer.valueOf(ternary) ' + Integer.valueOf(true ? a.AnnualRevenue : a.AnnualRevenue)); } catch (Exception e) { System.debug('Integer.valueOf(ternary): ' + e.getTypeName() + ': ' + e.getMessage()); }
