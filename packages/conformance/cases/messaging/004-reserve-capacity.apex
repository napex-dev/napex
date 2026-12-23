try { Messaging.reserveSingleEmailCapacity(0); System.debug('B ok'); } catch (Exception e) { System.debug('B ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Messaging.reserveSingleEmailCapacity(-1); System.debug('C ok'); } catch (Exception e) { System.debug('C ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Messaging.reserveSingleEmailCapacity(null); System.debug('D ok'); } catch (Exception e) { System.debug('D ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Messaging.reserveSingleEmailCapacity(5000000); System.debug('E ok'); } catch (Exception e) { System.debug('E ' + e.getTypeName() + ' ' + e.getMessage()); }
