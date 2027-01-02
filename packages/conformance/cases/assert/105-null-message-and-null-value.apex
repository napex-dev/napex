// A null value and a null message given to Assert.isInstanceOfType.
Type n = null;
try { Assert.isInstanceOfType(null, String.class, null); System.debug('isInstanceOfType null value ok'); } catch (Exception e) { System.debug('isInstanceOfType null value ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
// next transaction
Type n = null;
try { Assert.isInstanceOfType(null, n, null); System.debug('isInstanceOfType null value and type ok'); } catch (Exception e) { System.debug('isInstanceOfType null value and type ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
// next transaction
Type n = null;
try { Assert.isInstanceOfType(null, Account.class, null); System.debug('isInstanceOfType null value, other class ok'); } catch (Exception e) { System.debug('isInstanceOfType null value, other class ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
