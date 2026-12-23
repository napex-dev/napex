// What each String method does with a null String argument.
String n = null;
try { System.debug('contains: [' + 'abc'.contains(n) + ']'); } catch (Exception e) { System.debug('contains: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('contains on empty: [' + ''.contains(n) + ']'); } catch (Exception e) { System.debug('contains on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsAny: [' + 'abc'.containsAny(n) + ']'); } catch (Exception e) { System.debug('containsAny: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsAny on empty: [' + ''.containsAny(n) + ']'); } catch (Exception e) { System.debug('containsAny on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsIgnoreCase: [' + 'abc'.containsIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('containsIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsIgnoreCase on empty: [' + ''.containsIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('containsIgnoreCase on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsNone: [' + 'abc'.containsNone(n) + ']'); } catch (Exception e) { System.debug('containsNone: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsNone on empty: [' + ''.containsNone(n) + ']'); } catch (Exception e) { System.debug('containsNone on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsOnly: [' + 'abc'.containsOnly(n) + ']'); } catch (Exception e) { System.debug('containsOnly: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('containsOnly on empty: [' + ''.containsOnly(n) + ']'); } catch (Exception e) { System.debug('containsOnly on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('countMatches: [' + 'abc'.countMatches(n) + ']'); } catch (Exception e) { System.debug('countMatches: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('countMatches on empty: [' + ''.countMatches(n) + ']'); } catch (Exception e) { System.debug('countMatches on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('difference: [' + 'abc'.difference(n) + ']'); } catch (Exception e) { System.debug('difference: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('difference on empty: [' + ''.difference(n) + ']'); } catch (Exception e) { System.debug('difference on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('endsWith: [' + 'abc'.endsWith(n) + ']'); } catch (Exception e) { System.debug('endsWith: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('endsWith on empty: [' + ''.endsWith(n) + ']'); } catch (Exception e) { System.debug('endsWith on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('endsWithIgnoreCase: [' + 'abc'.endsWithIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('endsWithIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('endsWithIgnoreCase on empty: [' + ''.endsWithIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('endsWithIgnoreCase on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('equals: [' + 'abc'.equals(n) + ']'); } catch (Exception e) { System.debug('equals: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('equals on empty: [' + ''.equals(n) + ']'); } catch (Exception e) { System.debug('equals on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('equalsIgnoreCase: [' + 'abc'.equalsIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('equalsIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('equalsIgnoreCase on empty: [' + ''.equalsIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('equalsIgnoreCase on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('compareTo: [' + 'abc'.compareTo(n) + ']'); } catch (Exception e) { System.debug('compareTo: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('compareTo on empty: [' + ''.compareTo(n) + ']'); } catch (Exception e) { System.debug('compareTo on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOf: [' + 'abc'.indexOf(n) + ']'); } catch (Exception e) { System.debug('indexOf: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOf on empty: [' + ''.indexOf(n) + ']'); } catch (Exception e) { System.debug('indexOf on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOfIgnoreCase: [' + 'abc'.indexOfIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('indexOfIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOfIgnoreCase on empty: [' + ''.indexOfIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('indexOfIgnoreCase on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('lastIndexOf: [' + 'abc'.lastIndexOf(n) + ']'); } catch (Exception e) { System.debug('lastIndexOf: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('lastIndexOf on empty: [' + ''.lastIndexOf(n) + ']'); } catch (Exception e) { System.debug('lastIndexOf on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('remove: [' + 'abc'.remove(n) + ']'); } catch (Exception e) { System.debug('remove: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('remove on empty: [' + ''.remove(n) + ']'); } catch (Exception e) { System.debug('remove on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeEnd: [' + 'abc'.removeEnd(n) + ']'); } catch (Exception e) { System.debug('removeEnd: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeEnd on empty: [' + ''.removeEnd(n) + ']'); } catch (Exception e) { System.debug('removeEnd on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeEndIgnoreCase: [' + 'abc'.removeEndIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('removeEndIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeEndIgnoreCase on empty: [' + ''.removeEndIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('removeEndIgnoreCase on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeStart: [' + 'abc'.removeStart(n) + ']'); } catch (Exception e) { System.debug('removeStart: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeStart on empty: [' + ''.removeStart(n) + ']'); } catch (Exception e) { System.debug('removeStart on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeStartIgnoreCase: [' + 'abc'.removeStartIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('removeStartIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('removeStartIgnoreCase on empty: [' + ''.removeStartIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('removeStartIgnoreCase on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('split: [' + 'abc'.split(n) + ']'); } catch (Exception e) { System.debug('split: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('split on empty: [' + ''.split(n) + ']'); } catch (Exception e) { System.debug('split on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('startsWith: [' + 'abc'.startsWith(n) + ']'); } catch (Exception e) { System.debug('startsWith: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('startsWith on empty: [' + ''.startsWith(n) + ']'); } catch (Exception e) { System.debug('startsWith on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('startsWithIgnoreCase: [' + 'abc'.startsWithIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('startsWithIgnoreCase: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('startsWithIgnoreCase on empty: [' + ''.startsWithIgnoreCase(n) + ']'); } catch (Exception e) { System.debug('startsWithIgnoreCase on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringAfter: [' + 'abc'.substringAfter(n) + ']'); } catch (Exception e) { System.debug('substringAfter: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringAfter on empty: [' + ''.substringAfter(n) + ']'); } catch (Exception e) { System.debug('substringAfter on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringAfterLast: [' + 'abc'.substringAfterLast(n) + ']'); } catch (Exception e) { System.debug('substringAfterLast: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringAfterLast on empty: [' + ''.substringAfterLast(n) + ']'); } catch (Exception e) { System.debug('substringAfterLast on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBefore: [' + 'abc'.substringBefore(n) + ']'); } catch (Exception e) { System.debug('substringBefore: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBefore on empty: [' + ''.substringBefore(n) + ']'); } catch (Exception e) { System.debug('substringBefore on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBeforeLast: [' + 'abc'.substringBeforeLast(n) + ']'); } catch (Exception e) { System.debug('substringBeforeLast: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBeforeLast on empty: [' + ''.substringBeforeLast(n) + ']'); } catch (Exception e) { System.debug('substringBeforeLast on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBetween: [' + 'abc'.substringBetween(n) + ']'); } catch (Exception e) { System.debug('substringBetween: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBetween on empty: [' + ''.substringBetween(n) + ']'); } catch (Exception e) { System.debug('substringBetween on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replace target: [' + 'abc'.replace(n, 'x') + ']'); } catch (Exception e) { System.debug('replace target: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replace replacement: [' + 'abc'.replace('b', n) + ']'); } catch (Exception e) { System.debug('replace replacement: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replace replacement without a match: [' + 'abc'.replace('z', n) + ']'); } catch (Exception e) { System.debug('replace replacement without a match: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replace both: [' + 'abc'.replace(n, n) + ']'); } catch (Exception e) { System.debug('replace both: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replace on empty: [' + ''.replace(n, 'x') + ']'); } catch (Exception e) { System.debug('replace on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceAll target: [' + 'abc'.replaceAll(n, 'x') + ']'); } catch (Exception e) { System.debug('replaceAll target: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceAll replacement: [' + 'abc'.replaceAll('b', n) + ']'); } catch (Exception e) { System.debug('replaceAll replacement: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceAll replacement without a match: [' + 'abc'.replaceAll('z', n) + ']'); } catch (Exception e) { System.debug('replaceAll replacement without a match: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceAll both: [' + 'abc'.replaceAll(n, n) + ']'); } catch (Exception e) { System.debug('replaceAll both: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceAll on empty: [' + ''.replaceAll(n, 'x') + ']'); } catch (Exception e) { System.debug('replaceAll on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceFirst target: [' + 'abc'.replaceFirst(n, 'x') + ']'); } catch (Exception e) { System.debug('replaceFirst target: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceFirst replacement: [' + 'abc'.replaceFirst('b', n) + ']'); } catch (Exception e) { System.debug('replaceFirst replacement: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceFirst replacement without a match: [' + 'abc'.replaceFirst('z', n) + ']'); } catch (Exception e) { System.debug('replaceFirst replacement without a match: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceFirst both: [' + 'abc'.replaceFirst(n, n) + ']'); } catch (Exception e) { System.debug('replaceFirst both: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('replaceFirst on empty: [' + ''.replaceFirst(n, 'x') + ']'); } catch (Exception e) { System.debug('replaceFirst on empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('split limit: [' + 'abc'.split(n, 2) + ']'); } catch (Exception e) { System.debug('split limit: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('indexOf from: [' + 'abc'.indexOf(n, 1) + ']'); } catch (Exception e) { System.debug('indexOf from: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('lastIndexOf from: [' + 'abc'.lastIndexOf(n, 1) + ']'); } catch (Exception e) { System.debug('lastIndexOf from: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('leftPad: [' + 'abc'.leftPad(5, n) + ']'); } catch (Exception e) { System.debug('leftPad: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('leftPad without room: [' + 'abc'.leftPad(2, n) + ']'); } catch (Exception e) { System.debug('leftPad without room: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('rightPad: [' + 'abc'.rightPad(5, n) + ']'); } catch (Exception e) { System.debug('rightPad: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('rightPad without room: [' + 'abc'.rightPad(2, n) + ']'); } catch (Exception e) { System.debug('rightPad without room: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('repeat separator: [' + 'abc'.repeat(n, 2) + ']'); } catch (Exception e) { System.debug('repeat separator: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBetween open: [' + 'abc'.substringBetween(n, 'c') + ']'); } catch (Exception e) { System.debug('substringBetween open: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('substringBetween close: [' + 'abc'.substringBetween('a', n) + ']'); } catch (Exception e) { System.debug('substringBetween close: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('isBlank: [' + String.isBlank(n) + ']'); } catch (Exception e) { System.debug('isBlank: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('isEmpty: [' + String.isEmpty(n) + ']'); } catch (Exception e) { System.debug('isEmpty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('isNotBlank: [' + String.isNotBlank(n) + ']'); } catch (Exception e) { System.debug('isNotBlank: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('isNotEmpty: [' + String.isNotEmpty(n) + ']'); } catch (Exception e) { System.debug('isNotEmpty: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('escapeSingleQuotes: [' + String.escapeSingleQuotes(n) + ']'); } catch (Exception e) { System.debug('escapeSingleQuotes: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('format: [' + String.format(n, new List<Object>{ 'a' }) + ']'); } catch (Exception e) { System.debug('format: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('format empty list: [' + String.format(n, new List<Object>()) + ']'); } catch (Exception e) { System.debug('format empty list: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('format null list: [' + String.format(n, null) + ']'); } catch (Exception e) { System.debug('format null list: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('join separator: [' + String.join(new List<String>{ 'a', 'b' }, n) + ']'); } catch (Exception e) { System.debug('join separator: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('join separator, one item: [' + String.join(new List<String>{ 'a' }, n) + ']'); } catch (Exception e) { System.debug('join separator, one item: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('join separator, no items: [' + String.join(new List<String>(), n) + ']'); } catch (Exception e) { System.debug('join separator, no items: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('valueOf: [' + String.valueOf(n) + ']'); } catch (Exception e) { System.debug('valueOf: ' + e.getTypeName() + ': ' + e.getMessage()); }
