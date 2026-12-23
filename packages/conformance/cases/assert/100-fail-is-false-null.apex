List<String> out = new List<String>();
Boolean n = null;
try { Assert.isFalse(n); out.add('Assert.isFalse ok'); } catch (Exception e) { out.add('Assert.isFalse ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Assert.isFalse(n, 'msg'); out.add('Assert.isFalse msg ok'); } catch (Exception e) { out.add('Assert.isFalse msg ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Assert.isTrue(n); out.add('Assert.isTrue ok'); } catch (Exception e) { out.add('Assert.isTrue ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Assert.isTrue(n, 'msg'); out.add('Assert.isTrue msg ok'); } catch (Exception e) { out.add('Assert.isTrue msg ' + e.getTypeName() + ' ' + e.getMessage()); }
try { System.assert(n); out.add('System.assert ok'); } catch (Exception e) { out.add('System.assert ' + e.getTypeName() + ' ' + e.getMessage()); }
try { System.assert(n, 'msg'); out.add('System.assert msg ok'); } catch (Exception e) { out.add('System.assert msg ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
