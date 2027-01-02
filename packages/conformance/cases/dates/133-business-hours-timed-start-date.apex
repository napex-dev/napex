// What Apex reads in RecurrenceStartDate of a recurring holiday with a start time.
Date start = [SELECT RecurrenceStartDate FROM Holiday WHERE Name = 'Sbh Timed'].RecurrenceStartDate;
Date plain = Date.newInstance(2061, 1, 3);
try { System.debug('value ' + start); } catch (Exception e) { System.debug('value ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('equals plain ' + (start == plain) + ' ' + (plain == start) + ' ' + start.equals(plain)); } catch (Exception e) { System.debug('equals ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('day ' + start.day()); } catch (Exception e) { System.debug('day ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('addDays ' + start.addDays(1)); } catch (Exception e) { System.debug('addDays ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('daysBetween ' + start.daysBetween(Date.newInstance(2061, 1, 5)) + ' ' + Date.newInstance(2061, 1, 1).daysBetween(start)); } catch (Exception e) { System.debug('daysBetween ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('json ' + JSON.serialize(start)); } catch (Exception e) { System.debug('json ' + e.getTypeName() + ': ' + e.getMessage()); }
