public class Fmt {
    public String join(Iterable<String> items) {
        String out = '';
        for (String s : items) { out += s; }
        return out;
    }
    public String pick(String prefix, Iterable<String> items) { return prefix + join(items); }
    public String pick(String prefix, String one) { return prefix + one; }
}
Fmt f = new Fmt();
List<String> l = new List<String>{ 'a', 'b' };
System.debug(f.join(l));
System.debug(f.pick('x', l));
System.debug(f.pick('x', 'y'));
Iterable<String> it = l;
System.debug(f.join(it));
System.debug(it.iterator().next());
