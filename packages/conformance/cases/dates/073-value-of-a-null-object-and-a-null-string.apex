// Date.valueOf and Datetime.valueOf of null, as an Object and as a String.
Object o = null;
String s = null;
Map<String, Object> m = new Map<String, Object>();
try { System.debug(Date.valueOf(o)); } catch (Exception e) { System.debug('1 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Date.valueOf(m.get('x'))); } catch (Exception e) { System.debug('2 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Date.valueOf(s)); } catch (Exception e) { System.debug('3 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Date.valueOf((String) m.get('x'))); } catch (Exception e) { System.debug('4 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Datetime.valueOf(o)); } catch (Exception e) { System.debug('5 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Datetime.valueOf(s)); } catch (Exception e) { System.debug('6 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Datetime.valueOfGmt(s)); } catch (Exception e) { System.debug('7 ' + e.getTypeName() + ': ' + e.getMessage()); }
SObject c = new Contact();
String field = 'Birthdate';
try { System.debug(Date.valueOf(c.get(field))); } catch (Exception e) { System.debug('8 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Date.valueOf(new Contact().get('Birthdate'))); } catch (Exception e) { System.debug('9 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Datetime.valueOf(c.get('CreatedDate'))); } catch (Exception e) { System.debug('10 ' + e.getTypeName() + ': ' + e.getMessage()); }
