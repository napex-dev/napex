List<Integer> l = new List<Integer>{ 3, 1, 2 };
try { l.sort(new Stb_BoomCmp()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { l.sort(new Stb_NullCmp()); System.debug(l); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
List<Integer> one = new List<Integer>{ 1 };
try { one.sort(new Stb_BoomCmp()); System.debug('one ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
List<String> s = new List<String>{ 'a', null };
try { s.sort(new Stb_StrCmp()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Comparator<Integer> nc = null;
try { l.sort(nc); System.debug(l); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
