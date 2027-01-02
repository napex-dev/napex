// A null message caught: which of its errors Apex can catch, and whether it is looked at before a null condition, Type or value.
Boolean c = null;
Type n = null;
try { System.assertEquals(1, 2, null); System.debug('equals ok'); } catch (Exception e) { System.debug('equals ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
try { Assert.isTrue(true, null); System.debug('isTrue ok'); } catch (Exception e) { System.debug('isTrue ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
try { System.assert(c, null); System.debug('assert null condition ok'); } catch (Exception e) { System.debug('assert null condition ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
try { Assert.isTrue(c, null); System.debug('isTrue null condition ok'); } catch (Exception e) { System.debug('isTrue null condition ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
try { Assert.isFalse(c, null); System.debug('isFalse null condition ok'); } catch (Exception e) { System.debug('isFalse null condition ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
// next transaction
Boolean c = null;
Type n = null;
try { Assert.isInstanceOfType(1, Integer.class, null); System.debug('isInstanceOfType ok'); } catch (Exception e) { System.debug('isInstanceOfType ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
// next transaction
Boolean c = null;
Type n = null;
try { Assert.isNotInstanceOfType(1, String.class, null); System.debug('isNotInstanceOfType ok'); } catch (Exception e) { System.debug('isNotInstanceOfType ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
// next transaction
Boolean c = null;
Type n = null;
try { Assert.isInstanceOfType(1, n, null); System.debug('isInstanceOfType null type ok'); } catch (Exception e) { System.debug('isInstanceOfType null type ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
// next transaction
Boolean c = null;
Type n = null;
try { Assert.isNotInstanceOfType(1, n, null); System.debug('isNotInstanceOfType null type ok'); } catch (Exception e) { System.debug('isNotInstanceOfType null type ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
// next transaction
Boolean c = null;
Type n = null;
try { Assert.isNotInstanceOfType(null, String.class, null); System.debug('isNotInstanceOfType null value ok'); } catch (Exception e) { System.debug('isNotInstanceOfType null value ' + e.getTypeName() + ' ' + e.getMessage().substringBefore(':')); }
