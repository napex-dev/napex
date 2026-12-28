// The order the header and cookie maps of a page are walked in, for keys beyond ASCII.
List<String> names = new List<String>{ 'é', 'z', 'É2', 'e', 'f', '_', 'Z2', 'ß', 'st', 'ſ', 'ω', 'Ω2', 'Å', 'a', '{', '~', 'İ', 'i', 'ı', 'j', 'µ', 'μ2', 'ａ', 'Ａ2', '😀', 'ǅ1', 'ǆ2' };
PageReference p = new PageReference('/apex/Sb_Page');
Map<String, String> h = p.getHeaders();
for (String n : names) h.put(n, n);
System.debug('header keys ' + String.join(new List<String>(h.keySet()), ','));
System.debug('header size ' + h.size());
System.debug('header values ' + String.join(h.values(), ','));
System.debug('header lookup ' + h.get('é2') + ' ' + h.get('ω2') + ' ' + h.containsKey('å') + ' ' + h.containsKey('I') + ' ' + h.containsKey('S') + ' ' + h.get('Ｚ') + ' ' + h.get('ǆ1'));
for (String n : names) {
    try {
        PageReference q = new PageReference('/apex/Sb_Page');
        q.setCookies(new List<Cookie>{ new Cookie(n, 'v', null, -1, false) });
        System.debug('cookie ' + n + ' ' + q.getCookies().keySet() + ' ' + q.getCookies().containsKey(n));
    } catch (Exception e) {
        System.debug('cookie ' + n + ' ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
List<Cookie> jar = new List<Cookie>();
for (String n : new List<String>{ 'é', 'z', 'É2', 'e', 'f', '_', 'ß', 'st', 'ω', 'a', 'i' }) {
    try { jar.add(new Cookie(n, n, null, -1, false)); } catch (Exception e) { System.debug('no cookie ' + n); }
}
p.setCookies(jar);
System.debug('cookie order ' + String.join(new List<String>(p.getCookies().keySet()), ','));
Map<String, Cookie> direct = new PageReference('/apex/Sb_Page').getCookies();
for (String n : new List<String>{ 'ω', 'é', 'z', 'É2', 'e' }) direct.put(n, new Cookie('c', 'v', null, -1, false));
System.debug('direct order ' + direct.keySet());
