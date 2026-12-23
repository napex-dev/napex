Long ms = 1700000000123L;
Datetime viaLong = Datetime.valueOf(ms);
System.debug('getTime ' + viaLong.getTime());
System.debug('gmt ' + viaLong.formatGmt('yyyy-MM-dd HH:mm:ss.SSS'));
System.debug('equals newInstance ' + (viaLong == Datetime.newInstance(ms)));
System.debug('zero ' + Datetime.valueOf(0L).formatGmt('yyyy-MM-dd HH:mm:ss'));
System.debug('negative ' + Datetime.valueOf(-1000L).formatGmt('yyyy-MM-dd HH:mm:ss'));
Object boxed = ms;
try { System.debug('object ' + Datetime.valueOf(boxed).getTime()); } catch (Exception e) { System.debug('object ' + e.getTypeName() + ' ' + e.getMessage()); }
try { System.debug('integer ' + Datetime.valueOf(5).getTime()); } catch (Exception e) { System.debug('integer ' + e.getTypeName() + ' ' + e.getMessage()); }
