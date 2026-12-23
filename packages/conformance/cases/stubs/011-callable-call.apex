Callable c = new Stb_Caller();
System.debug(c.call('hello', new Map<String, Object>()));
System.debug(c.call('sum', new Map<String, Object>{ 'a' => 1, 'b' => 2 }));
System.debug(c.call(null, null));
System.debug(c.call('x', new Map<String, Object>{ 'k' => null }));
try { c.call('boom', null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { c.call('sum', null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Callable n = null;
try { n.call('a', null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
