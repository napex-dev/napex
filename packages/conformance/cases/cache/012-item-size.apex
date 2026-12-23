// variant: platform-cache
// The 100 KB item limit and values the cache cannot hold.
Cache.OrgPartition p = Cache.Org.getPartition('local.SbCache');
for (Integer n : new List<Integer>{50000, 100000, 100001, 150000, 300000}) {
  try { p.put('big', 'x'.repeat(n)); System.debug('string ' + n + ' ok ' + (p.get('big') == null ? 'null' : String.valueOf(((String) p.get('big')).length()))); } catch (Exception e) { System.debug('string ' + n + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
List<String> many = new List<String>();
for (Integer i = 0; i < 20000; i++) many.add('item' + i);
try { p.put('many', many); System.debug('list ok ' + ((List<String>) p.get('many')).size()); } catch (Exception e) { System.debug('list ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('big2', 'x'.repeat(100001)); } catch (Exception e) { System.debug('catch as ItemSize ' + (e instanceof Cache.ItemSizeLimitExceededException)); }
try { p.put('thread', new Cache_Unserializable()); System.debug('unserializable ok'); } catch (Exception e) { System.debug('unserializable ' + e.getTypeName() + ': ' + e.getMessage()); }
