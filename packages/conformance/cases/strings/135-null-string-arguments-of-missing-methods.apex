// A null String argument to the String methods Napex does not have yet.
String n = null;
try { System.debug('indexOfAny: [' + 'abc'.indexOfAny(n) + ']'); } catch (Exception e) { System.debug('indexOfAny: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOfAnyBut: [' + 'abc'.indexOfAnyBut(n) + ']'); } catch (Exception e) { System.debug('indexOfAnyBut: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOfDifference: [' + 'abc'.indexOfDifference(n) + ']'); } catch (Exception e) { System.debug('indexOfDifference: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('getLevenshteinDistance: [' + 'abc'.getLevenshteinDistance(n) + ']'); } catch (Exception e) { System.debug('getLevenshteinDistance: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('lastIndexOfIgnoreCase: [' + 'abc'.lastIndexOfIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('lastIndexOfIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('toLowerCase: [' + 'abc'.toLowerCase(n) + ']'); } catch (Exception e) { System.debug('toLowerCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('toUpperCase: [' + 'abc'.toUpperCase(n) + ']'); } catch (Exception e) { System.debug('toUpperCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('center: [' + 'abc'.center(7, n) + ']'); } catch (Exception e) { System.debug('center: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('getLevenshteinDistance threshold: [' + 'abc'.getLevenshteinDistance(n, 2) + ']'); } catch (Exception e) { System.debug('getLevenshteinDistance threshold: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOfIgnoreCase from: [' + 'abc'.indexOfIgnoreCase(n, 1) + ']'); } catch (Exception e) { System.debug('indexOfIgnoreCase from: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('lastIndexOfIgnoreCase from: [' + 'abc'.lastIndexOfIgnoreCase(n, 1) + ']'); } catch (Exception e) { System.debug('lastIndexOfIgnoreCase from: ' + e.getTypeName() + ': ' + e.getMessage()); }
