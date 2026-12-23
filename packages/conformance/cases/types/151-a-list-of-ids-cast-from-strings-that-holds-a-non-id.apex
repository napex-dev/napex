// What a List<String> cast to List<Id> does with a text that is no Id, added after the cast.
List<String> strs = new List<String>{ '001000000000001' };
List<Id> ids = (List<Id>) strs;
try { strs.add('nope'); System.debug('added ' + ids.size()); } catch (Exception e) { System.debug('1 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(ids); } catch (Exception e) { System.debug('2 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Id x = ids[1]; System.debug(x); } catch (Exception e) { System.debug('3 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { for (Id y : ids) { System.debug(y); } } catch (Exception e) { System.debug('4 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(new Set<Id>(ids).size()); } catch (Exception e) { System.debug('5 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { ids.add('nope2'); System.debug(strs); } catch (Exception e) { System.debug('6 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(strs); System.debug(strs[0]); System.debug(ids[0]); } catch (Exception e) { System.debug('7 ' + e.getTypeName() + ': ' + e.getMessage()); }
