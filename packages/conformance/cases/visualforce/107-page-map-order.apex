// The order the maps of a page are walked in: keys put out of order, in both casings.
List<String> names = new List<String>{ 'zeta', 'Mike', 'alpha', 'b10', 'b9', 'Zulu-long-header-name', '_u', 'A2', '9n' };
PageReference p = new PageReference('/apex/Sb_Page');
Map<String, String> h = p.getHeaders();
List<Cookie> jar = new List<Cookie>();
for (String n : names) {
    h.put(n, n);
    jar.add(new Cookie(n, n, null, -1, false));
}
p.setCookies(jar);
System.debug('header keys ' + String.join(new List<String>(h.keySet()), ','));
System.debug('header values ' + String.join(h.values(), ','));
System.debug('header print ' + h);
System.debug('cookie keys ' + String.join(new List<String>(p.getCookies().keySet()), ','));
List<String> walked = new List<String>();
for (Cookie c : p.getCookies().values()) walked.add(c.getName());
System.debug('cookie values ' + String.join(walked, ','));
System.debug('cookie print ' + p.getCookies().keySet());
